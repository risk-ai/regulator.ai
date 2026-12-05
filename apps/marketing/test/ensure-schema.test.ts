import { test } from "node:test";
import assert from "node:assert/strict";
import { ensureSchema, SCHEMA_STATEMENTS } from "../src/lib/ensure-schema.ts";

test("schema statements are additive and idempotent only", () => {
  for (const sql of SCHEMA_STATEMENTS) {
    assert.match(sql, /IF NOT EXISTS/);
    assert.doesNotMatch(sql, /\b(DROP|DELETE|UPDATE|TRUNCATE|ALTER COLUMN|RENAME)\b/i);
  }
});

test("runs each statement once per process", async () => {
  const seen: string[] = [];
  const db = { query: async (sql: string) => { seen.push(sql); } };
  await ensureSchema(db);
  await ensureSchema(db);
  assert.equal(seen.length, SCHEMA_STATEMENTS.length);
});
