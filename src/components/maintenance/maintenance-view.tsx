"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PlusIcon, WrenchIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useCan, useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Field, FormError } from "@/components/form/field";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, MaintenanceWindow } from "@/lib/api/types";
import { fromDateTimeLocal, toDateTimeLocal } from "@/lib/datetime-local";
import { keys, useMaintenanceWindows, useMonitors } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

const MANAGE_MONITORS = "monitors.manage";

export function MaintenanceView() {
  const t = useTranslations("maintenance");
  const can = useCan();
  const windows = useMaintenanceWindows();
  const [editing, setEditing] = useState<MaintenanceWindow | "new" | null>(null);
  const canManage = can(MANAGE_MONITORS);

  const create = canManage ? (
    <Button size="sm" onClick={() => setEditing("new")}>
      <PlusIcon />
      {t("create")}
    </Button>
  ) : undefined;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={windows.data?.length ? create : undefined}
      />

      {windows.isError ? (
        <QueryError error={windows.error} onRetry={() => windows.refetch()} />
      ) : windows.isPending ? (
        <div className="grid gap-3">
          <Skeleton className="h-20 rounded-lg" />
          <Skeleton className="h-20 rounded-lg" />
        </div>
      ) : windows.data.length === 0 ? (
        <EmptyState icon={WrenchIcon} title={t("empty.title")} description={t("empty.description")} action={create} />
      ) : (
        <ul className="grid gap-3">
          {windows.data.map((window) => (
            <li key={window.id}>
              <WindowCard window={window} canManage={canManage} onEdit={() => setEditing(window)} />
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <WindowDialog window={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      ) : null}
    </>
  );
}

function WindowCard({
  window,
  canManage,
  onEdit,
}: {
  window: MaintenanceWindow;
  canManage: boolean;
  onEdit: () => void;
}) {
  const t = useTranslations("maintenance");
  const tc = useTranslations("common");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const endNow = useMutation({
    mutationFn: () =>
      api<Envelope<MaintenanceWindow>>(`/maintenance-windows/${window.id}`, {
        method: "PUT",
        body: { ends_at: new Date().toISOString() },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.maintenanceWindows(organization.id) });
      toast.success(t("ended"));
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <article
      className={cn(
        "grid gap-3 rounded-lg border bg-background p-5",
        window.status === "completed" && "opacity-70",
        window.status === "in_progress" && "border-primary/30",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-medium">{window.title}</h2>
            {/* As a dot and a word: work in progress is amber, like a paused monitor; the rest is quiet. */}
            <span className="inline-flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
              <span
                className={cn(
                  "size-2 rounded-full",
                  window.status === "in_progress"
                    ? "bg-paused"
                    : window.status === "scheduled"
                      ? "bg-pending"
                      : "bg-up",
                )}
                aria-hidden="true"
              />
              {t(`status.${window.status}`)}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            {format.dateTimeRange(new Date(window.starts_at), new Date(window.ends_at), {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>
        {canManage && window.status !== "completed" ? (
          <div className="flex gap-2">
            {window.status === "in_progress" ? (
              <Button variant="outline" size="sm" disabled={endNow.isPending} onClick={() => endNow.mutate()}>
                {t("endNow")}
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={onEdit}>
              {tc("actions.edit")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
              {tc("actions.delete")}
            </Button>
          </div>
        ) : null}
      </div>
      {window.description ? <p className="text-sm whitespace-pre-line">{window.description}</p> : null}
      <p className="text-xs text-muted-foreground">{window.monitors.map((monitor) => monitor.name).join(", ")}</p>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("delete.title", { title: window.title })}
        description={t("delete.description")}
        confirmLabel={tc("actions.delete")}
        onConfirm={async () => {
          try {
            await api(`/maintenance-windows/${window.id}`, { method: "DELETE" });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          await queryClient.invalidateQueries({ queryKey: keys.maintenanceWindows(organization.id) });
          toast.success(t("delete.done"));
        }}
      />
    </article>
  );
}

function WindowDialog({ window, onClose }: { window?: MaintenanceWindow; onClose: () => void }) {
  const t = useTranslations("maintenance");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const monitors = useMonitors({ per_page: 100 }, { refetchInterval: 0 });
  const [initial] = useState(() => {
    const start = window ? new Date(window.starts_at) : new Date(Date.now() + 60 * 60 * 1000);
    const end = window ? new Date(window.ends_at) : new Date(start.getTime() + 60 * 60 * 1000);
    return { start: toDateTimeLocal(start), end: toDateTimeLocal(end) };
  });
  const [title, setTitle] = useState(window?.title ?? "");
  const [description, setDescription] = useState(window?.description ?? "");
  const [startsAt, setStartsAt] = useState(initial.start);
  const [endsAt, setEndsAt] = useState(initial.end);
  const [monitorIds, setMonitorIds] = useState<string[]>(window?.monitors.map((monitor) => monitor.id) ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      window
        ? api<Envelope<MaintenanceWindow>>(`/maintenance-windows/${window.id}`, { method: "PUT", body })
        : api<Envelope<MaintenanceWindow>>("/maintenance-windows", { method: "POST", body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.maintenanceWindows(organization.id) });
      toast.success(window ? t("form.saved") : t("form.created"));
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422) {
        const fields = Object.fromEntries(
          Object.entries(error.fieldErrors).map(([key, messages]) => [key.split(".")[0], messages[0] ?? ""]),
        );
        setErrors(fields);
        if (Object.keys(fields).length === 0) setFormError(error.message);
        return;
      }
      toastError(error, tc);
    },
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const next: Record<string, string> = {};
    const starts = fromDateTimeLocal(startsAt);
    const ends = fromDateTimeLocal(endsAt);

    if (title.trim() === "") next.title = t("form.validation.title");
    if (!starts) next.starts_at = t("form.validation.date");
    if (!ends) next.ends_at = t("form.validation.date");
    else if (starts && ends <= starts) next.ends_at = t("form.validation.endAfterStart");
    if (monitorIds.length === 0) next.monitor_ids = t("form.validation.monitors");

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    save.mutate({
      title: title.trim(),
      description: description.trim() === "" ? null : description.trim(),
      starts_at: starts,
      ends_at: ends,
      monitor_ids: monitorIds,
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent closeLabel={tc("actions.close")} className="sm:max-w-lg">
        <form onSubmit={submit} noValidate className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{window ? t("form.editTitle") : t("form.createTitle")}</DialogTitle>
            <DialogDescription>{t("form.description")}</DialogDescription>
          </DialogHeader>
          <FormError message={formError} />
          <Field label={t("form.title")} error={errors.title}>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("form.titlePlaceholder")}
            />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("form.startsAt")} error={errors.starts_at}>
              <Input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
            </Field>
            <Field label={t("form.endsAt")} error={errors.ends_at}>
              <Input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} />
            </Field>
          </div>
          <Field label={t("form.descriptionLabel")} description={t("form.descriptionHelp")}>
            <Textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
          </Field>
          <div className="grid gap-2">
            <Label>{t("form.monitors")}</Label>
            {monitors.isPending ? (
              <Skeleton className="h-24 rounded-lg" />
            ) : (
              <div className="grid max-h-48 gap-2 overflow-y-auto rounded-lg border p-3 sm:grid-cols-2">
                {(monitors.data?.data ?? []).map((monitor) => (
                  <label key={monitor.id} className="flex cursor-pointer items-center gap-2.5">
                    <Checkbox
                      checked={monitorIds.includes(monitor.id)}
                      onCheckedChange={(checked) =>
                        setMonitorIds((ids) => (checked ? [...ids, monitor.id] : ids.filter((id) => id !== monitor.id)))
                      }
                    />
                    <span className="truncate text-sm">{monitor.name}</span>
                  </label>
                ))}
              </div>
            )}
            {errors.monitor_ids ? <p className="text-sm text-destructive">{errors.monitor_ids}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {window ? tc("actions.saveChanges") : t("form.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
