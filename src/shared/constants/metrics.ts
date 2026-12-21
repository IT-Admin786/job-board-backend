// Injection token for the app's prom-client Registry.
export const METRICS_REGISTRY = Symbol('METRICS_REGISTRY');

// Path of the metrics endpoint. Outside the /api/{version} prefix: it is for
// Prometheus, not API clients.
export const METRICS_PATH = 'metrics';

// Route label for requests that matched no route (404s, scanners).
export const METRICS_UNMATCHED_ROUTE = 'unmatched';

// Wildcard the HTTP metrics middleware is bound to. When it is the only route
// a request matched, no controller handled it.
export const METRICS_MIDDLEWARE_ROUTE = '*path';

// HTTP latency buckets in seconds: 5ms up to 10s.
export const HTTP_DURATION_BUCKETS = [
  0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10,
];

// Queue job duration buckets in seconds: 50ms up to 2 minutes.
export const QUEUE_JOB_DURATION_BUCKETS = [
  0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30, 60, 120,
];

// How long a scrape waits for one queue's job counts from Redis before leaving
// that queue out. Well under Prometheus' scrape_timeout (10s by default), so a
// stuck Redis never holds back the rest of the metrics.
export const QUEUE_METRICS_READ_TIMEOUT_MS = 2000;

// Long-lived requests (Server-Sent Events streams) left out of the HTTP
// metrics: a stream open for minutes would read as a minutes-long request and
// set off the latency alert. Matched against the end of the request path,
// lowercase and without a trailing slash (Express routes ignore both).
export const METRICS_EXCLUDED_PATH_SUFFIXES = ['/notifications/stream'];
