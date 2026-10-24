"use client";

import { ActivityIcon, PlusIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useCan } from "@/components/app/session-provider";
import { EmptyState } from "@/components/empty-state";
import { MonitorRowUptime } from "@/components/monitors/monitor-row-uptime";
import { MonitorStatusBadge, monitorState, StatusDot } from "@/components/monitors/status";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { RelativeTime } from "@/components/relative-time";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useInterval } from "@/hooks/use-duration";
import type { Monitor } from "@/lib/api/types";
import { type MonitorFilters, useMonitors } from "@/lib/queries";

const STATES = ["up", "degraded", "down", "pending", "paused"] as const;
type StateFilter = (typeof STATES)[number] | "all";

function filtersFrom(state: StateFilter, type: string, search: string, page: number): MonitorFilters {
  return {
    search: search.trim() || undefined,
    type: type === "http" || type === "heartbeat" ? type : undefined,
    status: state === "up" || state === "degraded" || state === "down" || state === "pending" ? state : undefined,
    paused: state === "paused" ? true : state === "all" ? undefined : false,
    page,
    per_page: 25,
    include: "uptime",
  };
}

export function MonitorSubtitle({ monitor }: { monitor: Monitor }) {
  const t = useTranslations("monitors");
  const interval = useInterval();

  if (monitor.type === "heartbeat") {
    return (
      <span className="truncate">
        {t("type.heartbeat")} · {interval(monitor.interval_seconds)}
      </span>
    );
  }

  if (monitor.type === "tcp" && monitor.tcp) {
    return <span className="truncate font-mono text-xs">{`${monitor.tcp.host}:${monitor.tcp.port}`}</span>;
  }

  if (monitor.type === "dns" && monitor.dns) {
    return <span className="truncate font-mono text-xs">{`${monitor.dns.record_type} ${monitor.dns.host}`}</span>;
  }

  return <span className="truncate font-mono text-xs">{monitor.url}</span>;
}

export function MonitorsView() {
  const t = useTranslations("monitors");
  const tc = useTranslations("common");
  const can = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [search, setSearch] = useState(params.get("search") ?? "");
  const state = (STATES as readonly string[]).includes(params.get("state") ?? "")
    ? (params.get("state") as StateFilter)
    : "all";
  const type = params.get("type") ?? "all";
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const debouncedSearch = useDebouncedValue(search);

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());

    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "" || value === "all") next.delete(key);
      else next.set(key, value);
    }
    if (!("page" in changes)) next.delete("page");

    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  useEffect(() => {
    if ((params.get("search") ?? "") !== debouncedSearch.trim()) {
      update({ search: debouncedSearch.trim() || null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to the debounced input
  }, [debouncedSearch]);

  const monitors = useMonitors(filtersFrom(state, type, params.get("search") ?? "", page));
  const filtered = state !== "all" || type !== "all" || (params.get("search") ?? "") !== "";
  const canManage = can("monitors.manage");

  const newButton = canManage ? (
    <Button asChild>
      <Link href="/monitors/new">
        <PlusIcon />
        {t("new")}
      </Link>
    </Button>
  ) : null;

  const isEmptyOrganization = monitors.data && monitors.data.meta.total === 0 && !filtered;

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} actions={isEmptyOrganization ? null : newButton} />

      {isEmptyOrganization ? (
        <EmptyState
          icon={ActivityIcon}
          title={t("list.emptyTitle")}
          description={t("list.emptyDescription")}
          action={newButton}
        />
      ) : (
        <div className="grid gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative sm:max-w-xs sm:flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("list.searchPlaceholder")}
                aria-label={tc("actions.search")}
                className="pl-9"
              />
            </div>
            <div className="flex gap-2">
              <Select value={state} onValueChange={(value) => update({ state: value })}>
                <SelectTrigger className="w-full sm:w-40" aria-label={t("list.columns.status")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("list.allStatuses")}</SelectItem>
                  {STATES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {t(`status.${option}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={type} onValueChange={(value) => update({ type: value })}>
                <SelectTrigger className="w-full sm:w-36" aria-label={t("form.typeLabel")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("list.allTypes")}</SelectItem>
                  <SelectItem value="http">{t("type.http")}</SelectItem>
                  <SelectItem value="heartbeat">{t("type.heartbeat")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {filtered ? (
              <Button
                variant="ghost"
                size="sm"
                className="self-start sm:self-auto"
                onClick={() => {
                  setSearch("");
                  router.replace(pathname, { scroll: false });
                }}
              >
                {tc("actions.clearFilters")}
              </Button>
            ) : null}
          </div>

          {monitors.isError ? (
            <QueryError error={monitors.error} onRetry={() => monitors.refetch()} />
          ) : (
            <Card className="gap-0 overflow-hidden py-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">{t("list.columns.monitor")}</TableHead>
                    <TableHead className="w-32">{t("list.columns.status")}</TableHead>
                    <TableHead className="hidden w-[38%] md:table-cell">{t("list.columns.uptime")}</TableHead>
                    <TableHead className="hidden w-36 pr-4 text-right sm:table-cell">
                      {t("list.columns.lastCheck")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monitors.isPending
                    ? Array.from({ length: 5 }, (_, index) => (
                        <TableRow key={index} className="hover:bg-transparent">
                          <TableCell className="py-3 pl-4">
                            <Skeleton className="h-4 w-40" />
                            <Skeleton className="mt-2 h-3 w-56" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-5 w-20 rounded-full" />
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <Skeleton className="h-5 w-full" />
                          </TableCell>
                          <TableCell className="hidden pr-4 sm:table-cell">
                            <Skeleton className="ml-auto h-4 w-20" />
                          </TableCell>
                        </TableRow>
                      ))
                    : monitors.data.data.map((monitor) => {
                        const monitorStatus = monitorState(monitor);
                        const lastActivity =
                          monitor.type === "heartbeat" ? monitor.heartbeat?.last_received_at : monitor.last_checked_at;

                        return (
                          <TableRow
                            key={monitor.id}
                            className="cursor-pointer"
                            onClick={(event) => {
                              if ((event.target as HTMLElement).closest("a, button")) return;
                              router.push(`/monitors/${monitor.id}`);
                            }}
                          >
                            <TableCell className="max-w-0 py-3 pl-4">
                              <div className="flex min-w-0 items-center gap-3">
                                <StatusDot state={monitorStatus} />
                                <div className="grid min-w-0 gap-0.5">
                                  <Link
                                    href={`/monitors/${monitor.id}`}
                                    className="truncate font-medium outline-none hover:underline focus-visible:underline"
                                  >
                                    {monitor.name}
                                  </Link>
                                  <span className="flex min-w-0 text-muted-foreground">
                                    <MonitorSubtitle monitor={monitor} />
                                  </span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <MonitorStatusBadge state={monitorStatus} />
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <MonitorRowUptime uptime={monitor.uptime} />
                            </TableCell>
                            <TableCell className="hidden pr-4 text-right text-muted-foreground sm:table-cell">
                              {lastActivity ? (
                                <RelativeTime value={lastActivity} />
                              ) : (
                                <span>
                                  {monitor.type === "heartbeat" ? t("list.noPingYet") : t("list.notCheckedYet")}
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  {monitors.data && monitors.data.data.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                        {t("list.noResults")}
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </Card>
          )}

          {monitors.data ? (
            <Pagination meta={monitors.data.meta} onPageChange={(next) => update({ page: String(next) })} />
          ) : null}
        </div>
      )}
    </>
  );
}
