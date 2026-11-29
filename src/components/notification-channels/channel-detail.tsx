"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EllipsisIcon, SendIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useCan, useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ChannelForm } from "@/components/notification-channels/channel-form";
import { channelType } from "@/components/notification-channels/channel-types";
import { MANAGE_ALERTING } from "@/components/notification-channels/channels-list";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { RelativeTime } from "@/components/relative-time";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, NotificationChannel } from "@/lib/api/types";
import { keys, useNotificationChannel } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

export function ChannelDetail({ id }: { id: string }) {
  const t = useTranslations("notificationChannels");
  const tc = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { organization, isAdmin } = useSession();
  const can = useCan();
  const channel = useNotificationChannel(id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const canManage = can(MANAGE_ALERTING);

  const sendTest = useMutation({
    mutationFn: () => api<Envelope<NotificationChannel>>(`/notification-channels/${id}/test`, { method: "POST" }),
    onSuccess: (result) => {
      queryClient.setQueryData(keys.notificationChannel(organization.id, id), result.data);
      queryClient.invalidateQueries({ queryKey: keys.notificationChannels(organization.id) });
      toast.success(t("test.sent"));
    },
    onError: (error) => {
      queryClient.invalidateQueries({ queryKey: keys.notificationChannel(organization.id, id) });
      if (error instanceof ApiError && error.status === 422) {
        toast.error(error.message);
        return;
      }
      toastError(error, tc);
    },
  });

  if (channel.isError) {
    return <QueryError error={channel.error} onRetry={() => channel.refetch()} />;
  }

  if (channel.isPending) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
    );
  }

  const data = channel.data;
  const Icon = channelType(data.type).icon;
  const delivery = data.last_delivery;

  return (
    <div className="grid gap-6">
      <PageHeader
        className="mb-0 lg:mb-0"
        back={{ href: "/settings/notifications", label: t("title") }}
        title={data.name}
        meta={
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline" className="gap-1.5">
              <Icon className="size-3" aria-hidden="true" />
              {t(`types.${data.type}.name`)}
            </Badge>
            {data.is_default ? <Badge variant="outline">{t("default")}</Badge> : null}
            {!data.is_enabled ? <Badge variant="secondary">{t("off")}</Badge> : null}
            {delivery ? (
              <span className={cn(delivery.status === "failed" && "text-down")}>
                {delivery.status === "failed" ? t("lastFailed") : t("lastDelivered")}{" "}
                <RelativeTime value={delivery.at} />
              </span>
            ) : (
              <span>{t("neverUsed")}</span>
            )}
          </div>
        }
        actions={
          canManage ? (
            <>
              <Button variant="outline" size="sm" disabled={sendTest.isPending} onClick={() => sendTest.mutate()}>
                <SendIcon />
                {sendTest.isPending ? t("test.sending") : t("test.action")}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon-sm" aria-label={t("moreActions")}>
                    <EllipsisIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
                    {t("delete.action")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : undefined
        }
      />

      {data.disabled_reason === "plan" ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>{t("disabledByPlanTitle")}</AlertTitle>
          <AlertDescription>
            {t("disabledByPlanDescription")}
            {isAdmin ? (
              <Button asChild size="sm" className="mt-2">
                <Link href="/plans">{tc("actions.upgrade")}</Link>
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : delivery?.status === "failed" && delivery.error ? (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>{t("lastErrorTitle")}</AlertTitle>
          <AlertDescription className="font-mono text-xs break-all">{delivery.error}</AlertDescription>
        </Alert>
      ) : null}

      {canManage ? (
        <ChannelForm key={data.updated_at} channel={data} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("readOnly")}</p>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("delete.title", { name: data.name })}
        description={t("delete.description")}
        confirmLabel={t("delete.action")}
        onConfirm={async () => {
          try {
            await api(`/notification-channels/${id}`, { method: "DELETE" });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          await queryClient.invalidateQueries({ queryKey: keys.notificationChannels(organization.id) });
          await queryClient.invalidateQueries({ queryKey: keys.usage(organization.id) });
          toast.success(t("delete.done", { name: data.name }));
          router.push("/settings/notifications");
        }}
      />
    </div>
  );
}
