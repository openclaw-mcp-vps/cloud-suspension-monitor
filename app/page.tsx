import Link from "next/link";
import { ArrowRight, BellRing, CloudCog, ShieldAlert, Wallet } from "lucide-react";

const faqs = [
  {
    question: "How does this help prevent surprise suspensions?",
    answer:
      "The system continuously scores billing spikes, usage anomalies, and policy violations. When risk rises, your team gets immediate alerting and a response checklist before provider enforcement triggers.",
  },
  {
    question: "What cloud providers are supported?",
    answer:
      "AWS, Google Cloud, and Azure are supported. You can connect one provider or all three and see cross-cloud risk from one dashboard.",
  },
  {
    question: "How quickly do alerts fire?",
    answer:
      "Monitors run every 15 minutes in persistent runtimes, and you can trigger on-demand scans after deployments or billing changes for immediate feedback.",
  },
  {
    question: "How is access controlled after purchase?",
    answer:
      "Stripe webhook events activate the purchase record for your checkout email, then the dashboard issues a secure HTTP-only access cookie after purchase verification.",
  },
];

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 opacity-60">
        <div className="absolute -left-32 top-10 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute right-0 top-0 h-[30rem] w-[30rem] rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <section className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-6 py-20">
        <p className="mb-4 inline-flex w-fit rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.1em] text-cyan-300">
          DevOps Risk Intelligence
        </p>
        <h1 className="max-w-4xl text-4xl font-bold leading-tight text-[#e6edf3] md:text-6xl">
          Get alerts before cloud providers suspend your account
        </h1>
        <p className="mt-6 max-w-3xl text-lg text-[#9fb0c2] md:text-xl">
          Teams have reported cloud accounts being suspended at 1:00 AM on weekends with minimal warning.
          Cloud Suspension Monitor tracks pre-suspension signals across billing, usage, and policy health so your team can respond early.
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <a
            href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            Start for $49/mo
            <ArrowRight className="h-4 w-4" />
          </a>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-lg border border-[#243244] px-6 py-3 text-sm font-semibold text-[#c6d2de] transition hover:bg-[#1f2937]"
          >
            Open Dashboard
          </Link>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-12">
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-xl border border-[#243244] bg-[#111827]/80 p-5">
            <Wallet className="mb-3 h-6 w-6 text-cyan-300" />
            <h2 className="mb-2 text-lg font-semibold text-[#e6edf3]">Problem: invisible billing drift</h2>
            <p className="text-sm text-[#9fb0c2]">
              Unusual spend growth often starts hours before enforcement. By the time teams notice, payment and anti-fraud systems may already be escalating account reviews.
            </p>
          </article>
          <article className="rounded-xl border border-[#243244] bg-[#111827]/80 p-5">
            <CloudCog className="mb-3 h-6 w-6 text-cyan-300" />
            <h2 className="mb-2 text-lg font-semibold text-[#e6edf3]">Problem: runaway workload spikes</h2>
            <p className="text-sm text-[#9fb0c2]">
              Compromised credentials, misconfigured autoscaling, and batch loops create abrupt usage spikes that resemble abuse to provider risk systems.
            </p>
          </article>
          <article className="rounded-xl border border-[#243244] bg-[#111827]/80 p-5">
            <ShieldAlert className="mb-3 h-6 w-6 text-cyan-300" />
            <h2 className="mb-2 text-lg font-semibold text-[#e6edf3]">Problem: policy warnings get missed</h2>
            <p className="text-sm text-[#9fb0c2]">
              Security and compliance warnings are spread across consoles and inboxes. Teams lose time correlating signals while suspension risk keeps rising.
            </p>
          </article>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="rounded-2xl border border-[#243244] bg-[#111827]/80 p-8 md:p-10">
          <h2 className="text-2xl font-bold text-[#e6edf3] md:text-3xl">Purpose-built for startups and agencies running multi-cloud infrastructure</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-[#243244] bg-[#0f172a] p-4 text-sm text-[#c6d2de]">
              Unified risk scoring across AWS, GCP, and Azure with configurable thresholds by account.
            </div>
            <div className="rounded-lg border border-[#243244] bg-[#0f172a] p-4 text-sm text-[#c6d2de]">
              15-minute anomaly scans with immediate Slack/email alerts when risk crosses your escalation threshold.
            </div>
            <div className="rounded-lg border border-[#243244] bg-[#0f172a] p-4 text-sm text-[#c6d2de]">
              Action-oriented alerts that include likely causes and concrete triage actions for on-call engineers.
            </div>
            <div className="rounded-lg border border-[#243244] bg-[#0f172a] p-4 text-sm text-[#c6d2de]">
              Cookie-based paywall access after Stripe purchase so teams can onboard quickly without custom auth plumbing.
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="rounded-2xl border border-[#243244] bg-[#111827]/80 p-8">
          <div className="mb-6 flex items-center gap-3">
            <BellRing className="h-6 w-6 text-cyan-300" />
            <h2 className="text-2xl font-bold text-[#e6edf3]">Simple pricing for serious incident prevention</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="text-4xl font-bold text-[#e6edf3]">$49<span className="text-lg font-medium text-[#9fb0c2]">/month</span></p>
              <ul className="mt-4 space-y-2 text-sm text-[#c6d2de]">
                <li>Cross-cloud monitoring for AWS, GCP, Azure</li>
                <li>Billing and usage anomaly detection</li>
                <li>Policy violation risk scoring</li>
                <li>Email and Slack notifications</li>
                <li>On-demand scans after deployments</li>
              </ul>
            </div>
            <div className="flex flex-col justify-center gap-3">
              <a
                href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                Buy Now
              </a>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-lg border border-[#243244] px-5 py-3 text-sm font-semibold text-[#c6d2de] transition hover:bg-[#1f2937]"
              >
                Access Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        <h2 className="mb-6 text-2xl font-bold text-[#e6edf3]">FAQ</h2>
        <div className="space-y-3">
          {faqs.map((faq) => (
            <article key={faq.question} className="rounded-xl border border-[#243244] bg-[#111827]/80 p-5">
              <h3 className="text-base font-semibold text-[#e6edf3]">{faq.question}</h3>
              <p className="mt-2 text-sm text-[#9fb0c2]">{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
