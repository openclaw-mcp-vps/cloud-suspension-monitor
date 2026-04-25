"use client";

import { useState } from "react";
import Link from "next/link";

export function PaywallGate() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function claimAccess() {
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/access/claim", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Could not verify purchase for this email.");
        setIsSubmitting(false);
        return;
      }

      window.location.reload();
    } catch {
      setError("Network error while verifying purchase.");
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center px-6 py-20">
      <div className="rounded-2xl border border-[#243244] bg-[#111827]/90 p-8 shadow-[0_30px_120px_rgba(0,0,0,0.35)] md:p-12">
        <p className="mb-3 inline-flex rounded-full border border-cyan-600/40 bg-cyan-600/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-cyan-300">
          Paid Dashboard
        </p>
        <h1 className="mb-4 text-3xl font-bold leading-tight text-[#e6edf3] md:text-4xl">
          Real-time suspension risk monitoring for AWS, GCP, and Azure
        </h1>
        <p className="mb-6 text-base text-[#9fb0c2]">
          Access includes cross-cloud anomaly scans every 15 minutes, policy violation tracking, and immediate email/Slack escalation when risk passes your threshold.
        </p>

        <div className="mb-7 grid gap-3 text-sm text-[#c6d2de] md:grid-cols-2">
          <div className="rounded-lg border border-[#243244] bg-[#0f172a] p-3">Billing spike detection before providers trigger anti-fraud holds</div>
          <div className="rounded-lg border border-[#243244] bg-[#0f172a] p-3">Usage outlier tracking to catch compromised workloads fast</div>
          <div className="rounded-lg border border-[#243244] bg-[#0f172a] p-3">Policy warning consolidation from IAM and abuse signals</div>
          <div className="rounded-lg border border-[#243244] bg-[#0f172a] p-3">Actionable response checklist embedded in every alert</div>
        </div>

        <div className="mb-8 flex flex-col gap-3 sm:flex-row">
          <a
            href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            Buy Access for $49/mo
          </a>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-[#243244] px-5 py-3 text-sm font-semibold text-[#c6d2de] transition hover:bg-[#1f2937]"
          >
            View Product Details
          </Link>
        </div>

        <div className="rounded-xl border border-[#243244] bg-[#0f172a]/80 p-4">
          <h2 className="mb-2 text-lg font-semibold text-[#e6edf3]">Already purchased?</h2>
          <p className="mb-4 text-sm text-[#9fb0c2]">
            Enter the checkout email after Stripe webhook delivery to unlock your cookie-based dashboard session.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-[#243244] bg-[#111827] px-3 py-2 text-sm text-[#e6edf3] outline-none ring-cyan-500 transition focus:ring-2"
              placeholder="you@company.com"
            />
            <button
              type="button"
              disabled={isSubmitting || !email}
              onClick={claimAccess}
              className="inline-flex items-center justify-center rounded-lg bg-[#1f6feb] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Verifying..." : "Unlock Dashboard"}
            </button>
          </div>

          {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}
        </div>
      </div>
    </main>
  );
}
