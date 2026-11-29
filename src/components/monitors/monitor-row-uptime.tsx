"use client";

import { useLocale } from "next-intl";

import { UptimeBars } from "@/components/monitors/uptime-bars";
import { formatUptime } from "@/lib/format";
import type { MonitorUptimeSummary } from "@/lib/api/types";

/** The last 30 days of a monitor, as bars with the overall percentage. */
export function MonitorRowUptime({ uptime, days = 30 }: { uptime: MonitorUptimeSummary | undefined; days?: number }) {
  const locale = useLocale();

  if (!uptime) {
    return null;
  }

  return (
    <div className="flex items-center gap-3">
      <UptimeBars days={uptime.days} count={days} className="h-5 flex-1" timeZone={uptime.timezone} quiet />
      <span className="w-14 shrink-0 text-right text-xs font-medium tabular-nums">
        {formatUptime(uptime.uptime_percentage, locale)}
      </span>
    </div>
  );
}
