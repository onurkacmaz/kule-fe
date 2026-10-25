"use client";

import { BellIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { useCan } from "@/components/app/session-provider";
import { EmptyState } from "@/components/empty-state";
import { channelType } from "@/components/notification-channels/channel-types";
import { QueryError } from "@/components/query-error";
import { RelativeTime } from "@/components/relative-time";
import { SettingsCard } from "@/components/settings/settings-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { NotificationChannel } from "@/lib/api/types";
import { useMonitoringUsage, useNotificationChannels } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const MANAGE_ALERTING = "alerting.manage";

export function ChannelsList() {
  const t = useTranslations("notificationChannels");
  const can = useCan();
  const channels = useNotificationChannels();
  const usage = useMonitoringUsage();
  const quota = usage.data?.notification_channels;
  const quotaReached = quota !== undefined && quota.limit >= 0 && quota.current >= quota.limit;
  const canManage = can(MANAGE_ALERTING);

  const action =
    canManage && !quotaReached ? (
      <Button size="sm" asChild>
        <Link href="/settings/notifications/new">
          <PlusIcon />
          {t("create")}
        </Link>
      </Button>
    ) : undefined;

  return (
    <SettingsCard
      title={t("title")}
      description={t("description")}
      action={channels.data?.length ? action : undefined}
      footerNote={quota && quota.limit >= 0 ? t("quota", { current: quota.current, limit: quota.limit }) : undefined}
      className={quota && quota.limit >= 0 ? undefined : "pb-2"}
      contentClassName="px-0"
    >
      {channels.isError ? (
        <div className="px-6">
          <QueryError error={channels.error} onRetry={() => channels.refetch()} />
        </div>
      ) : channels.isPending ? (
        <div className="grid gap-3 px-6 pb-4">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : channels.data.length === 0 ? (
        <div className="px-6 pb-4">
          <EmptyState icon={BellIcon} title={t("empty.title")} description={t("empty.description")} action={action} />
        </div>
      ) : (
        <ul className="divide-y border-t">
          {channels.data.map((channel) => (
            <li key={channel.id}>
              <ChannelRow channel={channel} />
            </li>
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}

function ChannelRow({ channel }: { channel: NotificationChannel }) {
  const t = useTranslations("notificationChannels");
  const definition = channelType(channel.type);
  const Icon = definition.icon;
  const failed = channel.last_delivery?.status === "failed";

  return (
    <Link
      href={`/settings/notifications/${channel.id}`}
      className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4 outline-none hover:bg-muted/40 focus-visible:bg-muted/40"
    >
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40">
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
        </span>
        <span className="grid min-w-0 gap-0.5">
          <span className="flex items-center gap-2">
            <span
              className={cn(
                "size-2 shrink-0 rounded-full",
                !channel.is_enabled ? "bg-pending" : failed ? "bg-down" : "bg-up",
              )}
              aria-hidden="true"
            />
            <span className="truncate text-sm font-medium">{channel.name}</span>
            {channel.is_default ? <Badge variant="outline">{t("default")}</Badge> : null}
            {!channel.is_enabled ? (
              <Badge variant="secondary">{channel.disabled_reason === "plan" ? t("disabledByPlan") : t("off")}</Badge>
            ) : null}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {t(`types.${channel.type}.name`)}
            {channel.monitors_count ? ` · ${t("monitorCount", { count: channel.monitors_count })}` : null}
          </span>
        </span>
      </div>
      <span className={cn("text-sm sm:w-44 sm:text-right", failed ? "text-down" : "text-muted-foreground")}>
        {channel.last_delivery ? (
          <>
            {failed ? t("lastFailed") : t("lastDelivered")} <RelativeTime value={channel.last_delivery.at} />
          </>
        ) : (
          t("neverUsed")
        )}
      </span>
    </Link>
  );
}
