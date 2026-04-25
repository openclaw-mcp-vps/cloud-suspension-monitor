import { createHmac } from "node:crypto";
import { lemonSqueezySetup } from "@lemonsqueezy/lemonsqueezy.js";

export interface LemonSqueezyWebhookEvent {
  meta?: {
    event_name?: string;
    custom_data?: Record<string, unknown>;
  };
  data?: {
    id?: string;
    attributes?: {
      user_email?: string;
      total?: number;
      currency?: string;
      status?: string;
    };
  };
}

export function verifyLemonSqueezySignature(rawBody: string, signature: string | null, secret?: string) {
  if (!signature || !secret) {
    return false;
  }

  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  return digest === signature;
}

export function initializeLemonSqueezy(apiKey?: string) {
  if (!apiKey) return;
  lemonSqueezySetup({ apiKey });
}

export function extractLemonSqueezyPurchase(event: LemonSqueezyWebhookEvent) {
  const eventName = event.meta?.event_name;
  const email = event.data?.attributes?.user_email;

  if (!eventName || !email) {
    return null;
  }

  return {
    eventName,
    email,
    checkoutId: String(event.data?.id ?? ""),
    amount: Number(event.data?.attributes?.total ?? 0),
    currency: String(event.data?.attributes?.currency ?? "usd"),
    active: String(event.data?.attributes?.status ?? "").toLowerCase() !== "refunded",
  };
}
