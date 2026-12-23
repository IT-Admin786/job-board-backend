/**
 * Guard for the scripts in this directory: asks before running against
 * anything that isn't a local development database.
 *
 * It counts as development only when NODE_ENV is "development" (or unset, the
 * same default as src/env.ts) and the database host is this machine. The host
 * is checked too because NODE_ENV says nothing about where DB_HOST points.
 * An SSH tunnel to a remote database still looks local.
 */
const readline = require('readline');

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1'];

// A host starting with "/" is a Unix socket directory.
const isLocalHost = (host) =>
  LOCAL_HOSTS.includes(host.toLowerCase()) || host.startsWith('/');

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    // Ctrl+C and Ctrl+D close the prompt without an answer.
    rl.on('close', () => resolve(''));
    rl.question(question, (answer) => {
      resolve(answer.trim());
      rl.close();
    });
  });
}

/**
 * Resolves to true when the script may go on. Takes the pg Client, before
 * connect(), because it holds the host and database that will really be used.
 */
async function confirmEnvironment(client) {
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  if (nodeEnv === 'development' && isLocalHost(client.host)) {
    return true;
  }

  console.warn(
    '\nWARNING: this is not a local development database.\n' +
      `  NODE_ENV: ${nodeEnv}\n` +
      `  Database: ${client.host}:${client.port}/${client.database}\n`,
  );

  if (!process.stdin.isTTY) {
    console.error('Run it from an interactive terminal to confirm.');
    return false;
  }

  const answer = await ask(
    `Type the database name (${client.database}) to continue: `,
  );
  if (answer !== client.database) {
    console.error('\nCancelled, nothing was changed.');
    return false;
  }
  return true;
}

module.exports = { confirmEnvironment };
