const { test } = require('node:test');
const assert = require('node:assert/strict');
const { planPriceId, checkoutSessionParams, customerParams, LIVE_PRICES } = require('../lib/stripe-checkout');

test('preview never falls back to live price IDs', () => {
  assert.equal(planPriceId('team', { VERCEL_ENV: 'preview' }), null);
  assert.equal(planPriceId('team', {}), null);
});

test('env override wins in every environment', () => {
  assert.equal(planPriceId('team', { VERCEL_ENV: 'preview', STRIPE_TEAM_PRICE: 'price_test' }), 'price_test');
  assert.equal(planPriceId('business', { VERCEL_ENV: 'production', STRIPE_BUSINESS_PRICE: 'price_b' }), 'price_b');
});

test('production falls back to live price IDs', () => {
  assert.equal(planPriceId('team', { VERCEL_ENV: 'production' }), LIVE_PRICES.team);
  assert.equal(planPriceId('enterprise', { VERCEL_ENV: 'production' }), null);
});

test('session, subscription and customer carry metadata.site', () => {
  const s = checkoutSessionParams({ plan: 'team', priceId: 'p', customerId: 'cus_1', tenantId: 't1', consoleUrl: 'https://c' });
  assert.equal(s.metadata.site, 'regulator.ai');
  assert.equal(s.subscription_data.metadata.site, 'regulator.ai');
  assert.equal(s.subscription_data.metadata.tenant_id, 't1');
  assert.equal(s.success_url, 'https://c/#settings?checkout=success');
  const c = customerParams({ email: 'a@b.c', name: 'n', tenantId: 't1', userId: 'u1' });
  assert.equal(c.metadata.site, 'regulator.ai');
  assert.equal(c.metadata.user_id, 'u1');
});
