"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AlertsTable } from "@/components/AlertsTable";
import { BillingChart } from "@/components/BillingChart";
import { CloudProviderCard } from "@/components/CloudProviderCard";

interface Provider {
  id: string;
  provider: "aws" | "gcp" | "azure";
  accountName: string;
  accountId: string;
  baselineDailyCost: number;
  baselineUsageIndex: number;
  policyViolationLimit: number;
  latestSnapshot: {
    dailyCost: number;
    usageIndex: number;
    policyViolations: number;
    capturedAt: string;
  } | null;
}

interface Alert {
  id: string;
  providerId: string;
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  details: string;
  riskScore: number;
  recommendations: string[];
  createdAt: string;
}

interface Snapshot {
  id: string;
  providerId: string;
  dailyCost: number;
  usageIndex: number;
  capturedAt: string;
}

interface Monitor {
  id: string;
  providerId: string;
  name: string;
  thresholds: {
    billingSpikePercent: number;
    usageSpikePercent: number;
    policyViolationLimit: number;
    alertRiskScore: number;
  };
}

interface DashboardAppProps {
  initialData: {
    providers: Provider[];
    monitors: Monitor[];
    alerts: Alert[];
    snapshots: Snapshot[];
  };
  accessEmail: string;
}

export function DashboardApp({ initialData, accessEmail }: DashboardAppProps) {
  const [providers, setProviders] = useState(initialData.providers);
  const [monitors, setMonitors] = useState(initialData.monitors);
  const [alerts, setAlerts] = useState(initialData.alerts);
  const [snapshots, setSnapshots] = useState(initialData.snapshots);

  const [isSubmittingProvider, setIsSubmittingProvider] = useState(false);
  const [isSavingMonitor, setIsSavingMonitor] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [providerForm, setProviderForm] = useState({
    provider: "aws" as "aws" | "gcp" | "azure",
    accountName: "",
    accountId: "",
    baselineDailyCost: "250",
    baselineUsageIndex: "40",
    policyViolationLimit: "3",
    credentialsJson: "",
  });

  const [monitorForm, setMonitorForm] = useState({
    providerId: "",
    name: "",
    billingSpikePercent: "35",
    usageSpikePercent: "40",
    policyViolationLimit: "3",
    alertRiskScore: "60",
  });

  const providerNamesById = useMemo(() => {
    return Object.fromEntries(
      providers.map((provider) => [provider.id, `${provider.provider.toUpperCase()} • ${provider.accountName}`]),
    );
  }, [providers]);

  const chartPoints = useMemo(() => {
    return snapshots.map((snapshot) => ({
      capturedAt: snapshot.capturedAt,
      dailyCost: snapshot.dailyCost,
      usageIndex: snapshot.usageIndex,
      providerName: providerNamesById[snapshot.providerId] ?? "Unknown provider",
    }));
  }, [providerNamesById, snapshots]);

  const riskSummary = useMemo(() => {
    const critical = alerts.filter((alert) => alert.severity === "critical").length;
    const high = alerts.filter((alert) => alert.severity === "high").length;
    const avgRisk =
      alerts.length > 0
        ? Math.round(alerts.reduce((sum, alert) => sum + alert.riskScore, 0) / alerts.length)
        : 0;

    return { critical, high, avgRisk };
  }, [alerts]);

  async function refreshData() {
    const response = await fetch("/api/monitors", { cache: "no-store" });
    const payload = (await response.json()) as {
      providers: Provider[];
      monitors: Monitor[];
      alerts: Alert[];
      snapshots: Snapshot[];
    };

    if (!response.ok) {
      throw new Error("Could not refresh dashboard data.");
    }

    setProviders(payload.providers);
    setMonitors(payload.monitors);
    setAlerts(payload.alerts);
    setSnapshots(payload.snapshots);
  }

  async function submitProvider() {
    setStatusMessage(null);
    setIsSubmittingProvider(true);

    try {
      const response = await fetch("/api/cloud-providers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...providerForm,
          baselineDailyCost: Number(providerForm.baselineDailyCost),
          baselineUsageIndex: Number(providerForm.baselineUsageIndex),
          policyViolationLimit: Number(providerForm.policyViolationLimit),
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to add cloud provider.");
      }

      setProviderForm({
        provider: "aws",
        accountName: "",
        accountId: "",
        baselineDailyCost: "250",
        baselineUsageIndex: "40",
        policyViolationLimit: "3",
        credentialsJson: "",
      });

      await refreshData();
      setStatusMessage("Cloud provider connected. Initial monitor has been created.");
    } catch (error) {
      setStatusMessage((error as Error).message);
    } finally {
      setIsSubmittingProvider(false);
    }
  }

  async function saveMonitor() {
    setStatusMessage(null);

    if (!monitorForm.providerId) {
      setStatusMessage("Select a provider before saving monitor thresholds.");
      return;
    }

    setIsSavingMonitor(true);

    try {
      const response = await fetch("/api/monitors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "create",
          providerId: monitorForm.providerId,
          name:
            monitorForm.name.trim() ||
            `Monitor for ${providerNamesById[monitorForm.providerId] ?? "selected account"}`,
          thresholds: {
            billingSpikePercent: Number(monitorForm.billingSpikePercent),
            usageSpikePercent: Number(monitorForm.usageSpikePercent),
            policyViolationLimit: Number(monitorForm.policyViolationLimit),
            alertRiskScore: Number(monitorForm.alertRiskScore),
          },
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to save monitor thresholds.");
      }

      await refreshData();
      setStatusMessage("Monitor thresholds updated.");
    } catch (error) {
      setStatusMessage((error as Error).message);
    } finally {
      setIsSavingMonitor(false);
    }
  }

  async function runNow() {
    setStatusMessage(null);
    setIsRunning(true);

    try {
      const response = await fetch("/api/monitors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "run" }),
      });

      const payload = (await response.json()) as {
        report?: { providersChecked: number; alertsCreated: number };
        error?: string;
      };

      if (!response.ok || !payload.report) {
        throw new Error(payload.error ?? "Unable to run monitoring cycle.");
      }

      await refreshData();
      setStatusMessage(
        `Monitoring cycle complete: checked ${payload.report.providersChecked} provider(s), created ${payload.report.alertsCreated} alert(s).`,
      );
    } catch (error) {
      setStatusMessage((error as Error).message);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-10">
      <section className="mb-8 flex flex-col gap-4 rounded-2xl border border-[#243244] bg-[#111827]/90 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.08em] text-[#9fb0c2]">Authenticated as {accessEmail}</p>
          <h1 className="text-2xl font-bold text-[#e6edf3] md:text-3xl">Cloud Suspension Risk Dashboard</h1>
          <p className="mt-2 max-w-3xl text-sm text-[#9fb0c2]">
            The scheduler runs every 15 minutes. Use Run Scan Now to force an immediate anomaly check after infra changes.
          </p>
        </div>
        <button
          type="button"
          onClick={runNow}
          disabled={isRunning}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${isRunning ? "animate-spin" : ""}`} />
          {isRunning ? "Running scan..." : "Run Scan Now"}
        </button>
      </section>

      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#243244] bg-[#111827]/80 p-4">
          <p className="text-xs uppercase tracking-wide text-[#9fb0c2]">Critical alerts</p>
          <p className="mt-2 text-3xl font-semibold text-red-400">{riskSummary.critical}</p>
        </div>
        <div className="rounded-xl border border-[#243244] bg-[#111827]/80 p-4">
          <p className="text-xs uppercase tracking-wide text-[#9fb0c2]">High alerts</p>
          <p className="mt-2 text-3xl font-semibold text-orange-300">{riskSummary.high}</p>
        </div>
        <div className="rounded-xl border border-[#243244] bg-[#111827]/80 p-4">
          <p className="text-xs uppercase tracking-wide text-[#9fb0c2]">Average risk score</p>
          <p className="mt-2 text-3xl font-semibold text-cyan-300">{riskSummary.avgRisk}</p>
        </div>
      </section>

      <section className="mb-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#243244] bg-[#111827]/80 p-4 md:p-6">
          <h2 className="mb-1 text-lg font-semibold text-[#e6edf3]">Connect cloud account</h2>
          <p className="mb-4 text-sm text-[#9fb0c2]">
            Add credentials JSON to pull API metrics. Leave blank to run with baseline-only monitoring.
          </p>

          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={providerForm.provider}
                onChange={(event) =>
                  setProviderForm((current) => ({
                    ...current,
                    provider: event.target.value as "aws" | "gcp" | "azure",
                  }))
                }
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              >
                <option value="aws">AWS</option>
                <option value="gcp">GCP</option>
                <option value="azure">Azure</option>
              </select>
              <input
                value={providerForm.accountName}
                onChange={(event) =>
                  setProviderForm((current) => ({ ...current, accountName: event.target.value }))
                }
                placeholder="Production Account"
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              />
            </div>

            <input
              value={providerForm.accountId}
              onChange={(event) =>
                setProviderForm((current) => ({ ...current, accountId: event.target.value }))
              }
              placeholder="123456789012 or project-id"
              className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="number"
                min="0"
                value={providerForm.baselineDailyCost}
                onChange={(event) =>
                  setProviderForm((current) => ({ ...current, baselineDailyCost: event.target.value }))
                }
                placeholder="Baseline daily cost"
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              />
              <input
                type="number"
                min="0"
                value={providerForm.baselineUsageIndex}
                onChange={(event) =>
                  setProviderForm((current) => ({ ...current, baselineUsageIndex: event.target.value }))
                }
                placeholder="Baseline usage"
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              />
              <input
                type="number"
                min="0"
                value={providerForm.policyViolationLimit}
                onChange={(event) =>
                  setProviderForm((current) => ({ ...current, policyViolationLimit: event.target.value }))
                }
                placeholder="Policy limit"
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              />
            </div>

            <textarea
              value={providerForm.credentialsJson}
              onChange={(event) =>
                setProviderForm((current) => ({ ...current, credentialsJson: event.target.value }))
              }
              rows={6}
              placeholder='{"accessKeyId":"...","secretAccessKey":"...","instanceId":"i-..."}'
              className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 font-mono text-xs text-[#e6edf3]"
            />

            <button
              type="button"
              onClick={submitProvider}
              disabled={isSubmittingProvider}
              className="rounded-lg bg-[#1f6feb] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmittingProvider ? "Saving provider..." : "Connect Provider"}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#243244] bg-[#111827]/80 p-4 md:p-6">
          <h2 className="mb-1 text-lg font-semibold text-[#e6edf3]">Tune monitor thresholds</h2>
          <p className="mb-4 text-sm text-[#9fb0c2]">
            Set sensitivity based on account volatility. Lower thresholds trigger earlier alerts.
          </p>

          <div className="grid gap-3">
            <select
              value={monitorForm.providerId}
              onChange={(event) =>
                setMonitorForm((current) => ({ ...current, providerId: event.target.value }))
              }
              className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
            >
              <option value="">Select provider</option>
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.provider.toUpperCase()} • {provider.accountName}
                </option>
              ))}
            </select>

            <input
              value={monitorForm.name}
              onChange={(event) =>
                setMonitorForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Weekend suspension risk monitor"
              className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="number"
                min="1"
                value={monitorForm.billingSpikePercent}
                onChange={(event) =>
                  setMonitorForm((current) => ({ ...current, billingSpikePercent: event.target.value }))
                }
                placeholder="Billing spike %"
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              />
              <input
                type="number"
                min="1"
                value={monitorForm.usageSpikePercent}
                onChange={(event) =>
                  setMonitorForm((current) => ({ ...current, usageSpikePercent: event.target.value }))
                }
                placeholder="Usage spike %"
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="number"
                min="0"
                value={monitorForm.policyViolationLimit}
                onChange={(event) =>
                  setMonitorForm((current) => ({ ...current, policyViolationLimit: event.target.value }))
                }
                placeholder="Policy violation limit"
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              />
              <input
                type="number"
                min="10"
                max="100"
                value={monitorForm.alertRiskScore}
                onChange={(event) =>
                  setMonitorForm((current) => ({ ...current, alertRiskScore: event.target.value }))
                }
                placeholder="Alert score threshold"
                className="rounded-lg border border-[#243244] bg-[#0f172a] px-3 py-2 text-sm text-[#e6edf3]"
              />
            </div>

            <button
              type="button"
              onClick={saveMonitor}
              disabled={isSavingMonitor}
              className="rounded-lg bg-[#374151] px-4 py-2 text-sm font-semibold text-[#e6edf3] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSavingMonitor ? "Saving monitor..." : "Save Thresholds"}
            </button>
          </div>
        </div>
      </section>

      {statusMessage ? (
        <p className="mb-6 rounded-lg border border-[#243244] bg-[#0f172a] px-4 py-3 text-sm text-[#9fb0c2]">
          {statusMessage}
        </p>
      ) : null}

      <section className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {providers.length === 0 ? (
          <div className="col-span-full rounded-xl border border-[#243244] bg-[#111827]/80 p-6 text-sm text-[#9fb0c2]">
            No cloud providers connected yet. Add AWS, GCP, or Azure accounts above to start monitoring.
          </div>
        ) : (
          providers.map((provider) => <CloudProviderCard key={provider.id} provider={provider} />)
        )}
      </section>

      <section className="mb-8">
        <BillingChart points={chartPoints} />
      </section>

      <AlertsTable alerts={alerts} providerNamesById={providerNamesById} />

      <section className="mt-8 rounded-xl border border-[#243244] bg-[#111827]/80 p-4 text-sm text-[#9fb0c2]">
        Scheduler status: active every 15 minutes in long-running Node environments. For serverless deployments,
        trigger <code className="rounded bg-[#0f172a] px-1 py-0.5">POST /api/monitors</code> with{" "}
        <code className="rounded bg-[#0f172a] px-1 py-0.5">{'{ \"action\": \"run\" }'}</code> from an external
        cron service.
      </section>
    </main>
  );
}
