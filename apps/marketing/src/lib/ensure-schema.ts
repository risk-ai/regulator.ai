// Additive, idempotent schema changes applied automatically on first use, so
// deploys need no manual migration step. Only ADD COLUMN IF NOT EXISTS /
// CREATE INDEX IF NOT EXISTS belong here: nothing that changes or deletes
// existing data. Mirrors database/migrations/007_is_test_flag.sql.
// Backup: Neon point-in-time restore (restore point = deploy time in the PR).

export const SCHEMA_STATEMENTS = [
  "ALTER TABLE IF EXISTS regulator.tenants ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false",
  "ALTER TABLE IF EXISTS regulator.payment_events ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false",
  "CREATE INDEX IF NOT EXISTS idx_tenants_is_test ON regulator.tenants(id) WHERE is_test = true",
];

type Queryable = { query: (sql: string) => Promise<unknown> };

let pending: Promise<void> | null = null;

// Runs once per process; retries after a failure.
export function ensureSchema(db: Queryable): Promise<void> {
  if (!pending) {
    pending = (async () => {
      for (const sql of SCHEMA_STATEMENTS) await db.query(sql);
    })().catch((err) => {
      pending = null;
      console.warn("[schema] ensureSchema failed:", err instanceof Error ? err.message : err);
    });
  }
  return pending;
}
