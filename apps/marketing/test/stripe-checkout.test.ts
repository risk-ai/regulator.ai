import { test } from "node:test";
import assert from "node:assert/strict";
import { checkoutSessionParams, priceForPlan } from "../src/lib/stripe-checkout.ts";

test("session and subscription both carry metadata.site", () => {
  const p = checkoutSessionParams({ plan: "team", priceId: "price_x", origin: "https://preview.example" });
  assert.equal(p.get("metadata[site]"), "regulator.ai");
  assert.equal(p.get("subscription_data[metadata][site]"), "regulator.ai");
  assert.equal(p.get("subscription_data[metadata][plan]"), "team");
  assert.equal(p.get("metadata[app]"), "marketing");
});

test("success URL keeps the origin and the session id placeholder", () => {
  const p = checkoutSessionParams({ plan: "business", priceId: "price_y", origin: "https://preview.example" });
  assert.equal(p.get("success_url"), "https://preview.example/signup/success?plan=business&session_id={CHECKOUT_SESSION_ID}");
  assert.equal(p.get("cancel_url"), "https://preview.example/signup?plan=business");
});

test("unknown plans have no price", () => {
  assert.equal(priceForPlan("enterprise", { STRIPE_TEAM_PRICE: "a" }), undefined);
  assert.equal(priceForPlan("team", { STRIPE_TEAM_PRICE: "a" }), "a");
});
