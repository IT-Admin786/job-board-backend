# Observability stack

Metrics, logs and dashboards for the job board API, running in Docker on the
same machine as the apps (PM2).

```
 App (PM2) ── GET /metrics (Bearer METRICS_TOKEN) ──►  Prometheus
 App logs/application.*.log ──► Alloy ──► Loki                │
                                           └────► Grafana ◄───┘   ◄── you, through an SSH tunnel
```

| Service | Port (127.0.0.1 only) | Job |
|---|---|---|
| Prometheus | 9090 | Collects metrics every 15s, keeps 15 days |
| Loki | 3100 | Stores logs, keeps 14 days |
| Alloy | 12345 | Reads the app's log files, sends them to Loki |
| Grafana | 3030 | Charts and log search |

All services use the host network and listen on `127.0.0.1` only: nothing is
reachable from outside the machine. Requires Linux (Docker host networking).

## Setup

All commands run from this `observability/` folder.

### 1. Settings

```bash
cp .env.example .env
```

Fill in `.env`:
- `GRAFANA_ADMIN_PASSWORD`: anything strong (`openssl rand -base64 24`).
- `PROD_LOG_DIR` / `DEV_LOG_DIR`: absolute path of each app's `LOG_DIR`.
  Leave empty for an instance that doesn't run on this machine.

### 2. The metrics token

Prometheus must send the same token the apps check (`METRICS_TOKEN` in each
app's `.env`; prod and dev use the same one).

```bash
openssl rand -hex 32          # put this in each app's .env as METRICS_TOKEN, restart the apps
mkdir -p secrets && chmod 700 secrets
printf '%s' '<the token>' > secrets/metrics-token
chmod 644 secrets/metrics-token   # Prometheus runs as "nobody"; the 700 folder keeps others out
```

Then list the running app instances:

```bash
cp prometheus/targets/app.example.yml prometheus/targets/app.yml
# edit: one entry per instance, address = 127.0.0.1:<the app's PORT>
```

### 3. Start

```bash
docker compose up -d
docker compose ps        # all services "running"
```

### 4. Open Grafana

From your laptop:

```bash
ssh -L 3030:localhost:3030 <user>@<server>
```

Open http://localhost:3030 and log in with `GRAFANA_ADMIN_USER` /
`GRAFANA_ADMIN_PASSWORD`. Running locally? Just open http://localhost:3030.

## Checking it works

| Check | Where | Expect |
|---|---|---|
| All targets scraped | Grafana → Explore → Prometheus → `up` | Every series is `1` |
| App metrics | `http_request_duration_seconds_count` | Series with `env="prod"`/`"dev"` |
| Logs arriving | Grafana → Explore → Loki → `{service_name="job-board-api"}` | Recent app log lines |
| Errors only | `{env="prod", level="error"}` | Error lines |
| One request's logs | `{env="prod"} \| request_id="<x-correlation-id header>"` | That request's lines |

When something shows `up == 0`:

```bash
docker compose logs prometheus | tail -20   # e.g. 401 = token mismatch
curl -s localhost:9090/api/v1/targets | grep -o '"lastError":"[^"]*"'
```

## Day to day

```bash
docker compose ps                    # status
docker compose logs -f alloy         # follow one service's logs
docker compose restart prometheus    # after editing prometheus.yml
docker compose pull && docker compose up -d   # after changing image versions
docker compose down                  # stop (data is kept in Docker volumes)
```

`prometheus/targets/app.yml` is re-read automatically; no restart needed.

## Running it on your laptop

Same steps, pointing at your local app: `DEV_LOG_DIR=../logs` and `app.yml`
with one `env: dev` entry at your local `PORT`.

## Notes

- **Retention:** metrics 15 days (`--storage.tsdb.retention.time` in
  `docker-compose.yml`), logs 14 days (`retention_period` in `loki/loki.yml`).
- **First start:** Alloy reads existing log files from the beginning; lines
  older than 14 days are dropped.
- **Labels on logs:** `env`, `level`, `service_name`, `filename` (one stream
  per file, so old files read on first start are not rejected). `request_id` (the
  `x-correlation-id` response header) is structured metadata: filter with
  `| request_id="..."` after the stream selector.
- **What is measured:** the apps' own `/metrics` (process CPU and memory, GC,
  event loop, HTTP, BullMQ queues, Postgres pool). Server-wide CPU, RAM and
  **disk space** are not collected; add node-exporter if that is needed.
- Dashboards and email alerts come next (phase 3).
