"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field } from "@/components/form/field";
import { QueryError } from "@/components/query-error";
import { SettingsCard } from "@/components/settings/settings-card";
import { TimezonePicker } from "@/components/settings/timezone-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Envelope, Organization, OrganizationSettings } from "@/lib/api/types";
import { keys, useMonitoringUsage, useOrganizationSettings } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

const DATE_FORMATS = ["Y-m-d", "d/m/Y", "m/d/Y", "d.m.Y"] as const;
const TIME_FORMATS = ["H:i:s", "h:i:s A", "H:i"] as const;

/** Renders a PHP date format the way the API's alert e-mails do, for a fixed sample moment. */
function phpFormat(format: string): string {
  const sample: Record<string, string> = { Y: "2026", m: "10", d: "21", H: "14", h: "02", i: "30", s: "00", A: "PM" };
  return format.replace(/[YmdHhisA]/g, (token) => sample[token]);
}

export function GeneralSettings() {
  const settings = useOrganizationSettings();
  const { isOwner } = useSession();

  return (
    <div className="grid gap-6">
      <OrganizationCard />
      {settings.isError ? (
        <QueryError error={settings.error} onRetry={() => settings.refetch()} />
      ) : settings.isPending ? (
        <>
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </>
      ) : (
        <>
          <AlertsCard settings={settings.data} />
          <BrandingCard settings={settings.data} />
        </>
      )}
      {isOwner ? <DeleteOrganizationCard /> : null}
    </div>
  );
}

function OrganizationCard() {
  const t = useTranslations("settings.general.organization");
  const tc = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { organization, isAdmin } = useSession();

  const schema = z.object({
    name: z.string().trim().min(1, t("nameRequired")).max(255),
    description: z.string().trim().max(1000),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: organization.name, description: organization.description ?? "" },
  });

  const save = useMutation({
    mutationFn: (values: Values) =>
      api<Envelope<Organization>>(`/organizations/${organization.id}`, {
        method: "PUT",
        body: { name: values.name, description: values.description === "" ? null : values.description },
      }),
    onSuccess: (result) => {
      form.reset({ name: result.data.name, description: result.data.description ?? "" });
      queryClient.invalidateQueries({ queryKey: keys.organization(organization.id) });
      toast.success(t("saved"));
      router.refresh();
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <form onSubmit={form.handleSubmit((values) => save.mutate(values))} noValidate>
      <SettingsCard
        title={t("title")}
        description={t("description")}
        footerNote={isAdmin ? undefined : t("adminOnly")}
        footer={
          isAdmin ? (
            <Button type="submit" size="sm" disabled={save.isPending || !form.formState.isDirty}>
              {tc("actions.save")}
            </Button>
          ) : undefined
        }
      >
        <fieldset disabled={!isAdmin} className="grid gap-5">
          <Field label={t("name")} error={form.formState.errors.name?.message}>
            <Input autoComplete="organization" className="max-w-lg" {...form.register("name")} />
          </Field>
          <Field label={t("about")} description={t("aboutHelp")} error={form.formState.errors.description?.message}>
            <Textarea rows={3} className="max-w-lg" {...form.register("description")} />
          </Field>
        </fieldset>
      </SettingsCard>
    </form>
  );
}

function AlertsCard({ settings }: { settings: OrganizationSettings }) {
  const t = useTranslations("settings.general.alerts");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization, isAdmin } = useSession();

  const schema = z.object({
    timezone: z.string().min(1),
    date_format: z.enum(DATE_FORMATS),
    time_format: z.enum(TIME_FORMATS),
    email: z.boolean(),
  });
  type Values = z.infer<typeof schema>;

  const pick = <T extends readonly string[]>(options: T, value: string, fallback: T[number]): T[number] =>
    (options as readonly string[]).includes(value) ? (value as T[number]) : fallback;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      timezone: settings.timezone,
      date_format: pick(DATE_FORMATS, settings.date_format, "Y-m-d"),
      time_format: pick(TIME_FORMATS, settings.time_format, "H:i:s"),
      email: settings.notification_preferences?.email ?? true,
    },
  });

  const [dateFormat, timeFormat] = useWatch({ control: form.control, name: ["date_format", "time_format"] });

  const save = useMutation({
    mutationFn: (values: Values) =>
      api<Envelope<OrganizationSettings>>(`/organizations/${organization.id}/settings`, {
        method: "PUT",
        body: {
          timezone: values.timezone,
          date_format: values.date_format,
          time_format: values.time_format,
          notification_preferences: { email: values.email },
        },
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(keys.settings(organization.id), result.data);
      // Daily uptime bars are cut at midnight in this time zone.
      queryClient.invalidateQueries({ queryKey: keys.monitors(organization.id) });
      form.reset(form.getValues());
      toast.success(t("saved"));
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <form onSubmit={form.handleSubmit((values) => save.mutate(values))} noValidate>
      <SettingsCard
        title={t("title")}
        description={t("description")}
        footerNote={isAdmin ? undefined : t("adminOnly")}
        footer={
          isAdmin ? (
            <Button type="submit" size="sm" disabled={save.isPending || !form.formState.isDirty}>
              {tc("actions.save")}
            </Button>
          ) : undefined
        }
      >
        <fieldset disabled={!isAdmin} className="grid gap-6">
          <Controller
            control={form.control}
            name="email"
            render={({ field }) => (
              <label className="flex items-start justify-between gap-6 rounded-lg border p-4">
                <span className="grid gap-1">
                  <span className="text-sm font-medium">{t("email")}</span>
                  <span className="text-sm text-muted-foreground">{t("emailHelp")}</span>
                </span>
                <Switch checked={field.value} onCheckedChange={field.onChange} disabled={!isAdmin} />
              </label>
            )}
          />
          <Controller
            control={form.control}
            name="timezone"
            render={({ field }) => (
              <Field label={t("timezone")} description={t("timezoneHelp")} className="max-w-lg">
                <TimezonePicker value={field.value} onChange={field.onChange} disabled={!isAdmin} />
              </Field>
            )}
          />
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-4 md:max-w-lg">
            <Controller
              control={form.control}
              name="date_format"
              render={({ field }) => (
                <Field label={t("dateFormat")}>
                  <Select value={field.value} onValueChange={field.onChange} disabled={!isAdmin}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DATE_FORMATS.map((format) => (
                        <SelectItem key={format} value={format} className="tabular-nums">
                          {phpFormat(format)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="time_format"
              render={({ field }) => (
                <Field label={t("timeFormat")}>
                  <Select value={field.value} onValueChange={field.onChange} disabled={!isAdmin}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_FORMATS.map((format) => (
                        <SelectItem key={format} value={format} className="tabular-nums">
                          {phpFormat(format)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {t.rich("preview", {
              sample: () => (
                <span className="font-medium text-foreground tabular-nums">
                  {phpFormat(`${dateFormat} ${timeFormat}`)}
                </span>
              ),
            })}
          </p>
        </fieldset>
      </SettingsCard>
    </form>
  );
}

function BrandingCard({ settings }: { settings: OrganizationSettings }) {
  const t = useTranslations("settings.general.branding");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization, isAdmin } = useSession();
  const usage = useMonitoringUsage();
  const enabled = settings.feature_flags?.custom_branding === true;
  const included = usage.data?.features.status_page_branding;

  const toggle = useMutation({
    mutationFn: (next: boolean) =>
      api<Envelope<OrganizationSettings>>(`/organizations/${organization.id}/settings`, {
        method: "PUT",
        body: { feature_flags: { custom_branding: next } },
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(keys.settings(organization.id), result.data);
      toast.success(result.data.feature_flags?.custom_branding ? t("enabled") : t("disabled"));
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <SettingsCard
      title={t("title")}
      description={t("description")}
      action={
        <Switch
          checked={enabled}
          onCheckedChange={(next) => toggle.mutate(next)}
          disabled={!isAdmin || toggle.isPending}
          aria-label={t("title")}
        />
      }
      footerNote={included === false ? t("notIncluded") : undefined}
    />
  );
}

function DeleteOrganizationCard() {
  const t = useTranslations("settings.general.delete");
  const tc = useTranslations("common");
  const { organization } = useSession();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  return (
    <>
      <SettingsCard
        tone="destructive"
        title={t("title")}
        description={t("description")}
        footer={
          <Button type="button" variant="destructive" size="sm" onClick={() => setOpen(true)}>
            {t("action")}
          </Button>
        }
      />
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setConfirmation("");
        }}
        title={t("confirmTitle", { name: organization.name })}
        description={t("confirmDescription")}
        confirmLabel={t("action")}
        confirmDisabled={confirmation.trim() !== organization.name}
        onConfirm={async () => {
          try {
            await api(`/organizations/${organization.id}`, { method: "DELETE" });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          // A full load drops every cached query of the deleted organization; the session
          // falls back to another organization, or to onboarding when none is left.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
          window.location.assign("/dashboard");
        }}
      >
        <Field label={t.rich("typeName", { name: () => <strong>{organization.name}</strong> })}>
          <Input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" />
        </Field>
      </ConfirmDialog>
    </>
  );
}
