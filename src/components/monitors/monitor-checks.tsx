"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { imageObjectUrl } from "@/lib/api/client";
import type { Monitor, MonitorCheck } from "@/lib/api/types";
import { formatMs } from "@/lib/format";
import { useMonitor, useMonitorChecks } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** The step a browser check failed on, counted from 1; null when it did not. */
function failingStep(check: MonitorCheck): number | null {
  const match = /^Step (\d+)/.exec(check.error ?? "");

  return match ? Number(match[1]) - 1 : null;
}

function CheckScreenshot({ monitorId, check }: { monitorId: string; check: MonitorCheck }) {
  const t = useTranslations("monitors.detail");
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    let alive = true;

    void imageObjectUrl(`/monitors/${monitorId}/checks/${check.id}/screenshot`)
      .then((created) => {
        if (!alive) {
          URL.revokeObjectURL(created);
          return;
        }

        url = created;
        setSrc(created);
      })
      .catch(() => {});

    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [monitorId, check.id]);

  if (!src) {
    return <Skeleton className="aspect-[16/9] w-full rounded-lg" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- an object URL of the API's PNG, not a site the image optimizer can reach.
    <img
      src={src}
      alt={t("screenshotAlt")}
      className="w-full rounded-lg border"
      // Only ever shown signed-in; nothing about the page is public.
      loading="lazy"
    />
  );
}

function BrowserStepList({ monitor, check }: { monitor: Monitor; check: MonitorCheck }) {
  const t = useTranslations("monitors");
  const failed = failingStep(check);
  const steps = monitor.browser_steps ?? [];

  if (steps.length === 0) return null;

  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-medium">{t("detail.stepsTitle")}</h3>
      <ol className="grid gap-1 rounded-lg border bg-muted/30 p-3 text-sm">
        {steps.map((step, index) => {
          const failedHere = failed === index;

          return (
            <li
              key={index}
              aria-current={failedHere ? "true" : undefined}
              className={cn(
                "grid gap-1 rounded px-2 py-1 sm:grid-cols-[6rem_minmax(0,1fr)]",
                failedHere && "bg-down/10 font-medium text-down",
                failed === null && "text-muted-foreground",
              )}
            >
              <span className="font-mono text-xs">{t("form.steps.step", { number: index + 1 })}</span>
              <span className="min-w-0 truncate">
                {step.name || t(`form.steps.types.${step.type}`)}
                {failedHere && check.error ? ` · ${check.error}` : ""}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function MonitorChecks({ monitorId }: { monitorId: string }) {
  const t = useTranslations("monitors");
  const format = useFormatter();
  const locale = useLocale();
  const [failedOnly, setFailedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [inspected, setInspected] = useState<MonitorCheck | null>(null);
  const checks = useMonitorChecks(monitorId, { status: failedOnly ? "down" : undefined, page, per_page: 20 });
  const monitor = useMonitor(monitorId);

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
                            className={cn(
                              "size-2 rounded-full",
                              check.status === "up" ? "bg-up" : check.status === "down" ? "bg-down" : "bg-muted",
                            )}
                            aria-hidden="true"
                          />
                          {t(`status.${check.status}`)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden font-mono text-xs sm:table-cell">
                        {check.status_code ?? "—"}
                        {check.region ? (
                          <span className="ml-2 text-muted-foreground uppercase">{check.region}</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatMs(check.response_time_ms, locale)}
                      </TableCell>
                      <TableCell
                        className="hidden max-w-xs truncate pr-4 text-muted-foreground md:table-cell"
                        title={check.error ?? undefined}
                      >
                        {check.response ||
                        check.has_screenshot ||
                        (check.steps && check.steps.length > 0) ||
                        monitor.data?.type === "browser" ? (
                          <button
                            type="button"
                            onClick={() => setInspected(check)}
                            className="max-w-full truncate text-left underline decoration-dotted underline-offset-4 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                          >
                            {check.error ?? t("detail.viewResponse")}
                          </button>
                        ) : (
                          (check.error ?? "—")
                        )}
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

      <Sheet open={inspected !== null} onOpenChange={(open) => !open && setInspected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {inspected ? (
            <>
              <SheetHeader>
                <SheetTitle>{t("detail.responseTitle")}</SheetTitle>
                <SheetDescription>
                  {format.dateTime(new Date(inspected.checked_at), { dateStyle: "medium", timeStyle: "medium" })}
                  {inspected.status_code ? ` · HTTP ${inspected.status_code}` : null}
                </SheetDescription>
              </SheetHeader>
              <div className="grid gap-5 px-4 pb-6">
                {inspected.error ? <p className="text-sm text-down">{inspected.error}</p> : null}

                {inspected.has_screenshot ? (
                  <section className="grid gap-2">
                    <h3 className="text-sm font-medium">{t("detail.screenshotTitle")}</h3>
                    <CheckScreenshot monitorId={monitorId} check={inspected} />
                  </section>
                ) : null}

                {monitor.data?.type === "browser" ? <BrowserStepList monitor={monitor.data} check={inspected} /> : null}

                {inspected.steps && inspected.steps.length > 0 ? (
                  <section className="grid gap-2">
                    <h3 className="text-sm font-medium">{t("detail.steps")}</h3>
                    <ol className="divide-y rounded-lg border">
                      {inspected.steps.map((step, index) => (
                        <li key={index} className="grid gap-1 px-3 py-2 sm:grid-cols-[1fr_auto] sm:items-center">
                          <span className="min-w-0 truncate text-sm">{step.name}</span>
                          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span>{step.ok ? t("detail.stepPassed") : t("detail.stepFailed")}</span>
                            <span className="font-mono">{step.status_code ?? t("detail.none")}</span>
                            <span className="tabular-nums">{formatMs(step.response_time_ms, locale)}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}
                {inspected.response ? (
                  <>
                    <section className="grid gap-2">
                      <h3 className="text-sm font-medium">{t("detail.responseHeaders")}</h3>
                      <dl className="grid gap-1 rounded-lg border bg-muted/30 p-3 font-mono text-xs">
                        {Object.entries(inspected.response.headers ?? {}).map(([name, value]) => (
                          <div key={name} className="grid grid-cols-[minmax(0,10rem)_1fr] gap-2">
                            <dt className="truncate text-muted-foreground">{name}</dt>
                            <dd className="break-all">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                    <section className="grid gap-2">
                      <h3 className="text-sm font-medium">{t("detail.responseBody")}</h3>
                      <pre className="max-h-96 overflow-auto rounded-lg border bg-muted/30 p-3 font-mono text-xs break-all whitespace-pre-wrap">
                        {inspected.response.body || t("detail.emptyBody")}
                      </pre>
                      <p className="text-xs text-muted-foreground">{t("detail.responseBodyHelp")}</p>
                    </section>
                  </>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
