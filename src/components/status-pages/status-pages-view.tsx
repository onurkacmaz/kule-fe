"use client";

import { ExternalLinkIcon, PanelsTopLeftIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { useCan } from "@/components/app/session-provider";
import { CopyButton } from "@/components/copy-button";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { publicHref } from "@/lib/custom-domain";
import { useMonitoringUsage, useStatusPages } from "@/lib/queries";
import { cn } from "@/lib/utils";

export function StatusPagesView() {
  const t = useTranslations("statusPages");
  const can = useCan();
  const pages = useStatusPages();
  const usage = useMonitoringUsage();
  const canManage = can("status-pages.manage");
  const quota = usage.data?.status_pages;

  const newButton = canManage ? (
    <Button asChild>
      <Link href="/status-pages/new">
        <PlusIcon />
        {t("new")}
      </Link>
    </Button>
  ) : null;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={pages.data && pages.data.length > 0 ? newButton : null}
        meta={
          quota && quota.limit >= 0 && pages.data && pages.data.length > 0 ? (
            <span className="text-xs text-muted-foreground tabular-nums">
              {t("quota", { current: quota.current, limit: quota.limit })}
            </span>
          ) : null
        }
      />

      {pages.isError ? (
        <QueryError error={pages.error} onRetry={() => pages.refetch()} />
      ) : pages.isPending ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }, (_, index) => (
            <Skeleton key={index} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : pages.data.length === 0 ? (
        <EmptyState
          icon={PanelsTopLeftIcon}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={newButton}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pages.data.map((page) => (
            <Card key={page.id} className="gap-4 px-5 py-5">
              <div className="flex items-start justify-between gap-3">
                <div className="grid min-w-0 gap-1">
                  <div className="flex items-center gap-2">
                    {page.branding.accent_color ? (
                      <span
                        className="size-3 shrink-0 rounded-full ring-1 ring-black/10 ring-inset"
                        style={{ backgroundColor: page.branding.accent_color }}
                        aria-hidden="true"
                      />
                    ) : null}
                    <Link href={`/status-pages/${page.id}`} className="truncate font-medium hover:underline">
                      {page.title}
                    </Link>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {t("monitorCount", { count: page.monitors.length })}
                  </span>
                </div>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
                    page.is_public ? "bg-up/10 text-up ring-up/20" : "bg-muted text-muted-foreground ring-border",
                  )}
                >
                  <span
                    className={cn("size-1.5 rounded-full", page.is_public ? "bg-up" : "bg-pending")}
                    aria-hidden="true"
                  />
                  {page.is_public ? t("public") : t("private")}
                </span>
              </div>
              <div className="flex min-w-0 items-center gap-1 rounded-md border bg-muted/40 py-1 pr-1 pl-3">
                <code className="min-w-0 flex-1 truncate font-mono text-xs">{page.public_url}</code>
                <CopyButton value={page.public_url} />
                {page.is_public ? (
                  <Button asChild variant="ghost" size="icon-sm" aria-label={t("open")}>
                    <a href={publicHref(page)} target="_blank" rel="noreferrer">
                      <ExternalLinkIcon />
                    </a>
                  </Button>
                ) : null}
              </div>
              {page.monitors.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5">
                  {page.monitors.slice(0, 6).map((monitor) => (
                    <li key={monitor.id} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {monitor.name}
                    </li>
                  ))}
                  {page.monitors.length > 6 ? (
                    <li className="px-1 py-0.5 text-xs text-muted-foreground">+{page.monitors.length - 6}</li>
                  ) : null}
                </ul>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
