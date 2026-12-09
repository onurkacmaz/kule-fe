"use client";

import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/empty-state";
import { QueryError } from "@/components/query-error";
import { ReportBody, ReportSkeleton } from "@/components/reports/report-body";
import { ReportExportMenu, ReportFreshness, useReportSearch } from "@/components/reports/report-controls";
import { ReportFilters } from "@/components/reports/report-filters";
import { useReportFormat } from "@/components/reports/use-report-format";
import { useReportOverview } from "@/lib/queries";

/**
 * The reports page narrowed to one monitor: the same figures and charts,
 * without the ranking of monitors, its filters kept in the address next to
 * the tab.
 */
export function MonitorReports({ monitorId }: { monitorId: string }) {
  const t = useTranslations("reports");
  const { search, setSearch, today, timeZone, ready } = useReportSearch();
  const report = useReportOverview(
    { from: search.from, to: search.to, monitor: monitorId, compare: search.compare },
    { enabled: ready },
  );
  const fmt = useReportFormat(report.data?.range.timezone ?? timeZone);
  const data = report.data;

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <ReportFilters
          // A tag means nothing for one monitor.
          search={{ ...search, tag: null }}
          today={today}
          tags={[]}
          onChange={setSearch}
          actions={<ReportExportMenu search={{ ...search, tag: null }} monitor={monitorId} data={data} />}
        />
        <ReportFreshness data={data} timeZone={timeZone} today={today} fmt={fmt} />
      </div>

      {report.isError ? (
        <QueryError error={report.error} onRetry={() => report.refetch()} />
      ) : !data ? (
        <ReportSkeleton />
      ) : data.monitors.length === 0 ? (
        <EmptyState title={t("monitorEmpty")} />
      ) : (
        <ReportBody data={data} fmt={fmt} scope="monitor" stale={report.isPlaceholderData} busy={report.isFetching} />
      )}
    </div>
  );
}
