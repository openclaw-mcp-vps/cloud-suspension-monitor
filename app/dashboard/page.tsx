import { cookies } from "next/headers";
import type { Metadata } from "next";
import { DashboardApp } from "@/components/DashboardApp";
import { PaywallGate } from "@/components/PaywallGate";
import { getDashboardData } from "@/lib/database/schema";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "@/lib/paywall";

export const metadata: Metadata = {
  title: "Dashboard | Cloud Suspension Monitor",
  description: "Paid dashboard for cloud account suspension risk monitoring and anomaly alerts.",
};

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const access = verifyAccessToken(cookieStore.get(ACCESS_COOKIE_NAME)?.value);

  if (!access) {
    return <PaywallGate />;
  }

  const data = await getDashboardData();

  return (
    <DashboardApp
      accessEmail={access.email}
      initialData={{
        providers: data.providers,
        monitors: data.monitors,
        alerts: data.alerts,
        snapshots: data.snapshots,
      }}
    />
  );
}
