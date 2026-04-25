import type { AlertSeverity, MonitorThresholds, SnapshotRecord } from "@/lib/database/schema";

interface RiskInput {
  baselineDailyCost: number;
  baselineUsageIndex: number;
  policyViolationLimit: number;
  latest: SnapshotRecord;
  recentHistory: SnapshotRecord[];
  thresholds: MonitorThresholds;
}

export interface RiskAssessment {
  riskScore: number;
  severity: AlertSeverity;
  reasons: string[];
  recommendations: string[];
  billingSpikePercent: number;
  usageSpikePercent: number;
}

function calculatePercentChange(current: number, baseline: number) {
  if (baseline <= 0) {
    return current > 0 ? 100 : 0;
  }

  return ((current - baseline) / baseline) * 100;
}

function getSeverity(riskScore: number): AlertSeverity {
  if (riskScore >= 80) return "critical";
  if (riskScore >= 60) return "high";
  if (riskScore >= 40) return "medium";
  return "low";
}

export function detectSuspensionRisk(input: RiskInput): RiskAssessment {
  const reasons: string[] = [];
  const recommendations: string[] = [];

  const history = input.recentHistory.slice(0, 7);

  const historicalAverageCost =
    history.length > 0
      ? history.reduce((sum, snapshot) => sum + snapshot.dailyCost, 0) / history.length
      : input.baselineDailyCost;

  const historicalAverageUsage =
    history.length > 0
      ? history.reduce((sum, snapshot) => sum + snapshot.usageIndex, 0) / history.length
      : input.baselineUsageIndex;

  const billingBaseline = Math.max(historicalAverageCost, input.baselineDailyCost);
  const usageBaseline = Math.max(historicalAverageUsage, input.baselineUsageIndex);

  const billingSpikePercent = calculatePercentChange(input.latest.dailyCost, billingBaseline);
  const usageSpikePercent = calculatePercentChange(input.latest.usageIndex, usageBaseline);

  let riskScore = 0;

  if (billingSpikePercent >= input.thresholds.billingSpikePercent) {
    const billingImpact = Math.min(45, 20 + billingSpikePercent * 0.35);
    riskScore += billingImpact;

    reasons.push(
      `Billing is up ${billingSpikePercent.toFixed(1)}% vs baseline (threshold ${input.thresholds.billingSpikePercent}%).`,
    );
    recommendations.push("Review recent SKU-level billing deltas and set temporary spend caps.");
  }

  if (usageSpikePercent >= input.thresholds.usageSpikePercent) {
    const usageImpact = Math.min(30, 10 + usageSpikePercent * 0.28);
    riskScore += usageImpact;

    reasons.push(
      `Resource usage index is up ${usageSpikePercent.toFixed(1)}% vs baseline (threshold ${input.thresholds.usageSpikePercent}%).`,
    );
    recommendations.push("Inspect autoscaling, unexpected traffic sources, and runaway jobs.");
  }

  if (input.latest.policyViolations > input.thresholds.policyViolationLimit) {
    const excess = input.latest.policyViolations - input.thresholds.policyViolationLimit;
    const policyImpact = Math.min(35, 15 + excess * 5);
    riskScore += policyImpact;

    reasons.push(
      `${input.latest.policyViolations} policy violations detected (limit ${input.thresholds.policyViolationLimit}).`,
    );
    recommendations.push("Prioritize IAM, security policy, and abuse complaint remediation in the provider console.");
  }

  const runDate = new Date(input.latest.capturedAt);
  const utcHour = runDate.getUTCHours();
  const day = runDate.getUTCDay();
  const isWeekend = day === 0 || day === 6;
  const isOffHours = utcHour <= 8 || utcHour >= 22;

  if (isWeekend && isOffHours && riskScore >= 40) {
    riskScore += 8;
    reasons.push("Risk is elevated because anomalies landed during weekend off-hours.");
    recommendations.push("Escalate to on-call immediately and verify billing + policy inboxes.");
  }

  const cappedRiskScore = Math.min(100, Math.round(riskScore));

  if (reasons.length === 0) {
    recommendations.push("No high-risk anomalies detected. Keep monitoring cadence at 15 minutes.");
  }

  return {
    riskScore: cappedRiskScore,
    severity: getSeverity(cappedRiskScore),
    reasons,
    recommendations,
    billingSpikePercent,
    usageSpikePercent,
  };
}
