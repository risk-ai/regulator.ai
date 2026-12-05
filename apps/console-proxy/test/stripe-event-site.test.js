const test = require('node:test');
const assert = require('node:assert');
const { eventSite, isForeignSiteEvent } = require('../lib/stripe-event-site');

const ev = (object) => ({ type: 'x', data: { object } });

test('reads metadata.site on the event object', () => {
  assert.equal(eventSite(ev({ metadata: { site: 'law.ai' } })), 'law.ai');
});
test('reads the invoice tag at parent.subscription_details.metadata.site', () => {
  assert.equal(eventSite(ev({ parent: { subscription_details: { metadata: { site: 'law.ai' } } } })), 'law.ai');
});
test('reads the older invoice subscription_details shape', () => {
  assert.equal(eventSite(ev({ subscription_details: { metadata: { site: 'law.ai' } } })), 'law.ai');
});
test('another site is foreign', () => {
  assert.equal(isForeignSiteEvent(ev({ metadata: { site: 'law.ai' } })), true);
});
test('our own site is not foreign', () => {
  assert.equal(isForeignSiteEvent(ev({ metadata: { site: 'regulator.ai' } })), false);
});
test('untagged events are still processed', () => {
  assert.equal(isForeignSiteEvent(ev({ metadata: {} })), false);
  assert.equal(isForeignSiteEvent(ev({})), false);
  assert.equal(isForeignSiteEvent({}), false);
});
