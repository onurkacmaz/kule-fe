"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { toast } from "sonner";

import { useCan, useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Envelope, Incident, IncidentUpdate, IncidentUpdateStatus } from "@/lib/api/types";
import { INCIDENT_UPDATE_STATUSES, incidentUpdateTones } from "@/lib/incident-updates";
import { keys } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

const MESSAGE_MAX_LENGTH = 5000;

export function IncidentUpdateStatusLabel({ status, className }: { status: IncidentUpdateStatus; className?: string }) {
  const t = useTranslations("incidents.updateStatus");
  const tone = incidentUpdateTones[status];

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", tone.text, className)}>
      <span className={cn("size-2 rounded-full", tone.dot)} aria-hidden="true" />
      {t(status)}
    </span>
  );
}

function UpdateForm({
  initial,
  submitLabel,
  pendingLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  initial: { status: IncidentUpdateStatus; message: string };
  submitLabel: string;
  pendingLabel: string;
  pending: boolean;
  onSubmit: (values: { status: IncidentUpdateStatus; message: string }) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("incidents.updates");
  const tStatus = useTranslations("incidents.updateStatus");
  const tc = useTranslations("common");
  const id = useId();
  const [status, setStatus] = useState(initial.status);
  const [message, setMessage] = useState(initial.message);

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ status, message: message.trim() });
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor={`${id}-status`}>{t("status")}</Label>
        <Select value={status} onValueChange={(value) => setStatus(value as IncidentUpdateStatus)}>
          <SelectTrigger id={`${id}-status`} className="w-full sm:w-56" aria-describedby={`${id}-status-help`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {INCIDENT_UPDATE_STATUSES.map((option) => (
              <SelectItem key={option} value={option}>
                <span className={cn("size-2 rounded-full", incidentUpdateTones[option].dot)} aria-hidden="true" />
                {tStatus(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p id={`${id}-status-help`} className="text-sm text-muted-foreground">
          {t("statusHelp")}
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-message`}>{t("message")}</Label>
        <Textarea
          id={`${id}-message`}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={MESSAGE_MAX_LENGTH}
          rows={4}
          placeholder={t("messagePlaceholder")}
          required
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
            {tc("actions.cancel")}
          </Button>
        ) : null}
        <Button type="submit" disabled={pending || message.trim() === ""}>
          {pending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function UpdateItem({
  incident,
  update,
  canManage,
}: {
  incident: Incident;
  update: IncidentUpdate;
  canManage: boolean;
}) {
  const t = useTranslations("incidents.updates");
  const tc = useTranslations("common");
  const format = useFormatter();
  const { organization } = useSession();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const author = organization.users?.find((user) => user.id === update.created_by);
  const edited = update.updated_at !== update.created_at;

  const edit = useMutation({
    mutationFn: (values: { status: IncidentUpdateStatus; message: string }) =>
      api<Envelope<IncidentUpdate>>(`/incidents/${incident.id}/updates/${update.id}`, { method: "PUT", body: values }),
    onSuccess: async () => {
      toast.success(t("edited"));
      setEditing(false);
      await queryClient.invalidateQueries({ queryKey: keys.incidents(organization.id) });
    },
    onError: (error) => toastError(error, tc),
  });

  const remove = useMutation({
    mutationFn: () => api(`/incidents/${incident.id}/updates/${update.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success(t("deleted"));
      await queryClient.invalidateQueries({ queryKey: keys.incidents(organization.id) });
    },
    onError: (error) => toastError(error, tc),
  });

  if (editing) {
    return (
      <li className="py-4 first:pt-0 last:pb-0">
        <UpdateForm
          initial={{ status: update.status, message: update.message }}
          submitLabel={tc("actions.saveChanges")}
          pendingLabel={tc("states.saving")}
          pending={edit.isPending}
          onSubmit={(values) => edit.mutate(values)}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="grid gap-1.5 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <IncidentUpdateStatusLabel status={update.status} />
          <span className="text-sm text-muted-foreground">
            <time dateTime={update.created_at} className="tabular-nums">
              {format.dateTime(new Date(update.created_at), { dateStyle: "medium", timeStyle: "short" })}
            </time>
            {author ? ` · ${t("by", { name: author.name })}` : null}
            {edited ? ` · ${t("editedAt")}` : null}
          </span>
        </div>
        {canManage ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="-mt-1.5 -mr-2 size-8" aria-label={tc("actions.more")}>
                <EllipsisIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setEditing(true)}>
                <PencilIcon />
                {tc("actions.edit")}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
                <Trash2Icon />
                {tc("actions.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <p className="text-sm break-words whitespace-pre-line">{update.message}</p>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("deleteTitle")}
        description={t("deleteDescription")}
        confirmLabel={tc("actions.delete")}
        onConfirm={() => remove.mutateAsync()}
      />
    </li>
  );
}

/**
 * What the team tells the status page visitors about the incident: a form to
 * post an update, and the updates posted so far, newest first.
 */
export function IncidentUpdates({ incident }: { incident: Incident }) {
  const t = useTranslations("incidents.updates");
  const tc = useTranslations("common");
  const can = useCan();
  const { organization } = useSession();
  const queryClient = useQueryClient();
  const canManage = can("incidents.manage");
  const updates = incident.updates ?? [];
  // A post empties the form at once, keeping the status it was given, so a
  // reload of the list cannot wipe what is typed next.
  const [formKey, setFormKey] = useState(0);
  const [lastStatus, setLastStatus] = useState<IncidentUpdateStatus | null>(null);

  const post = useMutation({
    mutationFn: (values: { status: IncidentUpdateStatus; message: string }) =>
      api<Envelope<IncidentUpdate>>(`/incidents/${incident.id}/updates`, { method: "POST", body: values }),
    onSuccess: (_, values) => {
      toast.success(t("posted"));
      setLastStatus(values.status);
      setFormKey((key) => key + 1);
      return queryClient.invalidateQueries({ queryKey: keys.incidents(organization.id) });
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description", { monitor: incident.monitor?.name ?? "—" })}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        {canManage ? (
          <UpdateForm
            key={formKey}
            initial={{ status: lastStatus ?? updates[0]?.status ?? "investigating", message: "" }}
            submitLabel={t("post")}
            pendingLabel={t("posting")}
            pending={post.isPending}
            onSubmit={(values) => post.mutate(values)}
          />
        ) : null}
        {updates.length === 0 ? (
          <p className="text-sm text-muted-foreground">{canManage ? t("empty") : t("emptyReadOnly")}</p>
        ) : (
          <ol className={cn("divide-y", canManage && "border-t pt-6")}>
            {updates.map((update) => (
              <UpdateItem key={update.id} incident={incident} update={update} canManage={canManage} />
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
