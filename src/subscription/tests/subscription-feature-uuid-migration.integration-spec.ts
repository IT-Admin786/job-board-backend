import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';
import { DataSource, MigrationInterface, QueryRunner } from 'typeorm';

// Integration test for SubscriptionFeatureUuidAndIndexNames1797358259045 on
// a throwaway Postgres database that it creates and drops. Needs a server it
// can create databases on (the DB_* settings in .env); run it with:
//   npm run test:integration -- subscription-feature-uuid-migration
config({ quiet: true });

const TARGET = 'SubscriptionFeatureUuidAndIndexNames1797358259045';
const MIGRATIONS_DIR = join(__dirname, '../../migrations');

type Row = Record<string, unknown>;

const connection = () => ({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
});

const loadMigrations = async () => {
  const classes: (new () => MigrationInterface)[] = [];
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) =>
    f.endsWith('.ts'),
  )) {
    const exported = (await import(join(MIGRATIONS_DIR, file))) as Record<
      string,
      unknown
    >;
    // Some files also export constants; keep only migration classes.
    for (const value of Object.values(exported)) {
      if (
        typeof value === 'function' &&
        typeof (value.prototype as Partial<MigrationInterface>).up ===
          'function'
      ) {
        classes.push(value as new () => MigrationInterface);
      }
    }
  }
  return classes;
};

const rows = async (qr: QueryRunner, sql: string, params: unknown[] = []) =>
  (await qr.query(sql, params)) as Row[];

// Everything the migration changes, without column order.
const schema = async (qr: QueryRunner) => ({
  columns: await rows(
    qr,
    `SELECT table_schema, table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'subscription' OR table_name = 'contact_membership_history' ORDER BY 1, 2, 3`,
  ),
  constraints: await rows(
    qr,
    `SELECT conrelid::regclass::text AS t, conname, pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE connamespace = 'subscription'::regnamespace OR conrelid = 'auth.contact_membership_history'::regclass ORDER BY 1, 2`,
  ),
  indexes: await rows(
    qr,
    `SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'subscription' OR tablename = 'contact_membership_history' ORDER BY 1, 2`,
  ),
  sequences: await rows(
    qr,
    `SELECT sequencename, data_type, min_value, max_value FROM pg_sequences WHERE schemaname = 'subscription' ORDER BY 1`,
  ),
  tables: await rows(
    qr,
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'subscription' ORDER BY 1`,
  ),
});

// Each child row with the name of the feature it points to.
const links = async (qr: QueryRunner) => ({
  planFeatures: await rows(
    qr,
    `SELECT pf.plan_feature_id, pf.feature_id::text, f.feature_name FROM subscription.plan_features pf JOIN subscription.features f USING (feature_id) ORDER BY 1`,
  ),
  contactTokens: await rows(
    qr,
    `SELECT t.contact_token_id, t.feature_id::text, f.feature_name FROM subscription.contact_tokens t JOIN subscription.features f USING (feature_id) ORDER BY 1`,
  ),
  tokenHistory: await rows(
    qr,
    `SELECT h.contact_token_history_id, h.feature_id::text, f.feature_name FROM subscription.contact_token_history h JOIN subscription.features f USING (feature_id) ORDER BY 1`,
  ),
});

// A row with only its required columns; a required foreign key reuses a row
// of the referenced table or creates one the same way.
const insertRequired = async (
  qr: QueryRunner,
  schemaName: string,
  table: string,
): Promise<string> => {
  const required = await rows(
    qr,
    `SELECT column_name, data_type, udt_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND is_nullable = 'NO' AND column_default IS NULL`,
    [schemaName, table],
  );
  const foreignKeys = await rows(
    qr,
    `SELECT a.attname AS column_name, rn.nspname AS ref_schema, rc.relname AS ref_table, ra.attname AS ref_column FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1] JOIN pg_class rc ON rc.oid = c.confrelid JOIN pg_namespace rn ON rn.oid = rc.relnamespace JOIN pg_attribute ra ON ra.attrelid = c.confrelid AND ra.attnum = c.confkey[1] WHERE c.contype = 'f' AND c.conrelid = ($1 || '.' || $2)::regclass`,
    [schemaName, table],
  );
  const values: unknown[] = [];
  for (const column of required) {
    const name = String(column.column_name);
    const type = String(column.data_type);
    const fk = foreignKeys.find((f) => f.column_name === name);
    if (fk != null) {
      const existing = (
        await rows(
          qr,
          `SELECT "${String(fk.ref_column)}"::text AS id FROM "${String(fk.ref_schema)}"."${String(fk.ref_table)}" LIMIT 1`,
        )
      ).at(0);
      values.push(
        existing?.id ??
          (await insertRequired(
            qr,
            String(fk.ref_schema),
            String(fk.ref_table),
          )),
      );
    } else if (type === 'USER-DEFINED') {
      const [label] = await rows(
        qr,
        `SELECT enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = $1 ORDER BY enumsortorder LIMIT 1`,
        [column.udt_name],
      );
      values.push(label.enumlabel);
    } else if (type === 'uuid') {
      values.push(randomUUID());
    } else if (type === 'boolean') {
      values.push(false);
    } else if (type.includes('timestamp') || type === 'date') {
      values.push(new Date());
    } else if (
      ['integer', 'smallint', 'bigint', 'numeric', 'double precision'].includes(
        type,
      )
    ) {
      values.push(0);
    } else {
      values.push(`test-${name}-${randomUUID()}`);
    }
  }
  const [pk] = await rows(
    qr,
    `SELECT a.attname AS name FROM pg_index i JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0] WHERE i.indrelid = ($1 || '.' || $2)::regclass AND i.indisprimary`,
    [schemaName, table],
  );
  const columns = required.map((c) => `"${String(c.column_name)}"`);
  const [row] = await rows(
    qr,
    columns.length > 0
      ? `INSERT INTO "${schemaName}"."${table}" (${columns.join(', ')}) VALUES (${values.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING "${String(pk.name)}"::text AS id`
      : `INSERT INTO "${schemaName}"."${table}" DEFAULT VALUES RETURNING "${String(pk.name)}"::text AS id`,
    values,
  );
  return String(row.id);
};

describe('SubscriptionFeatureUuidAndIndexNames migration', () => {
  const database = `jb_test_subscription_${Date.now()}`;
  const admin = new Client({
    ...connection(),
    database: process.env.DB_DATABASE,
  });
  let dataSource: DataSource;
  let qr: QueryRunner;
  let migration: MigrationInterface;
  let original: Awaited<ReturnType<typeof schema>>;
  let contactId: string;
  let planId: string;

  const nextFeatureId = async () => {
    const [{ feature_id }] = await rows(
      qr,
      `INSERT INTO subscription.features (feature_name, type) VALUES ($1, 'token') RETURNING feature_id::text`,
      [`probe-${randomUUID()}`],
    );
    return feature_id;
  };

  beforeAll(async () => {
    expect(database).not.toBe(process.env.DB_DATABASE);
    await admin.connect();
    await admin.query(`CREATE DATABASE "${database}"`);

    const setup = new Client({ ...connection(), database });
    await setup.connect();
    await setup.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await setup.query('CREATE EXTENSION IF NOT EXISTS postgis');
    await setup.end();

    const classes = await loadMigrations();
    dataSource = new DataSource({
      type: 'postgres',
      ...connection(),
      username: process.env.DB_USERNAME,
      database,
      migrations: classes.filter(
        (migrationClass) => new migrationClass().name !== TARGET,
      ),
    });
    await dataSource.initialize();
    await dataSource.runMigrations();

    const target = classes.find(
      (migrationClass) => new migrationClass().name === TARGET,
    );
    if (target == null) {
      throw new Error(`${TARGET} not found`);
    }
    migration = new target();
    qr = dataSource.createQueryRunner();
    original = await schema(qr);

    contactId = await insertRequired(qr, 'auth', 'contacts');
    const [plan] = await rows(
      qr,
      `INSERT INTO subscription.plans (name, monthly_price) VALUES ('Pro', 30) RETURNING plan_id`,
    );
    planId = String(plan.plan_id);
  }, 600_000);

  afterAll(async () => {
    try {
      await qr.release();
      await dataSource.destroy();
    } finally {
      await admin.query(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`);
      await admin.end();
    }
  });

  afterEach(async () => {
    await qr.query(
      `TRUNCATE subscription.plan_features, subscription.contact_tokens, subscription.contact_token_history, subscription.features`,
    );
    await qr.query(
      `SELECT setval('subscription.features_feature_id_seq', 1, false)`,
    );
  });

  it('restores the original schema and a working id default on empty tables', async () => {
    await migration.up(qr);
    await migration.down(qr);

    expect(await schema(qr)).toEqual(original);
    expect(await nextFeatureId()).toBe('1');
  });

  it('marks the first id used when one feature is created between up() and down() on a fresh sequence', async () => {
    await migration.up(qr);
    await qr.query(
      `INSERT INTO subscription.features (feature_name, type) VALUES ('job_posts', 'token')`,
    );
    await migration.down(qr);

    const [feature] = await rows(
      qr,
      `SELECT feature_id::text FROM subscription.features WHERE feature_name = 'job_posts'`,
    );
    expect(feature.feature_id).toBe('1');
    expect(await nextFeatureId()).toBe('2');
  });

  it('keeps every feature link through up() and down(), with a uuid feature added in between', async () => {
    await qr.query(
      `INSERT INTO subscription.features (feature_id, feature_name, type) VALUES (7, 'job_posts', 'token')`,
    );
    await qr.query(`SELECT setval('subscription.features_feature_id_seq', 7)`);
    await qr.query(
      `INSERT INTO subscription.plan_features (plan_id, feature_id, "limit") VALUES ($1, 7, 5)`,
      [planId],
    );
    await qr.query(
      `INSERT INTO subscription.contact_tokens (contact_id, feature_id) VALUES ($1, 7)`,
      [contactId],
    );
    await qr.query(
      `INSERT INTO subscription.contact_token_history (contact_id, feature_id, credited_at) VALUES ($1, 7, now())`,
      [contactId],
    );
    const before = await links(qr);

    await migration.up(qr);

    const afterUp = await links(qr);
    for (const table of Object.values(afterUp)) {
      expect(table).toHaveLength(1);
      expect(table[0].feature_name).toBe('job_posts');
      expect(table[0].feature_id).toMatch(/^[0-9a-f-]{36}$/);
    }

    const [added] = await rows(
      qr,
      `INSERT INTO subscription.features (feature_name, type) VALUES ('ai_match', 'token') RETURNING feature_id`,
    );
    await qr.query(
      `INSERT INTO subscription.plan_features (plan_id, feature_id, "limit") VALUES ($1, $2, 3)`,
      [planId, added.feature_id],
    );
    await qr.query(
      `INSERT INTO subscription.contact_tokens (contact_id, feature_id) VALUES ($1, $2)`,
      [contactId, added.feature_id],
    );
    await qr.query(
      `INSERT INTO subscription.contact_token_history (contact_id, feature_id, credited_at) VALUES ($1, $2, now())`,
      [contactId, added.feature_id],
    );

    await migration.down(qr);

    expect(await schema(qr)).toEqual(original);
    const afterDown = await links(qr);
    for (const [table, original_rows] of Object.entries(before)) {
      // The original rows keep their original feature id.
      expect(
        afterDown[table as keyof typeof afterDown].filter(
          (row) => row.feature_name === 'job_posts',
        ),
      ).toEqual(original_rows);
      // The uuid feature gets the next id, and its links follow it.
      expect(
        afterDown[table as keyof typeof afterDown]
          .filter((row) => row.feature_name === 'ai_match')
          .map((row) => row.feature_id),
      ).toEqual(['8']);
    }
    expect(await nextFeatureId()).toBe('9');
  });

  it("restores the sequence position so hard-deleted features' ids aren't reused", async () => {
    await qr.query(
      `INSERT INTO subscription.features (feature_id, feature_name, type) VALUES (3, 'job_posts', 'token')`,
    );
    // As after hard-deleting features 4-20.
    await qr.query(`SELECT setval('subscription.features_feature_id_seq', 20)`);

    await migration.up(qr);
    await migration.down(qr);

    expect(await nextFeatureId()).toBe('21');
  });

  it('refuses to roll back, changing nothing, when new ids would pass the smallint maximum', async () => {
    await migration.up(qr);
    await qr.query(
      `UPDATE subscription.feature_id_legacy_sequence SET last_value = 32767, is_called = true`,
    );
    await qr.query(
      `INSERT INTO subscription.features (feature_name, type) VALUES ('overflow', 'token')`,
    );
    const afterUp = await schema(qr);

    await expect(migration.down(qr)).rejects.toThrow(
      /past the smallint maximum/,
    );
    expect(await schema(qr)).toEqual(afterUp);

    await qr.query(`DELETE FROM subscription.features`);
    await qr.query(
      `UPDATE subscription.feature_id_legacy_sequence SET last_value = 1, is_called = false`,
    );
    await migration.down(qr);
    expect(await schema(qr)).toEqual(original);
  });
});
