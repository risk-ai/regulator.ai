import { NextResponse } from "next/server";
import { createCheckoutSession, priceForPlan, type Plan } from "@/lib/stripe-checkout";

export async function POST(request: Request) {
  try {
    const { plan, email, name } = await request.json();

    const priceId = priceForPlan(plan);
    if (!priceId) {
      return NextResponse.json(
        { error: "Invalid plan. Use 'team' or 'business'." },
        { status: 400 }
      );
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return NextResponse.json(
        { error: "Stripe not configured" },
        { status: 500 }
      );
    }

    // Return to the origin that started checkout, so previews stay on the preview.
    const origin = new URL(request.url).origin;

    const session = await createCheckoutSession(
      { plan: plan as Plan, priceId, origin, email, name },
      stripeKey
    );

    if (session.error) {
      console.error("Stripe error:", session.error.message);
      return NextResponse.json(
        { error: session.error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
