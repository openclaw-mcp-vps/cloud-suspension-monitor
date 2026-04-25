import { NextResponse } from "next/server";
import { z } from "zod";
import { findActivePurchaseByEmail } from "@/lib/database/schema";
import {
  ACCESS_COOKIE_MAX_AGE,
  ACCESS_COOKIE_NAME,
  createAccessToken,
} from "@/lib/paywall";

const claimSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  try {
    const payload = claimSchema.parse(await request.json());
    const purchase = await findActivePurchaseByEmail(payload.email);

    if (!purchase) {
      return NextResponse.json(
        {
          error:
            "No active purchase found for this email. Complete checkout first or verify webhook delivery.",
        },
        { status: 403 },
      );
    }

    const token = createAccessToken(payload.email);
    const response = NextResponse.json({ ok: true, email: payload.email });

    response.cookies.set({
      name: ACCESS_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: ACCESS_COOKIE_MAX_AGE,
      path: "/",
    });

    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "A valid email is required.",
          issues: error.issues,
        },
        { status: 400 },
      );
    }

    return NextResponse.json({ error: "Unable to claim dashboard access." }, { status: 500 });
  }
}
