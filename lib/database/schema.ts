import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type CloudProviderType = "aws" | "gcp" | "azure";

export interface CloudProviderRecord {
  id: string;
  provider: CloudProviderType;
  accountName: string;
  accountId: string;
  credentialsJson: string;
  baselineDailyCost: number;
  baselineUsageIndex: number;
  policyViolationLimit: number;
  createdAt: string;
  updatedAt: string;
}

export interface MonitorThresholds {
  billingSpikePercent: number;
  usageSpikePercent: number;
  policyViolationLimit: number;
  alertRiskScore: number;
}

export interface MonitorRecord {
  id: string;
  providerId: string;
  name: string;
  enabled: boolean;
  thresholds: MonitorThresholds;
  createdAt: string;
  updatedAt: string;
}

export type AlertSeverity = "low" | "medium" | "high" | "critical";

export interface AlertRecord {
  id: string;
  monitorId: string;
  providerId: string;
  severity: AlertSeverity;
  title: string;
  details: string;
  riskScore: number;
  recommendations: string[];
  createdAt: string;
}

export interface SnapshotRecord {
  id: string;
  providerId: string;
  dailyCost: number;
  usageIndex: number;
  policyViolations: number;
  source: "api" | "manual";
  notes: string[];
  capturedAt: string;
}

export interface PurchaseRecord {
  id: string;
  email: string;
  provider: "stripe" | "lemonsqueezy";
  active: boolean;
  checkoutId: string;
  amount: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

interface DataStore {
  providers: CloudProviderRecord[];
  monitors: MonitorRecord[];
  alerts: AlertRecord[];
  snapshots: SnapshotRecord[];
  purchases: PurchaseRecord[];
}

const STORE_PATH = path.join(process.cwd(), "data", "cloud-suspension-monitor.json");
const DEFAULT_STORE: DataStore = {
  providers: [],
  monitors: [],
  alerts: [],
  snapshots: [],
  purchases: [],
};

let writeQueue = Promise.resolve<DataStore>(DEFAULT_STORE);
let initialized = false;

async function ensureStore() {
  if (initialized) return;

  await mkdir(path.dirname(STORE_PATH), { recursive: true });

  try {
    await readFile(STORE_PATH, "utf8");
  } catch {
    await writeFile(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), "utf8");
  }

  initialized = true;
}

async function readStore(): Promise<DataStore> {
  await ensureStore();
  const raw = await readFile(STORE_PATH, "utf8");

  try {
    return JSON.parse(raw) as DataStore;
  } catch {
    return DEFAULT_STORE;
  }
}

async function commitStore(store: DataStore) {
  await writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

async function mutateStore(mutator: (store: DataStore) => DataStore | Promise<DataStore>) {
  writeQueue = writeQueue.then(async () => {
    const current = await readStore();
    const next = await mutator(current);
    await commitStore(next);
    return next;
  });

  return writeQueue;
}

export function maskCredentials(credentialsJson: string) {
  if (!credentialsJson.trim()) return "";
  return "••••••••";
}

export async function listProviders() {
  const store = await readStore();
  return [...store.providers].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function addProvider(input: {
  provider: CloudProviderType;
  accountName: string;
  accountId: string;
  credentialsJson: string;
  baselineDailyCost: number;
  baselineUsageIndex: number;
  policyViolationLimit: number;
}) {
  const now = new Date().toISOString();
  const provider: CloudProviderRecord = {
    id: randomUUID(),
    provider: input.provider,
    accountName: input.accountName,
    accountId: input.accountId,
    credentialsJson: input.credentialsJson,
    baselineDailyCost: input.baselineDailyCost,
    baselineUsageIndex: input.baselineUsageIndex,
    policyViolationLimit: input.policyViolationLimit,
    createdAt: now,
    updatedAt: now,
  };

  await mutateStore((store) => {
    store.providers.push(provider);
    return store;
  });

  return provider;
}

export async function getProvider(providerId: string) {
  const store = await readStore();
  return store.providers.find((provider) => provider.id === providerId) ?? null;
}

export async function listMonitors() {
  const store = await readStore();
  return [...store.monitors].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function addMonitor(input: {
  providerId: string;
  name: string;
  enabled?: boolean;
  thresholds: MonitorThresholds;
}) {
  const now = new Date().toISOString();
  const monitor: MonitorRecord = {
    id: randomUUID(),
    providerId: input.providerId,
    name: input.name,
    enabled: input.enabled ?? true,
    thresholds: input.thresholds,
    createdAt: now,
    updatedAt: now,
  };

  await mutateStore((store) => {
    store.monitors.push(monitor);
    return store;
  });

  return monitor;
}

export async function upsertProviderMonitor(input: {
  providerId: string;
  name: string;
  thresholds: MonitorThresholds;
}) {
  const now = new Date().toISOString();

  const updated = await mutateStore((store) => {
    const existing = store.monitors.find((monitor) => monitor.providerId === input.providerId);
    if (existing) {
      existing.thresholds = input.thresholds;
      existing.name = input.name;
      existing.updatedAt = now;
      return store;
    }

    store.monitors.push({
      id: randomUUID(),
      providerId: input.providerId,
      name: input.name,
      enabled: true,
      thresholds: input.thresholds,
      createdAt: now,
      updatedAt: now,
    });

    return store;
  });

  return updated.monitors.find((monitor) => monitor.providerId === input.providerId) ?? null;
}

export async function getProviderMonitor(providerId: string) {
  const store = await readStore();
  return store.monitors.find((monitor) => monitor.providerId === providerId) ?? null;
}

export async function listAlerts(limit = 50) {
  const store = await readStore();
  return [...store.alerts]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit);
}

export async function addAlert(input: {
  monitorId: string;
  providerId: string;
  severity: AlertSeverity;
  title: string;
  details: string;
  riskScore: number;
  recommendations: string[];
}) {
  const alert: AlertRecord = {
    id: randomUUID(),
    monitorId: input.monitorId,
    providerId: input.providerId,
    severity: input.severity,
    title: input.title,
    details: input.details,
    riskScore: input.riskScore,
    recommendations: input.recommendations,
    createdAt: new Date().toISOString(),
  };

  await mutateStore((store) => {
    store.alerts.push(alert);
    return store;
  });

  return alert;
}

export async function listSnapshots(providerId?: string, limit = 100) {
  const store = await readStore();
  const filtered = providerId
    ? store.snapshots.filter((snapshot) => snapshot.providerId === providerId)
    : store.snapshots;

  return [...filtered]
    .sort((a, b) => (a.capturedAt < b.capturedAt ? 1 : -1))
    .slice(0, limit);
}

export async function addSnapshot(input: {
  providerId: string;
  dailyCost: number;
  usageIndex: number;
  policyViolations: number;
  source: "api" | "manual";
  notes: string[];
}) {
  const snapshot: SnapshotRecord = {
    id: randomUUID(),
    providerId: input.providerId,
    dailyCost: input.dailyCost,
    usageIndex: input.usageIndex,
    policyViolations: input.policyViolations,
    source: input.source,
    notes: input.notes,
    capturedAt: new Date().toISOString(),
  };

  await mutateStore((store) => {
    store.snapshots.push(snapshot);
    return store;
  });

  return snapshot;
}

export async function upsertPurchase(input: {
  email: string;
  provider: "stripe" | "lemonsqueezy";
  checkoutId: string;
  active: boolean;
  amount: number;
  currency: string;
}) {
  const now = new Date().toISOString();

  const store = await mutateStore((current) => {
    const existing = current.purchases.find((purchase) => purchase.email === input.email);

    if (existing) {
      existing.provider = input.provider;
      existing.checkoutId = input.checkoutId;
      existing.active = input.active;
      existing.amount = input.amount;
      existing.currency = input.currency;
      existing.updatedAt = now;
      return current;
    }

    current.purchases.push({
      id: randomUUID(),
      email: input.email,
      provider: input.provider,
      checkoutId: input.checkoutId,
      active: input.active,
      amount: input.amount,
      currency: input.currency,
      createdAt: now,
      updatedAt: now,
    });

    return current;
  });

  return store.purchases.find((purchase) => purchase.email === input.email) ?? null;
}

export async function findActivePurchaseByEmail(email: string) {
  const store = await readStore();
  return (
    store.purchases.find(
      (purchase) => purchase.email.toLowerCase() === email.toLowerCase() && purchase.active,
    ) ?? null
  );
}

export async function getDashboardData() {
  const [providers, monitors, alerts, snapshots] = await Promise.all([
    listProviders(),
    listMonitors(),
    listAlerts(100),
    listSnapshots(undefined, 400),
  ]);

  const latestByProvider = new Map<string, SnapshotRecord>();
  for (const snapshot of snapshots) {
    if (!latestByProvider.has(snapshot.providerId)) {
      latestByProvider.set(snapshot.providerId, snapshot);
    }
  }

  const providersWithLatest = providers.map((provider) => ({
    ...provider,
    maskedCredentials: maskCredentials(provider.credentialsJson),
    latestSnapshot: latestByProvider.get(provider.id) ?? null,
  }));

  return {
    providers: providersWithLatest,
    monitors,
    alerts,
    snapshots,
  };
}
