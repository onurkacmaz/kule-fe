"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRightIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useCan, useSession } from "@/components/app/session-provider";
import { CalendarSubscription } from "@/components/on-call/calendar-subscription";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field, FormError } from "@/components/form/field";
import { MANAGE_ALERTING } from "@/components/notification-channels/channels-list";
import { QueryError } from "@/components/query-error";
import { SettingsCard } from "@/components/settings/settings-card";
import { TimezonePicker } from "@/components/settings/timezone-picker";
import { Badge } from "@/components/ui/badge";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { EscalationPolicy, EscalationStep, OnCallOverride, OnCallSchedule } from "@/lib/api/types";
import { fromDateTimeLocal, toDateTimeLocal } from "@/lib/datetime-local";
import {
  keys,
  useEscalationPolicies,
  useNotificationChannels,
  useOnCallSchedules,
  useOrganization,
} from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

/** Field errors of a 422, by their first segment ("steps.1.delay_minutes" stays whole). */
function fieldErrors(error: unknown): Record<string, string> | null {
  if (!(error instanceof ApiError) || error.status !== 422) return null;

  return Object.fromEntries(Object.entries(error.fieldErrors).map(([key, messages]) => [key, messages[0] ?? ""]));
}

function useMembers() {
  const organization = useOrganization();

  return (organization.data?.users ?? []).map((user) => ({ id: user.id, name: user.name }));
}

export function OnCallSettings() {
  return (
    <div className="grid gap-6">
      <Schedules />
      <Policies />
    </div>
  );
}

function Schedules() {
  const t = useTranslations("onCall");
  const tc = useTranslations("common");
  const format = useFormatter();
  const can = useCan();
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const schedules = useOnCallSchedules();
  const [editing, setEditing] = useState<OnCallSchedule | "new" | null>(null);
  const [deleting, setDeleting] = useState<OnCallSchedule | null>(null);
  const [overriding, setOverriding] = useState<OnCallSchedule | null>(null);
  const [removing, setRemoving] = useState<{ schedule: OnCallSchedule; override: OnCallOverride } | null>(null);
  const canManage = can(MANAGE_ALERTING);
  const when = (value: string, timeZone: string) =>
    format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short", timeZone });

  return (
    <SettingsCard
      title={t("schedules.title")}
      description={t("schedules.description")}
      action={
        canManage ? (
          <Button size="sm" onClick={() => setEditing("new")}>
            <PlusIcon />
            {t("schedules.create")}
          </Button>
        ) : undefined
      }
      contentClassName="px-0"
    >
      {schedules.isError ? (
        <div className="px-6">
          <QueryError error={schedules.error} onRetry={() => schedules.refetch()} />
        </div>
      ) : schedules.isPending ? (
        <div className="px-6 pb-4">
          <Skeleton className="h-16" />
        </div>
      ) : schedules.data.length === 0 ? (
        <p className="px-6 pb-2 text-sm text-muted-foreground">{t("schedules.empty")}</p>
      ) : (
        <ul className="divide-y border-t">
          {schedules.data.map((schedule) => {
            const [current, ...next] = schedule.shifts;

            return (
              <li key={schedule.id} className="flex flex-wrap items-start justify-between gap-4 px-6 py-4">
                <div className="grid min-w-0 gap-1">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {schedule.name}
                    <Badge variant="outline">{t(`rotation.${schedule.rotation}`)}</Badge>
                  </span>
                  {current ? (
                    <span className="text-sm">
                      {t("schedules.onCallNow", { name: current.user_name ?? "?" })}{" "}
                      {current.override_id ? <Badge variant="secondary">{t("overrides.badge")}</Badge> : null}{" "}
                      <span className="text-muted-foreground">
                        {t("schedules.until", {
                          time: format.dateTime(new Date(current.ends_at), {
                            dateStyle: "medium",
                            timeStyle: "short",
                            timeZone: schedule.timezone,
                          }),
                        })}
                      </span>
                    </span>
                  ) : null}
                  {next.length ? (
                    <span className="text-xs text-muted-foreground">
                      {t("schedules.next", { names: next.map((shift) => shift.user_name ?? "?").join(" → ") })}
                    </span>
                  ) : null}
                  {schedule.overrides?.length ? (
                    <ul className="mt-2 grid gap-1.5">
                      {schedule.overrides.map((override) => (
                        <li key={override.id} className="flex items-center gap-2 text-xs">
                          <ArrowLeftRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="min-w-0">
                            <span className="font-medium">{override.user_name ?? "?"}</span>{" "}
                            <span className="text-muted-foreground">
                              {t("overrides.range", {
                                from: when(override.starts_at, schedule.timezone),
                                to: when(override.ends_at, schedule.timezone),
                              })}
                              {override.note ? ` · ${override.note}` : ""}
                            </span>
                          </span>
                          {canManage ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-6"
                              aria-label={t("overrides.remove")}
                              onClick={() => setRemoving({ schedule, override })}
                            >
                              <Trash2Icon className="size-3.5" />
                            </Button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                {canManage ? (
                  <div className="flex flex-wrap items-start gap-2">
                    <CalendarSubscription scheduleId={schedule.id} />
                    <Button variant="outline" size="sm" onClick={() => setOverriding(schedule)}>
                      {t("overrides.create")}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setEditing(schedule)}>
                      {tc("actions.edit")}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleting(schedule)}>
                      {tc("actions.delete")}
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {editing ? (
        <ScheduleDialog schedule={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      ) : null}
      {overriding ? <OverrideDialog schedule={overriding} onClose={() => setOverriding(null)} /> : null}
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={t("overrides.removeTitle", { name: removing?.override.user_name ?? "?" })}
        description={t("overrides.removeDescription")}
        confirmLabel={tc("actions.delete")}
        onConfirm={async () => {
          try {
            await api(`/on-call-schedules/${removing?.schedule.id}/overrides/${removing?.override.id}`, {
              method: "DELETE",
            });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          await queryClient.invalidateQueries({ queryKey: keys.onCallSchedules(organization.id) });
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("schedules.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("schedules.deleteDescription")}
        confirmLabel={tc("actions.delete")}
        onConfirm={async () => {
          try {
            await api(`/on-call-schedules/${deleting?.id}`, { method: "DELETE" });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          await queryClient.invalidateQueries({ queryKey: keys.onCallSchedules(organization.id) });
        }}
      />
    </SettingsCard>
  );
}

function ScheduleDialog({ schedule, onClose }: { schedule?: OnCallSchedule; onClose: () => void }) {
  const t = useTranslations("onCall");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const members = useMembers();
  const [name, setName] = useState(schedule?.name ?? "");
  const [rotation, setRotation] = useState<OnCallSchedule["rotation"]>(schedule?.rotation ?? "weekly");
  const [timezone, setTimezone] = useState(
    schedule?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
  );
  const [startsAt, setStartsAt] = useState(() =>
    toDateTimeLocal(schedule ? new Date(schedule.starts_at) : new Date(new Date().setHours(9, 0, 0, 0))),
  );
  const [participants, setParticipants] = useState<string[]>(schedule?.participants.map((user) => user.id) ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      schedule
        ? api(`/on-call-schedules/${schedule.id}`, { method: "PUT", body })
        : api("/on-call-schedules", { method: "POST", body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.onCallSchedules(organization.id) });
      toast.success(t("schedules.saved"));
      onClose();
    },
    onError: (error) => {
      const fields = fieldErrors(error);
      if (fields) setErrors(fields);
      else toastError(error, tc);
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent closeLabel={tc("actions.close")} className="sm:max-w-lg">
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            const next: Record<string, string> = {};
            if (name.trim() === "") next.name = t("validation.name");
            if (!fromDateTimeLocal(startsAt)) next.starts_at = t("validation.date");
            if (participants.length === 0) next.participants = t("validation.participants");
            setErrors(next);
            if (Object.keys(next).length === 0) {
              save.mutate({
                name: name.trim(),
                rotation,
                timezone,
                starts_at: fromDateTimeLocal(startsAt),
                participants,
              });
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{schedule ? t("schedules.editTitle") : t("schedules.create")}</DialogTitle>
            <DialogDescription>{t("schedules.formDescription")}</DialogDescription>
          </DialogHeader>
          <Field label={t("fields.name")} error={errors.name}>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("schedules.namePlaceholder")}
            />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("fields.rotation")}>
              <Select value={rotation} onValueChange={(value) => setRotation(value as OnCallSchedule["rotation"])}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">{t("rotation.daily")}</SelectItem>
                  <SelectItem value="weekly">{t("rotation.weekly")}</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label={t("fields.firstShift")} error={errors.starts_at}>
              <Input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
            </Field>
          </div>
          <Field label={t("fields.timezone")}>
            <TimezonePicker value={timezone} onChange={setTimezone} />
          </Field>
          <div className="grid gap-2">
            <Label>{t("fields.participants")}</Label>
            <p className="text-sm text-muted-foreground">{t("schedules.participantsHelp")}</p>
            <div className="grid max-h-48 gap-2 overflow-y-auto rounded-lg border p-3">
              {members.map((member) => {
                const position = participants.indexOf(member.id);

                return (
                  <label key={member.id} className="flex cursor-pointer items-center gap-2.5">
                    <Checkbox
                      checked={position !== -1}
                      onCheckedChange={(checked) =>
                        setParticipants((ids) => (checked ? [...ids, member.id] : ids.filter((id) => id !== member.id)))
                      }
                    />
                    <span className="flex-1 truncate text-sm">{member.name}</span>
                    {position !== -1 ? (
                      <span className="text-xs text-muted-foreground tabular-nums">{position + 1}</span>
                    ) : null}
                  </label>
                );
              })}
            </div>
            {errors.participants ? <p className="text-sm text-destructive">{errors.participants}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {tc("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function OverrideDialog({ schedule, onClose }: { schedule: OnCallSchedule; onClose: () => void }) {
  const t = useTranslations("onCall");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const members = useMembers();
  const [userId, setUserId] = useState("");
  const [startsAt, setStartsAt] = useState(() => toDateTimeLocal(new Date(new Date().setMinutes(0, 0, 0))));
  const [endsAt, setEndsAt] = useState(() =>
    toDateTimeLocal(new Date(new Date(new Date().setMinutes(0, 0, 0)).getTime() + 24 * 3600 * 1000)),
  );
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api(`/on-call-schedules/${schedule.id}/overrides`, { method: "POST", body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.onCallSchedules(organization.id) });
      toast.success(t("overrides.saved"));
      onClose();
    },
    onError: (error) => {
      const fields = fieldErrors(error);
      if (fields) setErrors(fields);
      else toastError(error, tc);
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent closeLabel={tc("actions.close")} className="sm:max-w-lg">
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            const from = fromDateTimeLocal(startsAt);
            const to = fromDateTimeLocal(endsAt);
            const next: Record<string, string> = {};
            if (userId === "") next.user_id = t("validation.person");
            if (!from) next.starts_at = t("validation.date");
            if (!to) next.ends_at = t("validation.date");
            else if (from && new Date(to) <= new Date(from)) next.ends_at = t("validation.endAfterStart");
            setErrors(next);
            if (Object.keys(next).length === 0) {
              save.mutate({
                user_id: userId,
                starts_at: from,
                ends_at: to,
                note: note.trim() === "" ? null : note.trim(),
              });
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("overrides.title", { name: schedule.name })}</DialogTitle>
            <DialogDescription>{t("overrides.formDescription")}</DialogDescription>
          </DialogHeader>
          <Field label={t("overrides.person")} error={errors.user_id}>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("overrides.personPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {members.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("overrides.from")} error={errors.starts_at}>
              <Input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
            </Field>
            <Field label={t("overrides.to")} error={errors.ends_at}>
              <Input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} />
            </Field>
          </div>
          <Field label={t("overrides.note")} error={errors.note}>
            <Input
              value={note}
              maxLength={255}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("overrides.notePlaceholder")}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {tc("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Policies() {
  const t = useTranslations("onCall");
  const tc = useTranslations("common");
  const can = useCan();
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const policies = useEscalationPolicies();
  const [editing, setEditing] = useState<EscalationPolicy | "new" | null>(null);
  const [deleting, setDeleting] = useState<EscalationPolicy | null>(null);
  const canManage = can(MANAGE_ALERTING);

  return (
    <SettingsCard
      title={t("policies.title")}
      description={t("policies.description")}
      action={
        canManage ? (
          <Button size="sm" onClick={() => setEditing("new")}>
            <PlusIcon />
            {t("policies.create")}
          </Button>
        ) : undefined
      }
      contentClassName="px-0"
    >
      {policies.isError ? (
        <div className="px-6">
          <QueryError error={policies.error} onRetry={() => policies.refetch()} />
        </div>
      ) : policies.isPending ? (
        <div className="px-6 pb-4">
          <Skeleton className="h-16" />
        </div>
      ) : policies.data.length === 0 ? (
        <p className="px-6 pb-2 text-sm text-muted-foreground">{t("policies.empty")}</p>
      ) : (
        <ul className="divide-y border-t">
          {policies.data.map((policy) => (
            <li key={policy.id} className="flex flex-wrap items-start justify-between gap-4 px-6 py-4">
              <div className="grid min-w-0 gap-1">
                <span className="text-sm font-medium">{policy.name}</span>
                <span className="text-xs text-muted-foreground">
                  {t("policies.summary", { steps: policy.steps.length, monitors: policy.monitors_count ?? 0 })}
                </span>
              </div>
              {canManage ? (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(policy)}>
                    {tc("actions.edit")}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleting(policy)}>
                    {tc("actions.delete")}
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <PolicyDialog policy={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      ) : null}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("policies.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("policies.deleteDescription")}
        confirmLabel={tc("actions.delete")}
        onConfirm={async () => {
          try {
            await api(`/escalation-policies/${deleting?.id}`, { method: "DELETE" });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          await queryClient.invalidateQueries({ queryKey: keys.escalationPolicies(organization.id) });
        }}
      />
    </SettingsCard>
  );
}

const EMPTY_STEP: EscalationStep = { delay_minutes: 0, channel_ids: [], user_ids: [], schedule_ids: [] };

function PolicyDialog({ policy, onClose }: { policy?: EscalationPolicy; onClose: () => void }) {
  const t = useTranslations("onCall");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const members = useMembers();
  const channels = useNotificationChannels();
  const schedules = useOnCallSchedules();
  const [name, setName] = useState(policy?.name ?? "");
  const [steps, setSteps] = useState<EscalationStep[]>(policy?.steps ?? [{ ...EMPTY_STEP }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      policy
        ? api(`/escalation-policies/${policy.id}`, { method: "PUT", body })
        : api("/escalation-policies", { method: "POST", body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.escalationPolicies(organization.id) });
      toast.success(t("policies.saved"));
      onClose();
    },
    onError: (error) => {
      const fields = fieldErrors(error);
      if (fields) {
        setErrors(fields);
        if (Object.keys(fields).length === 0 && error instanceof ApiError) setFormError(error.message);
      } else toastError(error, tc);
    },
  });

  const update = (index: number, patch: Partial<EscalationStep>) =>
    setSteps((current) => current.map((step, i) => (i === index ? { ...step, ...patch } : step)));
  const toggle = (list: string[], id: string, on: boolean) => (on ? [...list, id] : list.filter((item) => item !== id));
  const stepError = (index: number) =>
    Object.entries(errors).find(([key]) => key === `steps.${index}` || key.startsWith(`steps.${index}.`))?.[1];

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent closeLabel={tc("actions.close")} className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            setFormError(null);
            if (name.trim() === "") {
              setErrors({ name: t("validation.name") });
              return;
            }
            save.mutate({ name: name.trim(), steps });
          }}
        >
          <DialogHeader>
            <DialogTitle>{policy ? t("policies.editTitle") : t("policies.create")}</DialogTitle>
            <DialogDescription>{t("policies.formDescription")}</DialogDescription>
          </DialogHeader>
          <FormError message={formError} />
          <Field label={t("fields.name")} error={errors.name}>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("policies.namePlaceholder")}
            />
          </Field>

          {steps.map((step, index) => (
            <fieldset key={index} className="grid gap-4 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-3">
                <legend className="text-sm font-medium">{t("policies.step", { number: index + 1 })}</legend>
                {steps.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("policies.removeStep")}
                    onClick={() => setSteps((current) => current.filter((_, i) => i !== index))}
                  >
                    <Trash2Icon />
                  </Button>
                ) : null}
              </div>
              <Field label={t("fields.delay")} description={t("policies.delayHelp")}>
                <Input
                  type="number"
                  min={0}
                  max={1440}
                  className="sm:w-40"
                  value={step.delay_minutes}
                  onChange={(event) => update(index, { delay_minutes: Number(event.target.value) })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <TargetList
                  label={t("fields.channels")}
                  items={(channels.data ?? []).map((channel) => ({ id: channel.id, name: channel.name }))}
                  selected={step.channel_ids}
                  onToggle={(id, on) => update(index, { channel_ids: toggle(step.channel_ids, id, on) })}
                />
                <TargetList
                  label={t("fields.people")}
                  items={members}
                  selected={step.user_ids}
                  onToggle={(id, on) => update(index, { user_ids: toggle(step.user_ids, id, on) })}
                />
                <TargetList
                  label={t("fields.schedules")}
                  items={(schedules.data ?? []).map((schedule) => ({ id: schedule.id, name: schedule.name }))}
                  selected={step.schedule_ids}
                  onToggle={(id, on) => update(index, { schedule_ids: toggle(step.schedule_ids, id, on) })}
                />
              </div>
              {stepError(index) ? <p className="text-sm text-destructive">{stepError(index)}</p> : null}
            </fieldset>
          ))}

          {steps.length < 5 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() =>
                setSteps((current) => [
                  ...current,
                  { ...EMPTY_STEP, delay_minutes: (current.at(-1)?.delay_minutes ?? 0) + 15 },
                ])
              }
            >
              <PlusIcon />
              {t("policies.addStep")}
            </Button>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {tc("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TargetList({
  label,
  items,
  selected,
  onToggle,
}: {
  label: string;
  items: { id: string; name: string }[];
  selected: string[];
  onToggle: (id: string, on: boolean) => void;
}) {
  const t = useTranslations("onCall");

  return (
    <div className="grid content-start gap-2">
      <Label>{label}</Label>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t("policies.none")}</p>
      ) : (
        <div className="grid max-h-36 gap-1.5 overflow-y-auto">
          {items.map((item) => (
            <label key={item.id} className="flex cursor-pointer items-center gap-2">
              <Checkbox
                checked={selected.includes(item.id)}
                onCheckedChange={(checked) => onToggle(item.id, checked === true)}
              />
              <span className="truncate text-sm">{item.name}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
