"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface BillingPoint {
  capturedAt: string;
  dailyCost: number;
  usageIndex: number;
  providerName: string;
}

interface BillingChartProps {
  points: BillingPoint[];
}

export function BillingChart({ points }: BillingChartProps) {
  const normalized = [...points]
    .sort((a, b) => (a.capturedAt > b.capturedAt ? 1 : -1))
    .slice(-42)
    .map((point) => ({
      ...point,
      time: new Date(point.capturedAt).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));

  return (
    <section className="rounded-xl border border-[#243244] bg-[#111827]/80 p-4 md:p-6">
      <div className="mb-3">
        <h2 className="text-lg font-semibold text-[#e6edf3]">Spend + usage trend</h2>
        <p className="text-sm text-[#9fb0c2]">Recent snapshots collected from connected provider accounts.</p>
      </div>

      <div className="h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={normalized} margin={{ top: 10, right: 20, bottom: 5, left: 0 }}>
            <CartesianGrid stroke="#243244" strokeDasharray="4 4" />
            <XAxis dataKey="time" tick={{ fill: "#9fb0c2", fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis yAxisId="cost" tick={{ fill: "#9fb0c2", fontSize: 11 }} />
            <YAxis yAxisId="usage" orientation="right" tick={{ fill: "#9fb0c2", fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                border: "1px solid #243244",
                borderRadius: "0.75rem",
              }}
              labelStyle={{ color: "#e6edf3" }}
            />
            <Line
              yAxisId="cost"
              type="monotone"
              dataKey="dailyCost"
              stroke="#22d3ee"
              strokeWidth={2}
              dot={false}
              name="Daily cost ($)"
            />
            <Line
              yAxisId="usage"
              type="monotone"
              dataKey="usageIndex"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={false}
              name="Usage index"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
