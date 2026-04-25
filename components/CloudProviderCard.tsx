"use client";

import { Activity, AlertTriangle, Cloud, ShieldAlert } from "lucide-react";

interface ProviderCardSnapshot {
  dailyCost: number;
  usageIndex: number;
  policyViolations: number;
  capturedAt: string;
}

interface CloudProviderCardProps {
  provider: {
    id: string;
    provider: "aws" | "gcp" | "azure";
    accountName: string;
    accountId: string;
    baselineDailyCost: number;
    baselineUsageIndex: number;
    policyViolationLimit: number;
    latestSnapshot: ProviderCardSnapshot | null;
  };
}

function deltaPercent(current: number, baseline: number) {
  if (baseline <= 0) return current > 0 ? 100 : 0;
  return ((current - baseline) / baseline) * 100;
}

function formatProviderLabel(provider: "aws" | "gcp" | "azure") {
  if (provider === "aws") return "Amazon Web Services";
  if (provider === "gcp") return "Google Cloud";
  return "Microsoft Azure";
}

export function CloudProviderCard({ provider }: CloudProviderCardProps) {
  const snapshot = provider.latestSnapshot;

  const costDelta = snapshot
    ? deltaPercent(snapshot.dailyCost, provider.baselineDailyCost)
    : 0;

  const usageDelta = snapshot
    ? deltaPercent(snapshot.usageIndex, provider.baselineUsageIndex)
    : 0;

  const policyOverLimit = snapshot
    ? Math.max(0, snapshot.policyViolations - provider.policyViolationLimit)
    : 0;

  return (
    <article className="rounded-xl border border-[#243244] bg-[#111827]/80 p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="mb-1 text-xs uppercase tracking-wide text-[#9fb0c2]">{formatProviderLabel(provider.provider)}</p>
          <h3 className="text-lg font-semibold text-[#e6edf3]">{provider.accountName}</h3>
          <p className="text-sm text-[#9fb0c2]">Account ID: {provider.accountId}</p>
        </div>
        <Cloud className="h-5 w-5 text-[#22d3ee]" />
      </div>

      {snapshot ? (
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-lg border border-[#243244] bg-[#0f172a]/80 px-3 py-2">
            <div className="flex items-center gap-2 text-[#9fb0c2]">
              <Activity className="h-4 w-4" />
              Daily spend
            </div>
            <div className="text-right">
              <p className="font-medium text-[#e6edf3]">${snapshot.dailyCost.toFixed(2)}</p>
              <p className={costDelta > 35 ? "text-[#ef4444]" : "text-[#10b981]"}>
                {costDelta >= 0 ? "+" : ""}
                {costDelta.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#243244] bg-[#0f172a]/80 px-3 py-2">
            <div className="flex items-center gap-2 text-[#9fb0c2]">
              <AlertTriangle className="h-4 w-4" />
              Usage index
            </div>
            <div className="text-right">
              <p className="font-medium text-[#e6edf3]">{snapshot.usageIndex.toFixed(2)}</p>
              <p className={usageDelta > 40 ? "text-[#ef4444]" : "text-[#10b981]"}>
                {usageDelta >= 0 ? "+" : ""}
                {usageDelta.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#243244] bg-[#0f172a]/80 px-3 py-2">
            <div className="flex items-center gap-2 text-[#9fb0c2]">
              <ShieldAlert className="h-4 w-4" />
              Policy findings
            </div>
            <div className="text-right">
              <p className="font-medium text-[#e6edf3]">{snapshot.policyViolations}</p>
              <p className={policyOverLimit > 0 ? "text-[#ef4444]" : "text-[#10b981]"}>
                {policyOverLimit > 0 ? `+${policyOverLimit} over limit` : "Within threshold"}
              </p>
            </div>
          </div>

          <p className="pt-1 text-xs text-[#7f91a5]">
            Last checked {new Date(snapshot.capturedAt).toLocaleString()}
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-[#243244] bg-[#0f172a]/80 px-3 py-6 text-sm text-[#9fb0c2]">
          No snapshots yet. Run a monitor scan to collect billing and usage signals.
        </div>
      )}
    </article>
  );
}
