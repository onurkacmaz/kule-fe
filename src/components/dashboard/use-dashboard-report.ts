"use client";

import { useReportFormat } from "@/components/reports/use-report-format";
import { useOrganizationSettings, useReportOverview } from "@/lib/queries";
import { DEFAULT_RANGE, rangeOf, todayIn } from "@/lib/reports";

/**
 * The last 30 days of the organization, asked for exactly as the plain
 * /reports page asks: both share one cached response.
 */
export function useDashboardReport() {
  const settings = useOrganizationSettings();
  const timeZone = settings.data?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { from, to } = rangeOf(DEFAULT_RANGE, todayIn(timeZone));
  const report = useReportOverview(
    { from, to, tag: undefined, compare: true },
    // The organization's days, not the browser's: wait for its time zone.
    { enabled: !settings.isPending },
  );
  const fmt = useReportFormat(report.data?.range.timezone ?? timeZone);

  return { report, fmt };
}
