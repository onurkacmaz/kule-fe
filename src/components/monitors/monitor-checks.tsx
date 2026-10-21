"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatMs } from "@/lib/format";
import { useMonitorChecks } from "@/lib/queries";
import { cn } from "@/lib/utils";

export function MonitorChecks({ monitorId }: { monitorId: string }) {
  const t = useTranslations("monitors");
  const format = useFormatter();
  const locale = useLocale();
  const [failedOnly, setFailedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const checks = useMonitorChecks(monitorId, { status: failedOnly ? "down" : undefined, page, per_page: 20 });

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-end gap-2">
        <Switch
          id="failed-only"
          checked={failedOnly}
          onCheckedChange={(checked) => {
            setFailedOnly(checked);
            setPage(1);
          }}
        />
        <Label htmlFor="failed-only" className="font-normal">
          {t("detail.failedOnly")}
        </Label>
      </div>

      {checks.isError ? (
        <QueryError error={checks.error} onRetry={() => checks.refetch()} />
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">{t("detail.checkColumns.time")}</TableHead>
                <TableHead>{t("detail.checkColumns.result")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("detail.checkColumns.statusCode")}</TableHead>
                <TableHead className="text-right">{t("detail.checkColumns.responseTime")}</TableHead>
                <TableHead className="hidden pr-4 md:table-cell">{t("detail.checkColumns.error")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {checks.isPending
                ? Array.from({ length: 8 }, (_, index) => (
                    <TableRow key={index} className="hover:bg-transparent">
                      <TableCell colSpan={5} className="px-4">
                        <Skeleton className="h-5" />
                      </TableCell>
                    </TableRow>
                  ))
                : checks.data.data.map((check) => (
                    <TableRow key={check.id}>
                      <TableCell className="pl-4 tabular-nums">
                        {format.dateTime(new Date(check.checked_at), { dateStyle: "medium", timeStyle: "medium" })}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={cn("size-2 rounded-full", check.status === "up" ? "bg-up" : "bg-down")}
                            aria-hidden="true"
                          />
                          {t(`status.${check.status}`)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden font-mono text-xs sm:table-cell">
                        {check.status_code ?? "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatMs(check.response_time_ms, locale)}
                      </TableCell>
                      <TableCell
                        className="hidden max-w-xs truncate pr-4 text-muted-foreground md:table-cell"
                        title={check.error ?? undefined}
                      >
                        {check.error ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))}
              {checks.data && checks.data.data.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    {t("detail.noChecks")}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      )}
      {checks.data ? <Pagination meta={checks.data.meta} onPageChange={setPage} /> : null}
    </div>
  );
}
