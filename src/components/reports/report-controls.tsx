"use client";

import { useMutation } from "@tanstack/react-query";
import { ChevronDownIcon, DownloadIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { download } from "@/lib/api/client";
import type { ReportOverview } from "@/lib/api/types";
import { useOrganizationSettings } from "@/lib/queries";
import { readSearch, type ReportSearch, todayIn, writeSearch } from "@/lib/reports";
import { toastError } from "@/lib/toast-error";

import { retentionCut } from "./report-body";
import type { ReportFormat } from "./use-report-format";

/**
 * The report filters as they stand in the address. Writing them keeps every
 * other key of the address (a tab, say), so a page can host a report.
 */
export function useReportSearch() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const organizationSettings = useOrganizationSettings();

  // Days are the organization's calendar days; the browser's zone stands in until its settings load.
  const timeZone = organizationSettings.data?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const today = todayIn(timeZone);

  const setSearch = (next: ReportSearch) => {
    const query = writeSearch(next, new URLSearchParams(params.toString()));
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return {
    search: readSearch(params, today),
    setSearch,
    today,
    timeZone,
    /** False until the organization's time zone is known, so the first request asks for the right days. */
    ready: !organizationSettings.isPending,
  };
}

/** CSV, PDF (when the server can print) and print, for the report the filters describe. */
export function ReportExportMenu({
  search,
  monitor,
  data,
}: {
  search: ReportSearch;
  monitor?: string;
  data: ReportOverview | undefined;
}) {
  const t = useTranslations("reports.export");
  const tc = useTranslations("common");

  const exportFile = useMutation({
    mutationFn: (format: "csv" | "pdf") =>
      download("/reports/overview", {
        query: { from: search.from, to: search.to, tag: search.tag ?? undefined, monitor, compare: 0, format },
      }),
    onError: (error) => toastError(error, tc),
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="print:hidden" disabled={exportFile.isPending || !data}>
          <DownloadIcon />
          {t("label")}
          <ChevronDownIcon className="opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => exportFile.mutate("csv")}>
          {monitor ? t("csvMonitor") : t("csv")}
        </DropdownMenuItem>
        {data?.pdf_available ? (
          <DropdownMenuItem onSelect={() => exportFile.mutate("pdf")}>{t("pdf")}</DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => window.print()}>{t("print")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** When the figures were last refreshed, in which zone, and where the plan's retention cuts the range. */
export function ReportFreshness({
  data,
  timeZone,
  today,
  fmt,
}: {
  data: ReportOverview | undefined;
  timeZone: string;
  today: string;
  fmt: ReportFormat;
}) {
  const t = useTranslations("reports");
  const cut = data ? retentionCut(data, today) : null;

  return (
    <p className="text-xs text-muted-foreground print:hidden">
      {t("freshness", { timezone: data?.range.timezone ?? timeZone })}
      {data && cut ? <> {t("retention", { days: data.range.retention_days ?? 0, date: fmt.longDay(cut) })}</> : null}
    </p>
  );
}
