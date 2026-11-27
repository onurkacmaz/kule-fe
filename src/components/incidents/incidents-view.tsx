"use client";

import { SirenIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/empty-state";
import { IncidentsTable } from "@/components/incidents/incidents-table";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIncidents } from "@/lib/queries";

export function IncidentsView() {
  const t = useTranslations("incidents");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status =
    params.get("status") === "open" || params.get("status") === "resolved"
      ? (params.get("status") as "open" | "resolved")
      : undefined;
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  // Incidents of deleted monitors stay out of the list unless asked for.
  const showDeleted = params.get("deleted") === "1";
  const incidents = useIncidents({ status, page, per_page: 25, include_deleted: showDeleted || undefined });

  function update(changes: { status?: string | null; deleted?: boolean; page?: number }) {
    const next = new URLSearchParams(params.toString());
    if ("status" in changes) {
      if (changes.status) next.set("status", changes.status);
      else next.delete("status");
      next.delete("page");
    }
    if ("deleted" in changes) {
      if (changes.deleted) next.set("deleted", "1");
      else next.delete("deleted");
      next.delete("page");
    }
    if (changes.page) next.set("page", String(changes.page));
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const noIncidentsAtAll = incidents.data && incidents.data.meta.total === 0 && !status && !showDeleted;

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {noIncidentsAtAll ? (
            <span />
          ) : (
            <Tabs value={status ?? "all"} onValueChange={(value) => update({ status: value === "all" ? null : value })}>
              <TabsList>
                <TabsTrigger value="all">{t("filters.all")}</TabsTrigger>
                <TabsTrigger value="open">{t("filters.open")}</TabsTrigger>
                <TabsTrigger value="resolved">{t("filters.resolved")}</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Switch
              checked={showDeleted}
              onCheckedChange={(checked) => update({ deleted: checked })}
              aria-label={t("filters.showDeleted")}
            />
            {t("filters.showDeleted")}
          </label>
        </div>
        {noIncidentsAtAll ? (
          <EmptyState icon={SirenIcon} title={t("emptyTitle")} description={t("emptyDescription")} />
        ) : (
          <>
            {incidents.isError ? (
              <QueryError error={incidents.error} onRetry={() => incidents.refetch()} />
            ) : (
              <IncidentsTable
                incidents={incidents.data?.data}
                loading={incidents.isPending}
                emptyMessage={t("noResults")}
              />
            )}
            {incidents.data ? (
              <Pagination meta={incidents.data.meta} onPageChange={(next) => update({ page: next })} />
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
