const test = require('node:test');
const assert = require('node:assert');
const { STATEMENTS } = require('../lib/ensure-schema');

test('schema statements are additive and idempotent only', () => {
  for (const sql of STATEMENTS) {
    assert.match(sql, /IF NOT EXISTS/);
    assert.doesNotMatch(sql, /\b(DROP|DELETE|UPDATE|TRUNCATE|ALTER COLUMN|RENAME)\b/i);
  }
});

test('runs each statement once per process', async () => {
  delete require.cache[require.resolve('../lib/ensure-schema')];
  const { ensureSchema } = require('../lib/ensure-schema');
  const seen = [];
  const q = async (sql) => { seen.push(sql); };
  await ensureSchema(q);
  await ensureSchema(q);
  assert.equal(seen.length, STATEMENTS.length);
});
