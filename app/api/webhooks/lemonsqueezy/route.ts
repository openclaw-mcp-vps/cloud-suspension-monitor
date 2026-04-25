import { NextResponse } from "next/server";
import { extractLemonSqueezyPurchase, verifyLemonSqueezySignature } from "@/lib/lemonsqueezy";
import { upsertPurchase } from "@/lib/database/schema";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");

  const isValid = verifyLemonSqueezySignature(
    rawBody,
    signature,
    process.env.LEMONSQUEEZY_WEBHOOK_SECRET,
  );

  if (!isValid) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    const payload = JSON.parse(rawBody) as unknown;
    const purchase = extractLemonSqueezyPurchase(payload as never);

    if (purchase) {
      await upsertPurchase({
        email: purchase.email,
        provider: "lemonsqueezy",
        checkoutId: purchase.checkoutId,
        active: purchase.active,
        amount: purchase.amount,
        currency: purchase.currency,
      });
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
}
