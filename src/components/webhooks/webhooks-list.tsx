"use client";

import { PlusIcon, WebhookIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/empty-state";
import { QueryError } from "@/components/query-error";
import { RelativeTime } from "@/components/relative-time";
import { SettingsCard } from "@/components/settings/settings-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEventLabels } from "@/components/webhooks/event-labels";
import { useWebhooks } from "@/lib/queries";
import { cn } from "@/lib/utils";

export function WebhooksList() {
  const t = useTranslations("webhooks");
  const webhooks = useWebhooks();
  const labels = useEventLabels();

  const action = (
    <Button size="sm" asChild>
      <Link href="/settings/webhooks/new">
        <PlusIcon />
        {t("create")}
      </Link>
    </Button>
  );

  return (
    <SettingsCard
      title={t("title")}
      description={t("description")}
      action={webhooks.data?.data.length ? action : undefined}
      className="pb-2"
      contentClassName="px-0"
    >
      {webhooks.isError ? (
        <div className="px-6">
          <QueryError error={webhooks.error} onRetry={() => webhooks.refetch()} />
        </div>
      ) : webhooks.isPending ? (
        <div className="grid gap-3 px-6 pb-4">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : webhooks.data.data.length === 0 ? (
        <div className="px-6 pb-4">
          <EmptyState
            icon={WebhookIcon}
            title={t("empty.title")}
            description={t("empty.description")}
            action={action}
          />
        </div>
      ) : (
        <ul className="divide-y border-t">
          {webhooks.data.data.map((webhook) => (
            <li key={webhook.id}>
              <Link
                href={`/settings/webhooks/${webhook.id}`}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4 outline-none hover:bg-muted/40 focus-visible:bg-muted/40"
              >
                <div className="grid min-w-0 flex-1 basis-64 gap-1">
                  <span className="flex items-center gap-2">
                    <span
                      className={cn("size-2 shrink-0 rounded-full", webhook.is_active ? "bg-up" : "bg-pending")}
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-medium">{webhook.name}</span>
                    {!webhook.is_active ? <Badge variant="secondary">{t("paused")}</Badge> : null}
                  </span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{webhook.url}</span>
                </div>
                <div className="flex max-w-sm flex-wrap gap-1.5">
                  {webhook.events.slice(0, 3).map((event) => (
                    <Badge key={event} variant="outline" className="font-normal">
                      {labels.pattern(event)}
                    </Badge>
                  ))}
                  {webhook.events.length > 3 ? (
                    <Badge variant="outline" className="font-normal">
                      {t("moreEvents", { count: webhook.events.length - 3 })}
                    </Badge>
                  ) : null}
                </div>
                <span className="text-sm text-muted-foreground sm:w-36 sm:text-right">
                  {webhook.last_triggered_at ? <RelativeTime value={webhook.last_triggered_at} /> : t("neverTriggered")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
