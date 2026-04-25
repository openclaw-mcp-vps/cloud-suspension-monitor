import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getDashboardData,
  listProviders,
  upsertProviderMonitor,
} from "@/lib/database/schema";
import { runMonitoringCycle } from "@/lib/monitoring/runner";
import { ensureMonitoringScheduler } from "@/lib/monitoring/scheduler";

const createMonitorSchema = z.object({
  action: z.literal("create"),
  providerId: z.string().min(1),
  name: z.string().min(3),
  thresholds: z.object({
    billingSpikePercent: z.coerce.number().min(1).max(300),
    usageSpikePercent: z.coerce.number().min(1).max(300),
    policyViolationLimit: z.coerce.number().int().min(0).max(500),
    alertRiskScore: z.coerce.number().min(10).max(100),
  }),
});

const runMonitorSchema = z.object({
  action: z.literal("run"),
});

const monitorActionSchema = z.union([createMonitorSchema, runMonitorSchema]);

export async function GET() {
  ensureMonitoringScheduler();

  const [data, providers] = await Promise.all([getDashboardData(), listProviders()]);

  return NextResponse.json({
    monitors: data.monitors,
    alerts: data.alerts,
    snapshots: data.snapshots,
    providers,
  });
}

export async function POST(request: Request) {
  ensureMonitoringScheduler();

  try {
    const payload = monitorActionSchema.parse(await request.json());

    if (payload.action === "create") {
      const monitor = await upsertProviderMonitor({
        providerId: payload.providerId,
        name: payload.name,
        thresholds: payload.thresholds,
      });

      return NextResponse.json({ monitor }, { status: 201 });
    }

    const report = await runMonitoringCycle();
    return NextResponse.json({ report }, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid monitor payload.",
          issues: error.issues,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error: "Failed to process monitor request.",
      },
      { status: 500 },
    );
  }
}
