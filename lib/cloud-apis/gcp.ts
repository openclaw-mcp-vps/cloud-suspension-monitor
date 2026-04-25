import { MetricServiceClient } from "@google-cloud/monitoring";
import type { CloudProviderRecord } from "@/lib/database/schema";
import { numericOrFallback, parseProviderCredentials, type ProviderApiSnapshot } from "@/lib/cloud-apis/types";

interface GcpConnectionConfig {
  projectId?: string;
  clientEmail?: string;
  privateKey?: string;
  serviceAccountJson?: string;
  manualDailyCost?: number;
  manualPolicyViolations?: number;
}

function normalizePrivateKey(privateKey: string) {
  return privateKey.replace(/\\n/g, "\n");
}

export async function fetchGcpSnapshot(provider: CloudProviderRecord): Promise<ProviderApiSnapshot> {
  const config = parseProviderCredentials<GcpConnectionConfig>(provider);
  const notes: string[] = [];

  if (!config?.projectId) {
    return {
      providerId: provider.id,
      dailyCost: provider.baselineDailyCost,
      usageIndex: provider.baselineUsageIndex,
      policyViolations: provider.policyViolationLimit,
      source: "manual",
      notes: ["GCP projectId missing. Using baseline values until credentials are configured."],
    };
  }

  let credentials: { client_email: string; private_key: string } | undefined;

  if (config.serviceAccountJson) {
    try {
      const parsed = JSON.parse(config.serviceAccountJson) as {
        client_email?: string;
        private_key?: string;
      };

      if (parsed.client_email && parsed.private_key) {
        credentials = {
          client_email: parsed.client_email,
          private_key: normalizePrivateKey(parsed.private_key),
        };
      }
    } catch {
      notes.push("GCP serviceAccountJson is not valid JSON.");
    }
  }

  if (!credentials && config.clientEmail && config.privateKey) {
    credentials = {
      client_email: config.clientEmail,
      private_key: normalizePrivateKey(config.privateKey),
    };
  }

  let usageIndex = provider.baselineUsageIndex;

  try {
    const client = new MetricServiceClient({
      projectId: config.projectId,
      credentials,
    });

    const projectName = client.projectPath(config.projectId);
    const endTime = Math.floor(Date.now() / 1000);
    const startTime = endTime - 60 * 60;

    const [series] = await client.listTimeSeries({
      name: projectName,
      filter: 'metric.type="compute.googleapis.com/instance/cpu/utilization"',
      interval: {
        startTime: { seconds: startTime },
        endTime: { seconds: endTime },
      },
      aggregation: {
        alignmentPeriod: { seconds: 300 },
        perSeriesAligner: "ALIGN_MEAN",
      },
      view: "FULL",
    });

    const points: number[] = [];

    for (const metricSeries of series) {
      for (const point of metricSeries.points ?? []) {
        const value = point.value?.doubleValue;
        if (typeof value === "number") {
          points.push(value * 100);
        }
      }
    }

    if (points.length > 0) {
      usageIndex = Number((points.reduce((sum, point) => sum + point, 0) / points.length).toFixed(2));
      notes.push("Cloud Monitoring CPU utilization aggregated from project metrics.");
    } else {
      notes.push("No CPU utilization points found in Cloud Monitoring. Baseline usage index was kept.");
    }
  } catch (error) {
    notes.push(`GCP Monitoring request failed: ${(error as Error).message}`);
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
