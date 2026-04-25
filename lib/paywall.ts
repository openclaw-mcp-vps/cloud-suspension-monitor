import { createHmac } from "node:crypto";

export const ACCESS_COOKIE_NAME = "csm_access";
const ACCESS_TTL_SECONDS = 60 * 60 * 24 * 30;

interface AccessPayload {
  email: string;
  exp: number;
}

function getSigningSecret() {
  return (
    process.env.ACCESS_COOKIE_SECRET ||
    process.env.STRIPE_WEBHOOK_SECRET ||
    "development-only-change-this"
  );
}

function signPayload(payloadBase64: string) {
  return createHmac("sha256", getSigningSecret()).update(payloadBase64).digest("base64url");
}

export function createAccessToken(email: string) {
  const payload: AccessPayload = {
    email: email.toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + ACCESS_TTL_SECONDS,
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = signPayload(payloadBase64);

  return `${payloadBase64}.${signature}`;
}

export function verifyAccessToken(token?: string | null) {
  if (!token) return null;

  const [payloadBase64, signature] = token.split(".");
  if (!payloadBase64 || !signature) return null;

  const expectedSignature = signPayload(payloadBase64);
  if (signature !== expectedSignature) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf8")) as AccessPayload;

    if (!payload.email || !payload.exp) {
      return null;
    }

    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export const ACCESS_COOKIE_MAX_AGE = ACCESS_TTL_SECONDS;
