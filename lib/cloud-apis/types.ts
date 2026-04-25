import type { CloudProviderRecord } from "@/lib/database/schema";

export interface ProviderApiSnapshot {
  providerId: string;
  dailyCost: number;
  usageIndex: number;
  policyViolations: number;
  source: "api" | "manual";
  notes: string[];
}

export function parseProviderCredentials<T>(provider: CloudProviderRecord) {
  if (!provider.credentialsJson.trim()) {
    return null;
  }

  try {
    return JSON.parse(provider.credentialsJson) as T;
  } catch {
    return null;
  }
}

export function numericOrFallback(value: unknown, fallback: number) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}
