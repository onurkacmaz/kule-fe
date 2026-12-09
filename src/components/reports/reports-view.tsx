"use client";

import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { useReportOverview } from "@/lib/queries";

import { ReportBody, ReportSkeleton } from "./report-body";
import { ReportExportMenu, ReportFreshness, useReportSearch } from "./report-controls";
import { ReportEmails } from "./report-emails";
import { ReportFilters } from "./report-filters";
import { useReportFormat } from "./use-report-format";

export function ReportsView() {
  const t = useTranslations("reports");
  const { search, setSearch, today, timeZone, ready } = useReportSearch();
  const report = useReportOverview(
    { from: search.from, to: search.to, tag: search.tag ?? undefined, compare: search.compare },
    { enabled: ready },
  );
  const fmt = useReportFormat(report.data?.range.timezone ?? timeZone);
  const data = report.data;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={
          <>
            <span className="print:hidden">{t("description")}</span>
            <span className="hidden print:inline">
              {fmt.longDay(search.from)} – {fmt.longDay(search.to)}
            </span>
          </>
        }
        actions={<ReportExportMenu search={search} data={data} />}
      />

      <div className="grid gap-6">
        <div className="grid gap-2">
          <ReportFilters search={search} today={today} tags={data?.filters.tags ?? []} onChange={setSearch} />
          <ReportFreshness data={data} timeZone={timeZone} today={today} fmt={fmt} />
        </div>

        {report.isError ? (
          <QueryError error={report.error} onRetry={() => report.refetch()} />
        ) : !data ? (
          <ReportSkeleton />
        ) : data.monitors.length === 0 ? (
          <EmptyState title={search.tag ? t("emptyTag") : t("empty")} />
        ) : (
          <ReportBody data={data} fmt={fmt} stale={report.isPlaceholderData} busy={report.isFetching} />
        )}

        <ReportEmails />
      </div>
    </>
  );
}
