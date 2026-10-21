"use client";

import { useLocale } from "next-intl";

import { UptimeBars, UptimeBarsSkeleton } from "@/components/monitors/uptime-bars";
import { formatUptime } from "@/lib/format";
import { useMonitorUptime } from "@/lib/queries";

/** The last 30 days of a monitor, as bars with the overall percentage. */
export function MonitorRowUptime({ monitorId, days = 30 }: { monitorId: string; days?: number }) {
  const locale = useLocale();
  const uptime = useMonitorUptime(monitorId, days);

  if (uptime.isPending) {
    return (
      <div className="flex items-center gap-3">
        <UptimeBarsSkeleton className="h-5" />
        <span className="w-14 shrink-0" />
      </div>
    );
  }

  if (!uptime.data) {
    return null;
  }

  return (
    <div className="flex items-center gap-3">
      <UptimeBars
        days={uptime.data.days}
        count={days}
        className="h-5 flex-1"
        timeZone={uptime.data.timezone}
      />
      <span className="w-14 shrink-0 text-right text-xs font-medium tabular-nums">
        {formatUptime(uptime.data.uptime_percentage, locale)}
      </span>
    </div>
  );
}
