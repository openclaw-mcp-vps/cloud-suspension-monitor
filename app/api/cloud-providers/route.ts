import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addProvider,
  getDashboardData,
  upsertProviderMonitor,
  type CloudProviderType,
} from "@/lib/database/schema";
import { ensureMonitoringScheduler } from "@/lib/monitoring/scheduler";

const providerSchema = z.object({
  provider: z.enum(["aws", "gcp", "azure"]),
  accountName: z.string().min(2, "Account name is required."),
  accountId: z.string().min(2, "Account ID is required."),
  credentialsJson: z.string().default(""),
  baselineDailyCost: z.coerce.number().min(0),
  baselineUsageIndex: z.coerce.number().min(0),
  policyViolationLimit: z.coerce.number().int().min(0),
});

function monitorName(provider: CloudProviderType, accountName: string) {
  return `${provider.toUpperCase()} monitor for ${accountName}`;
}

export async function GET() {
  ensureMonitoringScheduler();
  const data = await getDashboardData();
  return NextResponse.json({ providers: data.providers });
}

export async function POST(request: Request) {
  ensureMonitoringScheduler();

  try {
    const payload = providerSchema.parse(await request.json());

    const provider = await addProvider(payload);

    await upsertProviderMonitor({
      providerId: provider.id,
      name: monitorName(provider.provider, provider.accountName),
      thresholds: {
        billingSpikePercent: 35,
        usageSpikePercent: 40,
        policyViolationLimit: provider.policyViolationLimit,
        alertRiskScore: 60,
      },
    });

    return NextResponse.json({ provider }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid cloud provider payload.",
          issues: error.issues,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error: "Failed to create cloud provider.",
      },
      { status: 500 },
    );
  }
}
