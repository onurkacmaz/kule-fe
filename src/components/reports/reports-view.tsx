"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DownloadIcon, PrinterIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDuration } from "@/hooks/use-duration";
import { api, download } from "@/lib/api/client";
import type { Envelope, SlaReport } from "@/lib/api/types";
import { formatMs, formatUptime } from "@/lib/format";
import { toastError } from "@/lib/toast-error";

/** The last twelve months as YYYY-MM, newest first. */
function recentMonths(): string[] {
  const now = new Date();

  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });
}

export function ReportsView() {
  const t = useTranslations("reports");
  const tc = useTranslations("common");
  const format = useFormatter();
  const locale = useLocale();
  const duration = useDuration();
  const { organization, isAdmin } = useSession();
  const queryClient = useQueryClient();
  const [months] = useState(recentMonths);
  const [month, setMonth] = useState(months[0]);

  const report = useQuery({
    queryKey: ["org", organization.id, "reports", "sla", month],
    queryFn: ({ signal }) =>
      api<Envelope<SlaReport>>("/reports/sla", { signal, query: { month } }).then((result) => result.data),
  });

  const settings = useQuery({
    queryKey: ["org", organization.id, "monitoring-settings"],
    queryFn: ({ signal }) =>
      api<Envelope<{ weekly_report: boolean }>>("/monitoring/settings", { signal }).then((result) => result.data),
  });

  const toggleWeekly = useMutation({
    mutationFn: (weekly_report: boolean) =>
      api<Envelope<{ weekly_report: boolean }>>("/monitoring/settings", { method: "PUT", body: { weekly_report } }),
    onSuccess: (result) => {
      queryClient.setQueryData(["org", organization.id, "monitoring-settings"], result.data);
      toast.success(result.data.weekly_report ? t("weekly.on") : t("weekly.off"));
    },
    onError: (error) => toastError(error, tc),
  });

  const exportCsv = useMutation({
    mutationFn: () => download("/reports/sla", { query: { month, format: "csv" } }),
    onError: (error) => toastError(error, tc),
  });

  const monthLabel = (value: string) =>
    format.dateTime(new Date(`${value}-01T12:00:00`), { year: "numeric", month: "long" });

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="w-44" aria-label={t("month")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((value) => (
                  <SelectItem key={value} value={value}>
                    {monthLabel(value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" disabled={exportCsv.isPending} onClick={() => exportCsv.mutate()}>
              <DownloadIcon />
              CSV
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <PrinterIcon />
              {t("print")}
            </Button>
          </div>
        }
      />

      <div className="grid gap-6">
        {report.isError ? (
          <QueryError error={report.error} onRetry={() => report.refetch()} />
        ) : report.isPending ? (
          <Skeleton className="h-64 rounded-lg" />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border bg-clip-padding lg:grid-cols-4">
              <Total label={t("totals.uptime")} value={formatUptime(report.data.totals.uptime_percentage, locale)} />
              <Total label={t("totals.monitors")} value={String(report.data.totals.monitors)} />
              <Total label={t("totals.incidents")} value={String(report.data.totals.incidents)} />
              <Total label={t("totals.downtime")} value={duration(report.data.totals.downtime_seconds)} />
            </div>
            <Card className="gap-0 overflow-hidden py-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {/* The name cell truncates (max-w-0), so the column claims its width here. */}
                    <TableHead className="w-1/3 pl-4">{t("columns.monitor")}</TableHead>
                    <TableHead className="text-right">{t("columns.uptime")}</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">{t("columns.incidents")}</TableHead>
                    <TableHead className="hidden text-right md:table-cell">{t("columns.downtime")}</TableHead>
                    <TableHead className="hidden text-right md:table-cell">{t("columns.mttr")}</TableHead>
                    <TableHead className="hidden text-right lg:table-cell">{t("columns.response")}</TableHead>
                    <TableHead className="pr-4 text-right">{t("columns.slo")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.data.monitors.map((row) => (
                    <TableRow key={row.monitor_id}>
                      <TableCell className="max-w-0 pl-4">
                        <span className="block truncate font-medium">{row.name}</span>
                        <span className="block truncate font-mono text-xs text-muted-foreground">{row.target}</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatUptime(row.uptime_percentage, locale)}
                      </TableCell>
                      <TableCell className="hidden text-right tabular-nums sm:table-cell">{row.incidents}</TableCell>
                      <TableCell className="hidden text-right md:table-cell">
                        {duration(row.downtime_seconds)}
                      </TableCell>
                      <TableCell className="hidden text-right md:table-cell">
                        {row.mttr_seconds === null ? "—" : duration(row.mttr_seconds)}
                      </TableCell>
                      <TableCell className="hidden text-right lg:table-cell">
                        {formatMs(row.avg_response_time_ms, locale)}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        {row.slo_target === null ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <span className={row.slo_met ? "text-up" : "font-medium text-down"}>
                            {row.slo_met
                              ? t("met", { target: row.slo_target })
                              : t("missed", { target: row.slo_target })}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {report.data.monitors.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                        {t("empty")}
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </Card>
          </>
        )}

        <label className="flex items-start justify-between gap-6 rounded-lg border p-4 print:hidden">
          <span className="grid gap-1">
            <span className="text-sm font-medium">{t("weekly.label")}</span>
            <span className="text-sm text-muted-foreground">{t("weekly.help")}</span>
          </span>
          <Switch
            checked={settings.data?.weekly_report ?? false}
            disabled={!isAdmin || settings.isPending || toggleWeekly.isPending}
            onCheckedChange={(checked) => toggleWeekly.mutate(checked)}
          />
        </label>
      </div>
    </>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid content-start gap-1.5 bg-background px-5 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-3xl font-semibold tracking-[-0.03em] tabular-nums">{value}</p>
    </div>
  );
}
