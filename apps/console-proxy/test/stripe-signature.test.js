const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { verifyStripeSignature } = require('../lib/stripe-signature');

const secret = 'whsec_test_dummy';
const body = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
const now = 1_800_000_000_000;
const t = Math.floor(now / 1000);
const sign = (ts, payload, key = secret) =>
  crypto.createHmac('sha256', key).update(`${ts}.${payload}`).digest('hex');

test('accepts a valid signature', () => {
  assert.equal(verifyStripeSignature(body, `t=${t},v1=${sign(t, body)}`, secret, { now }), true);
});
test('accepts when one of several v1 signatures matches', () => {
  assert.equal(verifyStripeSignature(body, `t=${t},v1=${'0'.repeat(64)},v1=${sign(t, body)}`, secret, { now }), true);
});
test('rejects a missing header (previously skipped verification)', () => {
  assert.equal(verifyStripeSignature(body, null, secret, { now }), false);
  assert.equal(verifyStripeSignature(body, '', secret, { now }), false);
});
test('rejects when no secret is configured (previously accepted everything)', () => {
  assert.equal(verifyStripeSignature(body, `t=${t},v1=${sign(t, body)}`, '', { now }), false);
});
test('rejects a tampered body', () => {
  assert.equal(verifyStripeSignature(body + ' ', `t=${t},v1=${sign(t, body)}`, secret, { now }), false);
});
test('rejects a signature made with another secret', () => {
  assert.equal(verifyStripeSignature(body, `t=${t},v1=${sign(t, body, 'whsec_other')}`, secret, { now }), false);
});
test('rejects an old timestamp (replay)', () => {
  const old = t - 600;
  assert.equal(verifyStripeSignature(body, `t=${old},v1=${sign(old, body)}`, secret, { now }), false);
});
test('rejects malformed headers', () => {
  assert.equal(verifyStripeSignature(body, 'garbage', secret, { now }), false);
  assert.equal(verifyStripeSignature(body, `t=abc,v1=${sign(t, body)}`, secret, { now }), false);
  assert.equal(verifyStripeSignature(body, `t=${t},v1=zz`, secret, { now }), false);
});
