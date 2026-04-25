import AWS from "aws-sdk";
import type { CloudProviderRecord } from "@/lib/database/schema";
import { numericOrFallback, parseProviderCredentials, type ProviderApiSnapshot } from "@/lib/cloud-apis/types";

interface AwsConnectionConfig {
  accessKeyId?: string;
  secretAccessKey?: string;
  sessionToken?: string;
  region?: string;
  instanceId?: string;
  manualDailyCost?: number;
  manualPolicyViolations?: number;
}

function getDateRange(days: number) {
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - days);

  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

export async function fetchAwsSnapshot(provider: CloudProviderRecord): Promise<ProviderApiSnapshot> {
  const config = parseProviderCredentials<AwsConnectionConfig>(provider);
  const notes: string[] = [];

  if (!config?.accessKeyId || !config.secretAccessKey) {
    return {
      providerId: provider.id,
      dailyCost: provider.baselineDailyCost,
      usageIndex: provider.baselineUsageIndex,
      policyViolations: provider.policyViolationLimit,
      source: "manual",
      notes: [
        "AWS credentials missing. Using baseline values until API keys are provided.",
      ],
    };
  }

  const awsConfig: AWS.ConfigurationOptions = {
    region: config.region ?? "us-east-1",
    credentials: new AWS.Credentials({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      sessionToken: config.sessionToken,
    }),
    maxRetries: 2,
  };

  const costExplorer = new AWS.CostExplorer({ ...awsConfig, region: "us-east-1" });
  const cloudWatch = new AWS.CloudWatch(awsConfig);

  let dailyCost = provider.baselineDailyCost;
  let usageIndex = provider.baselineUsageIndex;

  try {
    const { start, end } = getDateRange(7);
    const costData = await costExplorer
      .getCostAndUsage({
        TimePeriod: {
          Start: start,
          End: end,
        },
        Granularity: "DAILY",
        Metrics: ["UnblendedCost"],
      })
      .promise();

    const latestGroup = costData.ResultsByTime?.at(-1);
    const amount = latestGroup?.Total?.UnblendedCost?.Amount;

    if (amount) {
      dailyCost = Number.parseFloat(amount);
      notes.push(`Cost Explorer daily cost pulled for ${latestGroup?.TimePeriod?.Start}.`);
    } else {
      notes.push("Cost Explorer returned no recent amount. Baseline daily cost was kept.");
    }
  } catch (error) {
    notes.push(`AWS Cost Explorer request failed: ${(error as Error).message}`);
  }

  try {
    if (config.instanceId) {
      const endTime = new Date();
      const startTime = new Date(endTime.getTime() - 60 * 60 * 1000);

      const cpuData = await cloudWatch
        .getMetricStatistics({
          Namespace: "AWS/EC2",
          MetricName: "CPUUtilization",
          Period: 300,
          StartTime: startTime,
          EndTime: endTime,
          Statistics: ["Average"],
          Dimensions: [{ Name: "InstanceId", Value: config.instanceId }],
        })
        .promise();

      const datapoints = cpuData.Datapoints ?? [];
      if (datapoints.length > 0) {
        const total = datapoints.reduce((sum, point) => sum + (point.Average ?? 0), 0);
        usageIndex = Number((total / datapoints.length).toFixed(2));
        notes.push("CloudWatch CPU utilization averaged over the last hour.");
      } else {
        notes.push("CloudWatch returned no CPU datapoints. Baseline usage index was kept.");
      }
    } else {
      notes.push("No EC2 instanceId set in AWS credentials JSON; usage index is baseline-derived.");
    }
  } catch (error) {
    notes.push(`AWS CloudWatch metric fetch failed: ${(error as Error).message}`);
  }

  const manualPolicyViolations = numericOrFallback(config.manualPolicyViolations, 0);

  return {
    providerId: provider.id,
    dailyCost: numericOrFallback(config.manualDailyCost, dailyCost),
    usageIndex,
    policyViolations: manualPolicyViolations,
    source: notes.length > 0 ? "api" : "manual",
    notes,
  };
}
