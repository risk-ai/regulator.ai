// The ai.ventures Stripe sandbox is shared: every site's sandbox webhook
// endpoint receives every site's events. Checkout objects created by this app
// carry metadata.site = 'regulator.ai'. An event tagged with another site is
// acknowledged (200) and ignored so it never touches our database.
// Untagged events (older live objects, Dashboard-made objects) are still
// processed as before.

const SITE = 'regulator.ai';

function eventSite(event) {
  const obj = event && event.data && event.data.object;
  if (!obj || typeof obj !== 'object') return null;
  return (
    (obj.metadata && obj.metadata.site) ||
    // Invoices (API 2025-03+) carry the subscription's metadata here.
    (obj.parent && obj.parent.subscription_details &&
      obj.parent.subscription_details.metadata &&
      obj.parent.subscription_details.metadata.site) ||
    // Older invoice shape.
    (obj.subscription_details && obj.subscription_details.metadata &&
      obj.subscription_details.metadata.site) ||
    null
  );
}

function isForeignSiteEvent(event, site = SITE) {
  const tag = eventSite(event);
  return Boolean(tag) && tag !== site;
}

module.exports = { SITE, eventSite, isForeignSiteEvent };
