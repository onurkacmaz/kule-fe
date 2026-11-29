"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EllipsisIcon, EyeIcon, EyeOffIcon, InboxIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CopyButton } from "@/components/copy-button";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { RelativeTime } from "@/components/relative-time";
import { SettingsCard } from "@/components/settings/settings-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEventLabels } from "@/components/webhooks/event-labels";
import { WebhookForm } from "@/components/webhooks/webhook-form";
import { api } from "@/lib/api/client";
import type { Envelope, Webhook, WebhookDelivery } from "@/lib/api/types";
import { keys, useWebhook, useWebhookDeliveries } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

type DeliveryFilter = "all" | WebhookDelivery["status"];

export function WebhookDetail({ id }: { id: string }) {
  const t = useTranslations("webhooks");
  const tc = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const webhook = useWebhook(id);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const toggle = useMutation({
    mutationFn: (active: boolean) =>
      api<Envelope<Webhook>>(`/webhooks/${id}`, { method: "PUT", body: { is_active: active } }),
    onSuccess: (result) => {
      queryClient.setQueryData(keys.webhook(organization.id, id), result.data);
      queryClient.invalidateQueries({ queryKey: keys.webhooks(organization.id) });
      toast.success(result.data.is_active ? t("resumed") : t("pausedToast"));
    },
    onError: (error) => toastError(error, tc),
  });

  if (webhook.isError) {
    return <QueryError error={webhook.error} onRetry={() => webhook.refetch()} />;
  }

  if (webhook.isPending) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
    );
  }

  const data = webhook.data;

  return (
    <div className="grid gap-6">
      <PageHeader
        className="mb-0 lg:mb-0"
        back={{ href: "/settings/webhooks", label: t("title") }}
        title={data.name}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={data.is_active ? "outline" : "secondary"} className="gap-1.5">
              <span className={cn("size-1.5 rounded-full", data.is_active ? "bg-up" : "bg-pending")} />
              {data.is_active ? t("active") : t("paused")}
            </Badge>
            <code className="truncate font-mono text-xs text-muted-foreground">{data.url}</code>
          </div>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={toggle.isPending}
              onClick={() => toggle.mutate(!data.is_active)}
            >
              {data.is_active ? t("pause") : t("resume")}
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
        }
      />

      <Tabs defaultValue="deliveries" className="gap-6">
        <TabsList>
          <TabsTrigger value="deliveries">{t("tabs.deliveries")}</TabsTrigger>
          <TabsTrigger value="settings">{t("tabs.settings")}</TabsTrigger>
        </TabsList>
        <TabsContent value="deliveries">
          <Deliveries webhookId={id} />
        </TabsContent>
        <TabsContent value="settings" className="grid gap-6">
          <SigningSecret webhook={data} />
          <WebhookForm webhook={data} />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("delete.title", { name: data.name })}
        description={t("delete.description")}
        confirmLabel={t("delete.action")}
        onConfirm={async () => {
          try {
            await api(`/webhooks/${id}`, { method: "DELETE" });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          toast.success(t("delete.done", { name: data.name }));
          await queryClient.invalidateQueries({ queryKey: keys.webhooks(organization.id) });
          router.push("/settings/webhooks");
        }}
      />
    </div>
  );
}

function SigningSecret({ webhook }: { webhook: Webhook }) {
  const t = useTranslations("webhooks.secret");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization, isOwner } = useSession();
  const [visible, setVisible] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);

  const rotate = async () => {
    try {
      const result = await api<Envelope<Webhook>>(`/webhooks/${webhook.id}`, { method: "PUT", body: { secret: "" } });
      queryClient.setQueryData(keys.webhook(organization.id, webhook.id), result.data);
      setVisible(true);
      toast.success(t("rotated"));
    } catch (error) {
      toastError(error, tc);
      throw error;
    }
  };

  return (
    <SettingsCard
      title={t("title")}
      description={t.rich("description", {
        code: (chunks) => <code className="font-mono text-xs">{chunks}</code>,
      })}
      footer={
        isOwner ? (
          <Button variant="outline" size="sm" onClick={() => setConfirmRotate(true)}>
            {t("rotate")}
          </Button>
        ) : undefined
      }
      footerNote={isOwner ? undefined : t("ownerOnly")}
    >
      {webhook.secret ? (
        <div className="flex min-w-0 items-center gap-1 rounded-md border bg-muted/40 py-1 pr-1 pl-3 md:max-w-lg">
          <code className="min-w-0 flex-1 truncate font-mono text-xs">
            {visible ? webhook.secret : "•".repeat(Math.min(40, webhook.secret.length))}
          </code>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setVisible((shown) => !shown)}
            aria-label={visible ? t("hide") : t("show")}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
          <CopyButton value={webhook.secret} label={t("copy")} />
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmRotate}
        onOpenChange={setConfirmRotate}
        title={t("rotateTitle")}
        description={t("rotateDescription")}
        confirmLabel={t("rotate")}
        onConfirm={rotate}
      />
    </SettingsCard>
  );
}

const DELIVERY_DOTS: Record<WebhookDelivery["status"], string> = {
  success: "bg-up",
  failed: "bg-down",
  pending: "bg-pending",
};

const DELIVERY_LABELS: Record<WebhookDelivery["status"], string> = {
  success: "text-foreground",
  failed: "text-down",
  pending: "text-muted-foreground",
};

function DeliveryStatus({ status }: { status: WebhookDelivery["status"] }) {
  const t = useTranslations("webhooks.deliveries.status");

  return (
    <span className={cn("inline-flex items-center gap-2 text-sm whitespace-nowrap", DELIVERY_LABELS[status])}>
      <span className={cn("size-2 shrink-0 rounded-full", DELIVERY_DOTS[status])} aria-hidden="true" />
      {t(status)}
    </span>
  );
}

function Deliveries({ webhookId }: { webhookId: string }) {
  const t = useTranslations("webhooks.deliveries");
  const labels = useEventLabels();
  const [filter, setFilter] = useState<DeliveryFilter>("all");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<WebhookDelivery | null>(null);
  const deliveries = useWebhookDeliveries(webhookId, { page, status: filter === "all" ? undefined : filter });

  return (
    <SettingsCard
      title={t("title")}
      description={t("description")}
      action={
        <Tabs
          value={filter}
          onValueChange={(value) => {
            setFilter(value as DeliveryFilter);
            setPage(1);
          }}
        >
          <TabsList>
            <TabsTrigger value="all">{t("filter.all")}</TabsTrigger>
            <TabsTrigger value="failed">{t("filter.failed")}</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      className="pb-2"
      contentClassName="px-0"
    >
      {deliveries.isError ? (
        <div className="px-6">
          <QueryError error={deliveries.error} onRetry={() => deliveries.refetch()} />
        </div>
      ) : deliveries.isPending ? (
        <div className="grid gap-2 px-6 pb-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-10" />
          ))}
        </div>
      ) : deliveries.data.data.length === 0 ? (
        <div className="px-6 pb-4">
          <EmptyState
            icon={InboxIcon}
            title={filter === "failed" ? t("emptyFailed") : t("empty")}
            description={filter === "failed" ? undefined : t("emptyHelp")}
          />
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">{t("event")}</TableHead>
                <TableHead>{t("result")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("response")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("attempt")}</TableHead>
                <TableHead className="pr-6 text-right">{t("time")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveries.data.data.map((delivery) => (
                <TableRow
                  key={delivery.id}
                  className="cursor-pointer"
                  tabIndex={0}
                  onClick={() => setOpen(delivery)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setOpen(delivery);
                    }
                  }}
                >
                  <TableCell className="pl-6">
                    <span className="grid">
                      <span className="text-sm">{labels.event(delivery.event_name)}</span>
                      <code className="font-mono text-xs text-muted-foreground">{delivery.event_name}</code>
                    </span>
                  </TableCell>
                  <TableCell>
                    <DeliveryStatus status={delivery.status} />
                  </TableCell>
                  <TableCell className="hidden max-w-56 truncate text-sm text-muted-foreground sm:table-cell">
                    {delivery.status_code ? `HTTP ${delivery.status_code}` : (delivery.error_message ?? "—")}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground tabular-nums md:table-cell">
                    {delivery.attempt}
                  </TableCell>
                  <TableCell className="pr-6 text-right text-sm text-muted-foreground">
                    <RelativeTime value={delivery.created_at} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {deliveries.data.meta.last_page > 1 ? (
            <div className="border-t px-6 pt-3 pb-2">
              <Pagination meta={deliveries.data.meta} onPageChange={setPage} />
            </div>
          ) : null}
        </>
      )}

      <DeliverySheet delivery={open} onClose={() => setOpen(null)} />
    </SettingsCard>
  );
}

function DeliverySheet({ delivery, onClose }: { delivery: WebhookDelivery | null; onClose: () => void }) {
  const t = useTranslations("webhooks.deliveries");
  const tc = useTranslations("common");
  const format = useFormatter();
  const labels = useEventLabels();
  const payload = delivery ? JSON.stringify(delivery.payload, null, 2) : "";

  return (
    <Sheet open={delivery !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="w-full gap-0 sm:max-w-xl"
        closeLabel={tc("actions.close")}
        // Focus the panel, not its first button, so no tooltip pops up on open.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
      >
        {delivery ? (
          <>
            <SheetHeader className="border-b">
              <SheetTitle>{labels.event(delivery.event_name)}</SheetTitle>
              <SheetDescription>
                {format.dateTime(new Date(delivery.created_at), { dateStyle: "medium", timeStyle: "medium" })}
              </SheetDescription>
            </SheetHeader>
            <div className="grid gap-6 overflow-y-auto p-4">
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("result")}</dt>
                  <dd>
                    <DeliveryStatus status={delivery.status} />
                  </dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("response")}</dt>
                  <dd className="tabular-nums">{delivery.status_code ? `HTTP ${delivery.status_code}` : "—"}</dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("attempt")}</dt>
                  <dd className="tabular-nums">{delivery.attempt}</dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("deliveryId")}</dt>
                  <dd className="truncate font-mono text-xs">{delivery.id}</dd>
                </div>
              </dl>
              {delivery.error_message ? (
                <div className="grid gap-2">
                  <h3 className="text-sm font-medium">{t("error")}</h3>
                  <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {delivery.error_message}
                  </p>
                </div>
              ) : null}
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">{t("payload")}</h3>
                  <CopyButton value={payload} label={t("copyPayload")} />
                </div>
                <pre className="max-h-80 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
                  {payload}
                </pre>
              </div>
              {delivery.response_body ? (
                <div className="grid gap-2">
                  <h3 className="text-sm font-medium">{t("responseBody")}</h3>
                  <pre className="max-h-60 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                    {delivery.response_body}
                  </pre>
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
