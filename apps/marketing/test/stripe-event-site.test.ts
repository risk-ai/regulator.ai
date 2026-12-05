import { test } from "node:test";
import assert from "node:assert/strict";
import { eventSite, isForeignSiteEvent } from "../src/lib/stripe-checkout.ts";

const ev = (object: unknown) => ({ data: { object } });

test("reads metadata.site and the invoice parent tag", () => {
  assert.equal(eventSite(ev({ metadata: { site: "law.ai" } })), "law.ai");
  assert.equal(eventSite(ev({ parent: { subscription_details: { metadata: { site: "law.ai" } } } })), "law.ai");
  assert.equal(eventSite(ev({ subscription_details: { metadata: { site: "law.ai" } } })), "law.ai");
});
test("another site is foreign, ours is not", () => {
  assert.equal(isForeignSiteEvent(ev({ metadata: { site: "law.ai" } })), true);
  assert.equal(isForeignSiteEvent(ev({ metadata: { site: "regulator.ai" } })), false);
});
test("untagged events are still processed", () => {
  assert.equal(isForeignSiteEvent(ev({})), false);
  assert.equal(isForeignSiteEvent({}), false);
});
