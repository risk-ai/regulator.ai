/**
 * The one place the console builds Stripe Checkout Sessions and customers.
 * Every object carries metadata.site so a shared billing backend, or a webhook
 * that sees events from several sites on one Stripe account, can route it.
 */

const SITE = 'regulator.ai';
const APP = 'console';

// Live price IDs. Used only when VERCEL_ENV is production and no env override is set.
const LIVE_PRICES = {
  team: 'price_1TEsu03ZBaXqWjSyTUFuMGm6',
  business: 'price_1TEsu03ZBaXqWjSyojbaCGJS',
};

const PRICE_ENV = {
  team: 'STRIPE_TEAM_PRICE',
  business: 'STRIPE_BUSINESS_PRICE',
};

/**
 * Price for a plan. Preview and development must set STRIPE_TEAM_PRICE and
 * STRIPE_BUSINESS_PRICE to sandbox prices; they never fall back to live IDs.
 */
function planPriceId(plan, env = process.env) {
  if (!PRICE_ENV[plan]) return null;
  const override = env[PRICE_ENV[plan]];
  if (override) return override;
  return env.VERCEL_ENV === 'production' ? LIVE_PRICES[plan] : null;
}

function siteMetadata(extra = {}) {
  return { site: SITE, app: APP, ...extra };
}

function customerParams({ email, name, tenantId, userId }) {
  return { email, name, metadata: siteMetadata({ tenant_id: tenantId, user_id: userId }) };
}

function checkoutSessionParams({ plan, priceId, customerId, tenantId, consoleUrl }) {
  const meta = siteMetadata({ plan, tenant_id: tenantId });
  return {
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${consoleUrl}/#settings?checkout=success`,
    cancel_url: `${consoleUrl}/#settings?checkout=canceled`,
    metadata: meta,
    subscription_data: { metadata: meta },
  };
}

module.exports = { SITE, APP, LIVE_PRICES, planPriceId, siteMetadata, customerParams, checkoutSessionParams };
