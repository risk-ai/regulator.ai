/**
 * Verify a Stripe webhook signature header (Stripe-Signature) against the raw body.
 * Fails closed: a missing secret, header, timestamp or v1 signature is a failure.
 * Accepts any of several v1 signatures (Stripe sends more than one while rotating secrets).
 */
const crypto = require('crypto');

function verifyStripeSignature(rawBody, header, secret, { toleranceSeconds = 300, now = Date.now() } = {}) {
  if (!secret || !header || typeof rawBody !== 'string') return false;

  let timestamp;
  const signatures = [];
  for (const part of String(header).split(',')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key === 't') timestamp = value;
    else if (key === 'v1') signatures.push(value);
  }
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;

  if (Math.abs(now / 1000 - Number(timestamp)) > toleranceSeconds) return false;

  const expected = Buffer.from(
    crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`, 'utf8').digest('hex'),
    'hex'
  );
  return signatures.some((sig) => {
    if (!/^[0-9a-f]+$/i.test(sig)) return false;
    const received = Buffer.from(sig, 'hex');
    return received.length === expected.length && crypto.timingSafeEqual(received, expected);
  });
}

module.exports = { verifyStripeSignature };
