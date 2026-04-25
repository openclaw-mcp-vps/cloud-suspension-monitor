"use client";

interface AlertsTableProps {
  alerts: Array<{
    id: string;
    providerId: string;
    severity: "low" | "medium" | "high" | "critical";
    title: string;
    details: string;
    riskScore: number;
    createdAt: string;
    recommendations: string[];
  }>;
  providerNamesById: Record<string, string>;
}

function severityClass(severity: "low" | "medium" | "high" | "critical") {
  if (severity === "critical") return "bg-red-950/70 text-red-300 border border-red-700/80";
  if (severity === "high") return "bg-orange-950/70 text-orange-300 border border-orange-700/80";
  if (severity === "medium") return "bg-yellow-950/70 text-yellow-300 border border-yellow-700/80";
  return "bg-emerald-950/70 text-emerald-300 border border-emerald-700/80";
}

export function AlertsTable({ alerts, providerNamesById }: AlertsTableProps) {
  if (alerts.length === 0) {
    return (
      <section className="rounded-xl border border-[#243244] bg-[#111827]/80 p-6">
        <h2 className="mb-2 text-lg font-semibold text-[#e6edf3]">Alert feed</h2>
        <p className="text-sm text-[#9fb0c2]">No alerts yet. When risk exceeds your configured score, incidents appear here.</p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-[#243244] bg-[#111827]/80">
      <div className="border-b border-[#243244] px-6 py-4">
        <h2 className="text-lg font-semibold text-[#e6edf3]">Alert feed</h2>
        <p className="text-sm text-[#9fb0c2]">Prioritized suspension risk events across all connected providers.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#243244] text-left text-sm">
          <thead className="bg-[#0f172a] text-[#9fb0c2]">
            <tr>
              <th className="px-4 py-3 font-medium">Severity</th>
              <th className="px-4 py-3 font-medium">Provider</th>
              <th className="px-4 py-3 font-medium">Alert</th>
              <th className="px-4 py-3 font-medium">Risk score</th>
              <th className="px-4 py-3 font-medium">Detected</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#243244]">
            {alerts.map((alert) => (
              <tr key={alert.id}>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold uppercase ${severityClass(alert.severity)}`}>
                    {alert.severity}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#c6d2de]">{providerNamesById[alert.providerId] ?? "Unknown provider"}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-[#e6edf3]">{alert.title}</p>
                  <p className="line-clamp-2 text-xs text-[#9fb0c2]">{alert.details}</p>
                </td>
                <td className="px-4 py-3 text-[#e6edf3]">{alert.riskScore}</td>
                <td className="px-4 py-3 text-[#9fb0c2]">{new Date(alert.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
