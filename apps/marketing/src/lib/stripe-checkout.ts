// The one place this app creates Stripe Checkout Sessions.
// Every session and its subscription carry metadata.site, so a shared billing
// backend (or a webhook that receives events for several sites) can tell
// which site an object belongs to.

export const SITE = "regulator.ai";
export const APP = "marketing";

export type Plan = "team" | "business";

export function priceForPlan(
  plan: string,
  env: Record<string, string | undefined> = process.env
): string | undefined {
  if (plan === "team") return env.STRIPE_TEAM_PRICE;
  if (plan === "business") return env.STRIPE_BUSINESS_PRICE;
  return undefined;
}

export interface CheckoutInput {
  plan: Plan;
  priceId: string;
  origin: string;
  email?: string;
  name?: string;
}

/** Form-encoded body for POST /v1/checkout/sessions. Pure, so it can be unit tested. */
export function checkoutSessionParams(input: CheckoutInput): URLSearchParams {
  const { plan, priceId, origin, email, name } = input;
  const p = new URLSearchParams();
  p.append("mode", "subscription");
  p.append("success_url", `${origin}/signup/success?plan=${plan}&session_id={CHECKOUT_SESSION_ID}`);
  p.append("cancel_url", `${origin}/signup?plan=${plan}`);
  p.append("line_items[0][price]", priceId);
  p.append("line_items[0][quantity]", "1");
  p.append("allow_promotion_codes", "true");
  p.append("billing_address_collection", "required");
  if (email) p.append("customer_email", email);

  const meta: Record<string, string> = { site: SITE, app: APP, plan, domain: SITE };
  for (const [k, v] of Object.entries(meta)) {
    p.append(`metadata[${k}]`, v);
    p.append(`subscription_data[metadata][${k}]`, v);
  }
  if (name) p.append("metadata[customer_name]", name);
  return p;
}

export async function createCheckoutSession(
  input: CheckoutInput,
  secretKey: string
): Promise<{ url?: string; id?: string; error?: { message: string } }> {
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(secretKey + ":").toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: checkoutSessionParams(input).toString(),
  });
  return response.json();
}

// The ai.ventures Stripe sandbox is shared: every site's sandbox webhook
// endpoint receives every site's events. Events tagged with another site are
// acknowledged and ignored. Untagged events are processed as before.
type SiteTagged = {
  metadata?: Record<string, string> | null;
  parent?: { subscription_details?: { metadata?: Record<string, string> | null } | null } | null;
  subscription_details?: { metadata?: Record<string, string> | null } | null;
};

export function eventSite(event: { data?: { object?: unknown } } | null | undefined): string | null {
  const obj = event?.data?.object as SiteTagged | undefined;
  if (!obj || typeof obj !== "object") return null;
  return (
    obj.metadata?.site ||
    obj.parent?.subscription_details?.metadata?.site ||
    obj.subscription_details?.metadata?.site ||
    null
  );
}

export function isForeignSiteEvent(
  event: { data?: { object?: unknown } } | null | undefined,
  site: string = SITE,
): boolean {
  const tag = eventSite(event);
  return Boolean(tag) && tag !== site;
}
