"use client";

import { CheckCheckIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";

import { IncidentDuration, IncidentStatusBadge } from "@/components/incidents/incident-bits";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Incident } from "@/lib/api/types";

export function IncidentsTable({
  incidents,
  loading,
  showMonitor = true,
  emptyMessage,
}: {
  incidents: Incident[] | undefined;
  loading: boolean;
  showMonitor?: boolean;
  emptyMessage: string;
}) {
  const t = useTranslations("incidents");
  const format = useFormatter();
  const router = useRouter();
  const columns = showMonitor ? 5 : 4;

  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {showMonitor ? <TableHead className="pl-4 md:w-[35%]">{t("columns.incident")}</TableHead> : null}
            <TableHead className={showMonitor ? undefined : "pl-4"}>{t("columns.status")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("columns.cause")}</TableHead>
            <TableHead className={showMonitor ? "hidden sm:table-cell" : undefined}>{t("columns.started")}</TableHead>
            <TableHead className="pr-4 text-right">{t("columns.duration")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading
            ? Array.from({ length: 5 }, (_, index) => (
                <TableRow key={index} className="hover:bg-transparent">
                  <TableCell colSpan={columns} className="px-4">
                    <Skeleton className="h-5" />
                  </TableCell>
                </TableRow>
              ))
            : incidents?.map((incident) => (
                <TableRow
                  key={incident.id}
                  className="cursor-pointer"
                  onClick={(event) => {
                    if ((event.target as HTMLElement).closest("a, button")) return;
                    router.push(`/incidents/${incident.id}`);
                  }}
                >
                  {showMonitor ? (
                    <TableCell className="max-w-0 pl-4">
                      <Link href={`/incidents/${incident.id}`} className="block truncate font-medium hover:underline">
                        {incident.title ?? incident.monitor?.name ?? "—"}
                      </Link>
                      {incident.title && incident.monitor ? (
                        <span className="block truncate text-xs text-muted-foreground">{incident.monitor.name}</span>
                      ) : null}
                      {/* Phones have no start column; the start time goes under the name. */}
                      <span className="block text-xs text-muted-foreground tabular-nums sm:hidden">
                        {format.dateTime(new Date(incident.started_at), { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                    </TableCell>
                  ) : null}
                  <TableCell className={showMonitor ? undefined : "pl-4"}>
                    <span className="inline-flex items-center gap-2">
                      <IncidentStatusBadge status={incident.status} />
                      {incident.acknowledged_at ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <CheckCheckIcon className="size-4 text-muted-foreground" aria-label={t("acknowledged")} />
                          </TooltipTrigger>
                          <TooltipContent>{t("acknowledged")}</TooltipContent>
                        </Tooltip>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell className="hidden max-w-64 truncate text-muted-foreground md:table-cell">
                    {incident.cause ?? "—"}
                  </TableCell>
                  <TableCell className={showMonitor ? "hidden tabular-nums sm:table-cell" : "tabular-nums"}>
                    {format.dateTime(new Date(incident.started_at), { dateStyle: "medium", timeStyle: "short" })}
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <IncidentDuration incident={incident} />
                  </TableCell>
                </TableRow>
              ))}
          {!loading && incidents?.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns} className="py-10 text-center text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </div>
  );
}
