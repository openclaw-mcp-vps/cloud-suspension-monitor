import { CronJob } from "cron";
import { runMonitoringCycle } from "@/lib/monitoring/runner";

declare global {
  // eslint-disable-next-line no-var
  var __csmScheduler: CronJob | undefined;
}

export function ensureMonitoringScheduler() {
  if (global.__csmScheduler) {
    return global.__csmScheduler;
  }

  const job = new CronJob(
    "*/15 * * * *",
    async () => {
      try {
        await runMonitoringCycle();
      } catch (error) {
        console.error("Monitoring scheduler run failed", error);
      }
    },
    null,
    true,
    "UTC",
  );

  global.__csmScheduler = job;
  return job;
}
