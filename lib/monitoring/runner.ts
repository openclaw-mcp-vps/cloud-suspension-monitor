import {
  addAlert,
  addSnapshot,
  getProviderMonitor,
  listProviders,
  listSnapshots,
  upsertProviderMonitor,
  type CloudProviderRecord,
  type MonitorThresholds,
} from "@/lib/database/schema";
import { fetchAwsSnapshot } from "@/lib/cloud-apis/aws";
import { fetchAzureSnapshot } from "@/lib/cloud-apis/azure";
import { fetchGcpSnapshot } from "@/lib/cloud-apis/gcp";
import { detectSuspensionRisk } from "@/lib/monitoring/anomaly-detector";
import { sendEmailAlert } from "@/lib/notifications/email";
import { sendSlackAlert } from "@/lib/notifications/slack";

function defaultThresholds(provider: CloudProviderRecord): MonitorThresholds {
  return {
    billingSpikePercent: 35,
    usageSpikePercent: 40,
    policyViolationLimit: provider.policyViolationLimit,
    alertRiskScore: 60,
  };
}

async function fetchProviderSnapshot(provider: CloudProviderRecord) {
  if (provider.provider === "aws") {
    return fetchAwsSnapshot(provider);
  }

  if (provider.provider === "gcp") {
    return fetchGcpSnapshot(provider);
  }

  return fetchAzureSnapshot(provider);
}

export async function runMonitoringCycle() {
  const providers = await listProviders();

  if (providers.length === 0) {
    return {
      ranAt: new Date().toISOString(),
      providersChecked: 0,
      alertsCreated: 0,
      results: [],
    };
  }

  let alertsCreated = 0;

  const results = await Promise.all(
    providers.map(async (provider) => {
      const existingMonitor = await getProviderMonitor(provider.id);
      const monitor =
        existingMonitor ??
        (await upsertProviderMonitor({
          providerId: provider.id,
          name: `${provider.accountName} suspension risk monitor`,
          thresholds: defaultThresholds(provider),
        }));

      if (!monitor || !monitor.enabled) {
        return {
          providerId: provider.id,
          provider: provider.provider,
          riskScore: 0,
          createdAlert: false,
          reasons: ["Monitor is disabled."],
        };
      }

      const recentHistory = await listSnapshots(provider.id, 7);
      const providerSnapshot = await fetchProviderSnapshot(provider);

      const snapshot = await addSnapshot({
        providerId: provider.id,
        dailyCost: providerSnapshot.dailyCost,
        usageIndex: providerSnapshot.usageIndex,
        policyViolations: providerSnapshot.policyViolations,
        source: providerSnapshot.source,
        notes: providerSnapshot.notes,
      });

      const assessment = detectSuspensionRisk({
        baselineDailyCost: provider.baselineDailyCost,
        baselineUsageIndex: provider.baselineUsageIndex,
        policyViolationLimit: provider.policyViolationLimit,
        latest: snapshot,
        recentHistory,
        thresholds: monitor.thresholds,
      });

      let createdAlert = false;

      if (assessment.riskScore >= monitor.thresholds.alertRiskScore) {
        createdAlert = true;
        alertsCreated += 1;

        const title = `${provider.provider.toUpperCase()} suspension risk for ${provider.accountName}`;
        const details = [
          `Risk score ${assessment.riskScore} (${assessment.severity}).`,
          ...assessment.reasons,
          ...providerSnapshot.notes,
        ].join(" ");

        await addAlert({
          monitorId: monitor.id,
          providerId: provider.id,
          severity: assessment.severity,
          title,
          details,
          riskScore: assessment.riskScore,
          recommendations: assessment.recommendations,
        });

        await Promise.all([
          sendEmailAlert({
            subject: title,
            title,
            details,
            recommendations: assessment.recommendations,
          }),
          sendSlackAlert({
            title,
            details,
            riskScore: assessment.riskScore,
            recommendations: assessment.recommendations,
          }),
        ]);
      }

      return {
        providerId: provider.id,
        provider: provider.provider,
        riskScore: assessment.riskScore,
        createdAlert,
        reasons: assessment.reasons,
        billingSpikePercent: assessment.billingSpikePercent,
        usageSpikePercent: assessment.usageSpikePercent,
      };
    }),
  );

  return {
    ranAt: new Date().toISOString(),
    providersChecked: providers.length,
    alertsCreated,
    results,
  };
}
