/**
 * Migration runner — reads all SQL files from supabase/migrations/ in
 * alphabetical order, tracks executed migrations in a _migrations table,
 * and applies only the pending ones.
 *
 * Usage:
 *   node scripts/migrate.js
 *
 * Requires DATABASE_URL or SUPABASE_DB_CONNECTION_STRING in the environment.
 */

const { readdir, readFile } = require('fs/promises');
const { join } = require('path');
const pg = require('pg');

const ROOT = join(__dirname, '..');
const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');

const connectionString =
  process.env.DATABASE_URL ||
  process.env.SUPABASE_DB_CONNECTION_STRING;

if (!connectionString) {
  console.error('ERROR: DATABASE_URL or SUPABASE_DB_CONNECTION_STRING env var is required.');
  process.exit(1);
}

const { Pool } = pg;
const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS public._migrations (
      id         serial      PRIMARY KEY,
      filename   text        UNIQUE NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

async function getApplied(client) {
  const { rows } = await client.query('SELECT filename FROM public._migrations ORDER BY id');
  return new Set(rows.map(r => r.filename));
}

async function run() {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    const applied = await getApplied(client);

    const files = (await readdir(MIGRATIONS_DIR))
      .filter(f => f.endsWith('.sql'))
      .sort();

    const pending = files.filter(f => !applied.has(f));

    if (pending.length === 0) {
      console.log('✓ Database is up to date. No pending migrations.');
      return;
    }

    console.log(`Applying ${pending.length} migration(s)…\n`);

    for (const file of pending) {
      const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf-8');
      console.log(`  ▶ ${file}`);
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query(
          'INSERT INTO public._migrations (filename) VALUES ($1)',
          [file],
        );
        await client.query('COMMIT');
        console.log(`  ✓ Done`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`  ✗ Failed: ${err.message}`);
        throw err;
      }
    }

    console.log('\n✓ All migrations applied successfully.');
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(err => {
  console.error('\nMigration failed:', err.message);
  process.exit(1);
});
