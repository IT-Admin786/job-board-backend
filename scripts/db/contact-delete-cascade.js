#!/usr/bin/env node
/**
 * Hard-delete a single contact (auth.contacts) and every row that depends on it.
 *
 * Usage:
 *   node scripts/db/contact-delete-cascade.js <contact-id>          # dry run, rolls back
 *   node scripts/db/contact-delete-cascade.js <contact-id> --yes    # commits the delete
 *
 * The foreign-key graph is read from pg_constraint at run time, so new tables
 * that reference contacts (directly or through other rows) are picked up
 * without changing this script. For every FK pointing at a row being deleted:
 *   - ON DELETE CASCADE                 -> the child row is deleted (recursively)
 *   - ON DELETE SET NULL / SET DEFAULT  -> left to Postgres
 *   - RESTRICT / NO ACTION, NOT NULL    -> the child row is deleted (recursively)
 *   - RESTRICT / NO ACTION, nullable    -> the FK column(s) are set to NULL,
 *                                          e.g. jobs.manager_id, reviewed_by
 *
 * Everything runs in one transaction. Reads DB_* settings from .env. Outside a
 * local development database it asks for confirmation first, even with --yes.
 */
const path = require('path');
const { Client } = require('pg');

const { confirmEnvironment } = require('./confirm-environment');

// Load the repo's .env no matter which directory the script is run from.
require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true,
});

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ROOT = { schema: 'auth', table: 'contacts', pk: 'contact_id' };

const FK_QUERY = `
  SELECT
    con.conname                              AS name,
    cn.nspname                               AS child_schema,
    cc.relname                               AS child_table,
    pn.nspname                               AS parent_schema,
    pc.relname                               AS parent_table,
    con.confdeltype                          AS on_delete,
    ARRAY(
      SELECT a.attname::text
      FROM unnest(con.conkey) WITH ORDINALITY AS k(attnum, ord)
      JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum
      ORDER BY k.ord
    )                                        AS child_cols,
    ARRAY(
      SELECT a.attname::text
      FROM unnest(con.confkey) WITH ORDINALITY AS k(attnum, ord)
      JOIN pg_attribute a ON a.attrelid = con.confrelid AND a.attnum = k.attnum
      ORDER BY k.ord
    )                                        AS parent_cols,
    NOT EXISTS (
      SELECT 1
      FROM unnest(con.conkey) AS k(attnum)
      JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum
      WHERE a.attnotnull
    )                                        AS nullable
  FROM pg_constraint con
  JOIN pg_class cc     ON cc.oid = con.conrelid
  JOIN pg_namespace cn ON cn.oid = cc.relnamespace
  JOIN pg_class pc     ON pc.oid = con.confrelid
  JOIN pg_namespace pn ON pn.oid = pc.relnamespace
  WHERE con.contype = 'f'
`;

const ident = (name) => `"${String(name).replace(/"/g, '""')}"`;
const tableKey = (schema, table) => `${schema}.${table}`;
const qualified = (key) => {
  const [schema, ...rest] = key.split('.');
  return `${ident(schema)}.${ident(rest.join('.'))}`;
};

function parseArgs(argv) {
  const args = argv.slice(2);
  const contactId = args.find((a) => !a.startsWith('--'));
  const commit = args.includes('--yes');

  if (!contactId) {
    console.error(
      'Usage: node scripts/db/contact-delete-cascade.js <contact-id> [--yes]',
    );
    process.exit(1);
  }
  if (!UUID_RE.test(contactId)) {
    console.error(`"${contactId}" is not a valid UUID.`);
    process.exit(1);
  }
  return { contactId, commit };
}

async function loadForeignKeys(client) {
  const { rows } = await client.query(FK_QUERY);
  const byParent = new Map();
  for (const fk of rows) {
    const parent = tableKey(fk.parent_schema, fk.parent_table);
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent).push({
      ...fk,
      child: tableKey(fk.child_schema, fk.child_table),
      parent,
    });
  }
  return byParent;
}

/** ctids (as text) of child rows that reference any of the given parent rows. */
async function findChildren(client, fk, parentCtids) {
  const join = fk.child_cols
    .map((col, i) => `c.${ident(col)} = p.${ident(fk.parent_cols[i])}`)
    .join(' AND ');
  const { rows } = await client.query(
    `SELECT c.ctid::text AS ctid
       FROM ${qualified(fk.child)} c
       JOIN ${qualified(fk.parent)} p ON ${join}
      WHERE p.ctid = ANY($1::tid[])`,
    [parentCtids],
  );
  return rows.map((r) => r.ctid);
}

const isDeleteEdge = (fk) =>
  fk.on_delete === 'c' ||
  ((fk.on_delete === 'a' || fk.on_delete === 'r') && !fk.nullable);
const isNullEdge = (fk) =>
  (fk.on_delete === 'a' || fk.on_delete === 'r') && fk.nullable;

/** Walk the FK graph from the root rows and collect every row to delete. */
async function collectDoomed(client, fksByParent, rootKey, rootCtids) {
  const doomed = new Map([[rootKey, new Set(rootCtids)]]);
  const order = [rootKey];
  let frontier = new Map([[rootKey, [...rootCtids]]]);

  while (frontier.size > 0) {
    const next = new Map();
    for (const [parent, ctids] of frontier) {
      for (const fk of fksByParent.get(parent) || []) {
        if (!isDeleteEdge(fk)) continue;
        const found = await findChildren(client, fk, ctids);
        if (!doomed.has(fk.child)) {
          doomed.set(fk.child, new Set());
          order.push(fk.child);
        }
        const seen = doomed.get(fk.child);
        for (const ctid of found) {
          if (seen.has(ctid)) continue;
          seen.add(ctid);
          if (!next.has(fk.child)) next.set(fk.child, []);
          next.get(fk.child).push(ctid);
        }
      }
    }
    frontier = next;
  }

  for (const [key, set] of doomed) if (set.size === 0) doomed.delete(key);
  return { doomed, order: order.filter((k) => doomed.has(k)) };
}

/** Rows that survive but hold a nullable RESTRICT/NO ACTION FK to a doomed row. */
async function collectNullifications(client, fksByParent, doomed) {
  const updates = [];
  for (const [parent, ctidSet] of doomed) {
    for (const fk of fksByParent.get(parent) || []) {
      if (!isNullEdge(fk)) continue;
      const survivors = doomed.get(fk.child) || new Set();
      const found = (await findChildren(client, fk, [...ctidSet])).filter(
        (ctid) => !survivors.has(ctid),
      );
      if (found.length > 0) updates.push({ fk, ctids: found });
    }
  }
  return updates;
}

async function applyNullifications(client, updates) {
  for (const { fk, ctids } of updates) {
    const sets = fk.child_cols.map((c) => `${ident(c)} = NULL`).join(', ');
    await client.query(
      `UPDATE ${qualified(fk.child)} SET ${sets} WHERE ctid = ANY($1::tid[])`,
      [ctids],
    );
  }
}

/**
 * Delete leaves first. When a delete trips an FK (order matters between
 * tables), roll back to a savepoint and retry it after the others.
 */
async function applyDeletes(client, doomed, order) {
  let pending = [...order].reverse();
  while (pending.length > 0) {
    const failed = [];
    let lastError = null;
    for (const key of pending) {
      await client.query('SAVEPOINT del');
      try {
        await client.query(
          `DELETE FROM ${qualified(key)} WHERE ctid = ANY($1::tid[])`,
          [[...doomed.get(key)]],
        );
        await client.query('RELEASE SAVEPOINT del');
      } catch (err) {
        if (err.code !== '23503') throw err; // only retry FK violations
        await client.query('ROLLBACK TO SAVEPOINT del');
        failed.push(key);
        lastError = err;
      }
    }
    if (failed.length === pending.length) {
      throw new Error(
        `Could not find a delete order for: ${failed.join(', ')}\n${lastError.message}`,
      );
    }
    pending = failed;
  }
}

function printPlan(heading, doomed, order, updates) {
  console.log(`\n${heading}\n`);
  console.log('Rows to delete:');
  for (const key of order) {
    console.log(`  ${key.padEnd(55)} ${doomed.get(key).size}`);
  }
  if (updates.length > 0) {
    console.log('\nColumns to set to NULL:');
    for (const { fk, ctids } of updates) {
      const target = `${fk.child}(${fk.child_cols.join(', ')})`;
      console.log(`  ${target.padEnd(55)} ${ctids.length}`);
    }
  }
  console.log('');
}

async function main() {
  const { contactId, commit } = parseArgs(process.argv);

  const config = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  };
  const client = new Client(config);
  if (!(await confirmEnvironment(client))) {
    process.exitCode = 1;
    return;
  }

  try {
    await client.connect();
  } catch (err) {
    console.error(
      `Could not connect to ${config.host || 'localhost'}:${config.port}` +
        `/${config.database || ''}: ${err.message}\n` +
        'Check the DB_* values in .env and that the database is running.',
    );
    process.exitCode = 1;
    return;
  }

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT ctid::text AS ctid
         FROM ${ident(ROOT.schema)}.${ident(ROOT.table)}
        WHERE ${ident(ROOT.pk)} = $1
          FOR UPDATE`,
      [contactId],
    );
    if (rows.length === 0) {
      console.error(`Contact ${contactId} not found.`);
      await client.query('ROLLBACK');
      process.exitCode = 1;
      return;
    }

    const fksByParent = await loadForeignKeys(client);
    const { doomed, order } = await collectDoomed(
      client,
      fksByParent,
      tableKey(ROOT.schema, ROOT.table),
      [rows[0].ctid],
    );
    const updates = await collectNullifications(client, fksByParent, doomed);

    printPlan(`Contact ${contactId}`, doomed, order, updates);

    await applyNullifications(client, updates);
    await applyDeletes(client, doomed, order);

    if (commit) {
      await client.query('COMMIT');
      console.log('Done. Changes committed.');
    } else {
      await client.query('ROLLBACK');
      console.log('Dry run: the delete succeeded but was rolled back.');
      console.log('Run again with --yes to commit.');
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error(`Failed, nothing was changed.\n${err.message}`);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

// Reused by the other scripts in this directory.
module.exports = {
  loadForeignKeys,
  collectDoomed,
  collectNullifications,
  applyNullifications,
  applyDeletes,
  printPlan,
};

if (require.main === module) main();
