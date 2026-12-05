// Additive, idempotent schema changes applied automatically on first use, so
// deploys need no manual migration step. Only ADD COLUMN IF NOT EXISTS /
// CREATE INDEX IF NOT EXISTS belong here: nothing that changes or deletes
// existing data. Mirrors database/migrations/007_is_test_flag.sql.
// Backup: Neon point-in-time restore (restore point = deploy time in the PR).

const STATEMENTS = [
  'ALTER TABLE IF EXISTS regulator.tenants ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false',
  'ALTER TABLE IF EXISTS regulator.payment_events ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false',
  'CREATE INDEX IF NOT EXISTS idx_tenants_is_test ON regulator.tenants(id) WHERE is_test = true',
];

let pending = null;

// query: (sql, params) => Promise. Runs once per process; retries after a failure.
function ensureSchema(query) {
  if (!pending) {
    pending = (async () => {
      for (const sql of STATEMENTS) await query(sql, []);
    })().catch((err) => {
      pending = null;
      console.warn('[schema] ensureSchema failed:', err.message);
    });
  }
  return pending;
}

module.exports = { ensureSchema, STATEMENTS };
