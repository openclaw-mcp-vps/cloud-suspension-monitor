import { MetricsQueryClient } from "@azure/monitor-query";
import type { CloudProviderRecord } from "@/lib/database/schema";
import { numericOrFallback, parseProviderCredentials, type ProviderApiSnapshot } from "@/lib/cloud-apis/types";

interface AzureConnectionConfig {
  resourceId?: string;
  bearerToken?: string;
  manualDailyCost?: number;
  manualPolicyViolations?: number;
}

export async function fetchAzureSnapshot(provider: CloudProviderRecord): Promise<ProviderApiSnapshot> {
  const config = parseProviderCredentials<AzureConnectionConfig>(provider);
  const notes: string[] = [];

  if (!config?.resourceId || !config.bearerToken) {
    return {
      providerId: provider.id,
      dailyCost: provider.baselineDailyCost,
      usageIndex: provider.baselineUsageIndex,
      policyViolations: provider.policyViolationLimit,
      source: "manual",
      notes: [
        "Azure resourceId or bearerToken is missing. Using baseline values until credentials are configured.",
      ],
    };
  }

  let usageIndex = provider.baselineUsageIndex;

  try {
    const credential = {
      getToken: async () => ({
        token: config.bearerToken as string,
        expiresOnTimestamp: Date.now() + 30 * 60 * 1000,
      }),
    };

    const client = new MetricsQueryClient(credential as never);
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - 60 * 60 * 1000);

    const result = await client.queryResource(config.resourceId, ["Percentage CPU"], {
      timespan: { startTime, endTime },
      granularity: "PT5M",
      aggregations: ["Average"],
    });

    const values: number[] = [];

    for (const metric of result.metrics ?? []) {
      for (const timeseries of metric.timeseries ?? []) {
        for (const point of timeseries.data ?? []) {
          if (typeof point.average === "number") {
            values.push(point.average);
          }
        }
      }
    }

    if (values.length > 0) {
      usageIndex = Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
      notes.push("Azure Monitor CPU metric pulled from Percentage CPU.");
    } else {
      notes.push("Azure Monitor returned no CPU metric points. Baseline usage index was kept.");
    }
  } catch (error) {
    notes.push(`Azure Monitor request failed: ${(error as Error).message}`);
  }

  return {
    providerId: provider.id,
    dailyCost: numericOrFallback(config.manualDailyCost, provider.baselineDailyCost),
    usageIndex,
    policyViolations: numericOrFallback(config.manualPolicyViolations, provider.policyViolationLimit),
    source: notes.length > 0 ? "api" : "manual",
    notes,
  };
}
