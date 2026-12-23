#!/usr/bin/env node
/**
 * Hard-delete every job application (job.job_applications) submitted with the
 * given email(s), and every row that depends on them.
 *
 * Usage:
 *   node scripts/db/job-application-delete-cascade.js <email> [<email> ...]        # dry run, rolls back
 *   node scripts/db/job-application-delete-cascade.js <email> [<email> ...] --yes  # commits the delete
 *
 * Emails may be separated by spaces or commas. They are matched, ignoring
 * case, against job_applications.email, not the linked contact's account
 * email. Soft-deleted applications are included.
 *
 * Contacts and jobs are kept, and so are uploaded files in storage. See
 * contact-delete-cascade.js for how each foreign key is handled.
 *
 * Everything runs in one transaction. Reads DB_* settings from .env. Outside a
 * local development database it asks for confirmation first, even with --yes.
 */
const path = require('path');
const { Client } = require('pg');

const {
  loadForeignKeys,
  collectDoomed,
  collectNullifications,
  applyNullifications,
  applyDeletes,
  printPlan,
} = require('./contact-delete-cascade');
const { confirmEnvironment } = require('./confirm-environment');

// Load the repo's .env no matter which directory the script is run from.
require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true,
});

const ROOT_KEY = 'job.job_applications';
const EMAIL_RE = /^[^\s@]+@[^\s@]+$/;
const USAGE =
  'Usage: node scripts/db/job-application-delete-cascade.js <email> [<email> ...] [--yes]';

function parseArgs(argv) {
  const args = argv.slice(2);
  const flags = args.filter((a) => a.startsWith('--'));
  const emails = [
    ...new Set(
      args
        .filter((a) => !a.startsWith('--'))
        .flatMap((a) => a.split(','))
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];

  const unknown = flags.filter((flag) => flag !== '--yes');
  if (unknown.length > 0) {
    console.error(`Unknown option: ${unknown.join(', ')}\n${USAGE}`);
    process.exit(1);
  }
  if (emails.length === 0) {
    console.error(USAGE);
    process.exit(1);
  }
  const invalid = emails.filter((email) => !EMAIL_RE.test(email));
  if (invalid.length > 0) {
    console.error(`Not a valid email: ${invalid.join(', ')}`);
    process.exit(1);
  }
  return { emails, commit: flags.includes('--yes') };
}

function printApplications(emails, applications) {
  console.log('\nApplications found:');
  for (const email of emails) {
    const matches = applications.filter((a) => a.email === email);
    console.log(`  ${email}: ${matches.length || 'none'}`);
    for (const app of matches) {
      const deleted = app.soft_deleted ? ', soft-deleted' : '';
      console.log(
        `    ${app.id}  job ${app.job_id}  (${app.status}${deleted})`,
      );
    }
  }
}

async function main() {
  const { emails, commit } = parseArgs(process.argv);

  const config = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  };
  const target = `${config.host || 'localhost'}:${config.port}/${config.database || ''}`;
  const client = new Client(config);
  if (!(await confirmEnvironment(client))) {
    process.exitCode = 1;
    return;
  }

  try {
    await client.connect();
  } catch (err) {
    console.error(
      `Could not connect to ${target}: ${err.message}\n` +
        'Check the DB_* values in .env and that the database is running.',
    );
    process.exitCode = 1;
    return;
  }

  try {
    console.log(`Database: ${target}`);
    await client.query('BEGIN');

    const { rows: applications } = await client.query(
      `SELECT ctid::text             AS ctid,
              job_application_id     AS id,
              job_id,
              LOWER(email)           AS email,
              status,
              deleted_at IS NOT NULL AS soft_deleted
         FROM job.job_applications
        WHERE LOWER(email) = ANY($1::text[])
        ORDER BY created_at
          FOR UPDATE`,
      [emails],
    );

    printApplications(emails, applications);
    if (applications.length === 0) {
      await client.query('ROLLBACK');
      console.log('\nNothing to delete.');
      return;
    }

    const fksByParent = await loadForeignKeys(client);
    const { doomed, order } = await collectDoomed(
      client,
      fksByParent,
      ROOT_KEY,
      applications.map((a) => a.ctid),
    );
    const updates = await collectNullifications(client, fksByParent, doomed);

    printPlan(
      `${applications.length} job application(s)`,
      doomed,
      order,
      updates,
    );

    await applyNullifications(client, updates);
    await applyDeletes(client, doomed, order);

    const { rows: remaining } = await client.query(
      `SELECT 1 FROM job.job_applications
        WHERE job_application_id = ANY($1::uuid[])`,
      [applications.map((a) => a.id)],
    );
    if (remaining.length > 0) {
      throw new Error(`${remaining.length} application(s) were not deleted.`);
    }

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

main();
