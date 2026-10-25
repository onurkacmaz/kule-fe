"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { Field, FormError } from "@/components/form/field";
import {
  ALERT_KIND_KEYS,
  ALERT_KINDS,
  CHANNEL_TYPES,
  channelType,
  type ChannelField,
} from "@/components/notification-channels/channel-types";
import { SettingsCard } from "@/components/settings/settings-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { AlertKind, Envelope, NotificationChannel, NotificationChannelType } from "@/lib/api/types";
import { splitList } from "@/lib/lists";
import { keys, useMonitoringUsage } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

interface Values {
  type: NotificationChannelType;
  name: string;
  config: Record<string, string>;
  allEvents: boolean;
  events: AlertKind[];
  is_default: boolean;
  is_enabled: boolean;
  quiet: boolean;
  quiet_start: string;
  quiet_end: string;
}

function initialConfig(channel: NotificationChannel | undefined, type: NotificationChannelType) {
  const config: Record<string, string> = {};

  for (const field of channelType(type).fields) {
    const value = channel?.config[field.key];
    // Credentials come back masked: they are only typed in again to replace them.
    config[field.key] =
      field.kind === "secret"
        ? ""
        : Array.isArray(value)
          ? value.join("\n")
          : (value ?? (field.kind === "select" ? (field.options?.[0] ?? "") : ""));
  }

  return config;
}

export function ChannelForm({ channel }: { channel?: NotificationChannel }) {
  const t = useTranslations("notificationChannels");
  const tc = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const usage = useMonitoringUsage();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = Boolean(channel);
  const advancedAllowed = usage.data?.features.advanced_alert_channels ?? false;

  const form = useForm<Values>({
    defaultValues: {
      type: channel?.type ?? "slack",
      name: channel?.name ?? "",
      config: initialConfig(channel, channel?.type ?? "slack"),
      allEvents: channel ? channel.events === null : true,
      events: channel?.events ?? ["monitor.down", "monitor.up"],
      is_default: channel?.is_default ?? true,
      is_enabled: channel?.is_enabled ?? true,
      quiet: Boolean(channel?.quiet_hours),
      quiet_start: channel?.quiet_hours?.start ?? "22:00",
      quiet_end: channel?.quiet_hours?.end ?? "08:00",
    },
  });

  const type = useWatch({ control: form.control, name: "type" });
  const allEvents = useWatch({ control: form.control, name: "allEvents" });
  const quiet = useWatch({ control: form.control, name: "quiet" });
  const definition = channelType(type);

  const validate = (values: Values): boolean => {
    let valid = true;
    const fail = (name: Parameters<typeof form.setError>[0], message: string) => {
      form.setError(name, { type: "validate", message }, { shouldFocus: valid });
      valid = false;
    };

    if (values.name.trim() === "") fail("name", t("form.validation.nameRequired"));

    for (const field of definition.fields) {
      const value = (values.config[field.key] ?? "").trim();
      const required = field.kind !== "secret" || !editing;

      if (value === "") {
        if (required) fail(`config.${field.key}`, t("form.validation.required"));
        continue;
      }
      if (field.key === "webhook_url" && !/^https:\/\/[^\s/]+\/\S*$/.test(value)) {
        fail(`config.${field.key}`, t("form.validation.httpsUrl"));
      }
      if (field.kind === "list" && splitList(value).length === 0) {
        fail(`config.${field.key}`, t("form.validation.required"));
      }
    }

    if (!values.allEvents && values.events.length === 0) fail("events", t("form.validation.eventsRequired"));
    if (values.quiet && values.quiet_start === values.quiet_end) fail("quiet_end", t("form.validation.quietHours"));

    return valid;
  };

  const save = useMutation({
    mutationFn: (values: Values) => {
      const config: Record<string, string | string[]> = {};

      for (const field of definition.fields) {
        const value = (values.config[field.key] ?? "").trim();
        if (field.kind === "secret" && value === "") continue;
        config[field.key] = field.kind === "list" ? splitList(value) : value;
      }

      const body = {
        name: values.name.trim(),
        config,
        events: values.allEvents ? null : values.events,
        is_default: values.is_default,
        is_enabled: values.is_enabled,
        // The organization's time zone applies when it is left out.
        quiet_hours: values.quiet
          ? {
              start: values.quiet_start,
              end: values.quiet_end,
              ...(channel?.quiet_hours?.timezone ? { timezone: channel.quiet_hours.timezone } : {}),
            }
          : null,
      };

      return channel
        ? api<Envelope<NotificationChannel>>(`/notification-channels/${channel.id}`, { method: "PUT", body })
        : api<Envelope<NotificationChannel>>("/notification-channels", {
            method: "POST",
            body: { ...body, type: values.type },
          });
    },
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: keys.notificationChannels(organization.id) });
      await queryClient.invalidateQueries({ queryKey: keys.usage(organization.id) });

      if (channel) {
        queryClient.setQueryData(keys.notificationChannel(organization.id, channel.id), result.data);
        form.reset({ ...form.getValues(), config: initialConfig(result.data, result.data.type) });
        toast.success(t("form.saved"));
      } else {
        toast.success(t("form.created"));
        router.push(`/settings/notifications/${result.data.id}`);
      }
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        setFormError(tc("errors.generic"));
        return;
      }
      if (error.status === 402) {
        setFormError(t("form.needsPro"));
        return;
      }
      if (error.status === 429 && error.upgradeRequired) {
        setFormError(t("form.limitReached"));
        return;
      }
      if (error.status === 422) {
        let placed = false;

        for (const [key, messages] of Object.entries(error.fieldErrors)) {
          const [root, sub] = key.split(".");
          const name =
            root === "config" && sub ? (`config.${sub}` as const) : root === "quiet_hours" ? `quiet_${sub}` : root;
          if (!["name", "events", "quiet_start", "quiet_end"].includes(name) && !name.startsWith("config.")) continue;

          form.setError(name as Parameters<typeof form.setError>[0], { type: "server", message: messages[0] });
          placed = true;
        }

        if (!placed) setFormError(error.message);
        return;
      }

      toastError(error, tc);
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    if (validate(values)) save.mutate(values);
  });

  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate>
      <SettingsCard
        title={editing ? t("form.editTitle") : t("form.createTitle")}
        description={t("form.description")}
        footer={
          <>
            {!editing ? (
              <Button type="button" variant="outline" size="sm" onClick={() => router.push("/settings/notifications")}>
                {tc("actions.cancel")}
              </Button>
            ) : null}
            <Button type="submit" size="sm" disabled={save.isPending || (editing && !form.formState.isDirty)}>
              {editing ? tc("actions.saveChanges") : t("form.submit")}
            </Button>
          </>
        }
      >
        <fieldset disabled={save.isPending} className="grid gap-6">
          <FormError message={formError} />

          {!editing ? (
            <div className="grid gap-3">
              <Label>{t("form.type")}</Label>
              <div role="radiogroup" aria-label={t("form.type")} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {CHANNEL_TYPES.map((option) => {
                  const Icon = option.icon;
                  const locked = option.advanced && !advancedAllowed;
                  const selected = type === option.type;

                  return (
                    <button
                      key={option.type}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={locked}
                      onClick={() => {
                        form.setValue("type", option.type);
                        form.setValue("config", initialConfig(undefined, option.type));
                        form.clearErrors("config");
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border p-3 text-left text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
                        selected ? "border-primary bg-primary/[0.03] ring-1 ring-primary" : "hover:bg-muted/50",
                      )}
                    >
                      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="flex-1 font-medium">{t(`types.${option.type}.name`)}</span>
                      {locked ? <Badge variant="secondary">{t("form.pro")}</Badge> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="grid gap-5 md:max-w-lg">
            <Field label={t("form.name")} error={errors.name?.message}>
              <Input autoComplete="off" placeholder={t(`types.${type}.namePlaceholder`)} {...form.register("name")} />
            </Field>

            <p className="text-sm text-muted-foreground">{t(`types.${type}.help`)}</p>

            {definition.fields.map((field) => (
              <ConfigField
                key={`${type}-${field.key}`}
                field={field}
                masked={channel ? channel.config[field.key] : undefined}
                error={errors.config?.[field.key]?.message}
                control={form.control}
                register={form.register}
              />
            ))}
          </div>

          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>{t("form.events")}</Label>
              <p className="text-sm text-muted-foreground">{t("form.eventsHelp")}</p>
            </div>
            <div className="divide-y rounded-lg border">
              <Controller
                control={form.control}
                name="allEvents"
                render={({ field }) => (
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
                    <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
                    <span className="text-sm font-medium">{t("form.allEvents")}</span>
                  </label>
                )}
              />
              {!allEvents ? (
                <Controller
                  control={form.control}
                  name="events"
                  render={({ field }) => (
                    <div className="grid gap-2.5 px-4 py-3 sm:grid-cols-2">
                      {ALERT_KINDS.map((kind) => (
                        <label key={kind} className="flex cursor-pointer items-center gap-3">
                          <Checkbox
                            checked={field.value.includes(kind)}
                            onCheckedChange={(checked) =>
                              field.onChange(
                                checked
                                  ? ALERT_KINDS.filter((item) => item === kind || field.value.includes(item))
                                  : field.value.filter((item) => item !== kind),
                              )
                            }
                          />
                          <span className="text-sm">{t(`events.${ALERT_KIND_KEYS[kind]}`)}</span>
                        </label>
                      ))}
                    </div>
                  )}
                />
              ) : null}
            </div>
            {errors.events ? <p className="text-sm text-destructive">{errors.events.message}</p> : null}
          </div>

          <Controller
            control={form.control}
            name="is_default"
            render={({ field }) => (
              <label className="flex items-start justify-between gap-6 rounded-lg border p-4">
                <span className="grid gap-1">
                  <span className="text-sm font-medium">{t("form.default")}</span>
                  <span className="text-sm text-muted-foreground">{t("form.defaultHelp")}</span>
                </span>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </label>
            )}
          />

          <div className="grid gap-4 rounded-lg border p-4">
            <Controller
              control={form.control}
              name="quiet"
              render={({ field }) => (
                <label className="flex items-start justify-between gap-6">
                  <span className="grid gap-1">
                    <span className="text-sm font-medium">{t("form.quietHours")}</span>
                    <span className="text-sm text-muted-foreground">{t("form.quietHoursHelp")}</span>
                  </span>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </label>
              )}
            />
            {quiet ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("form.quietFrom")} error={errors.quiet_start?.message}>
                  <Input type="time" {...form.register("quiet_start")} />
                </Field>
                <Field label={t("form.quietUntil")} error={errors.quiet_end?.message}>
                  <Input type="time" {...form.register("quiet_end")} />
                </Field>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  {t("form.quietTimezone", {
                    timezone: channel?.quiet_hours?.timezone ?? t("form.organizationTimezone"),
                  })}
                </p>
              </div>
            ) : null}
          </div>

          {editing ? (
            <Controller
              control={form.control}
              name="is_enabled"
              render={({ field }) => (
                <label className="flex items-start justify-between gap-6 rounded-lg border p-4">
                  <span className="grid gap-1">
                    <span className="text-sm font-medium">{t("form.enabled")}</span>
                    <span className="text-sm text-muted-foreground">{t("form.enabledHelp")}</span>
                  </span>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </label>
              )}
            />
          ) : null}
        </fieldset>
      </SettingsCard>
    </form>
  );
}

function ConfigField({
  field,
  masked,
  error,
  control,
  register,
}: {
  field: ChannelField;
  masked: string | string[] | undefined;
  error: string | undefined;
  control: ReturnType<typeof useForm<Values>>["control"];
  register: ReturnType<typeof useForm<Values>>["register"];
}) {
  const t = useTranslations("notificationChannels");
  const name = `config.${field.key}` as const;
  const label = t(`fields.${field.key}.label`);
  const description =
    field.kind === "secret" && typeof masked === "string" && masked !== ""
      ? t("form.secretKept")
      : t(`fields.${field.key}.help`);

  if (field.kind === "select") {
    return (
      <Field label={label} description={description} error={error}>
        <Controller
          control={control}
          name={name}
          render={({ field: control }) => (
            <Select value={control.value} onValueChange={control.onChange}>
              <SelectTrigger className="w-full sm:w-1/2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option) => (
                  <SelectItem key={option} value={option}>
                    {t(`fields.region.options.${option}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </Field>
    );
  }

  if (field.kind === "list") {
    return (
      <Field label={label} description={description} error={error}>
        <Textarea
          rows={3}
          spellCheck={false}
          placeholder={field.placeholder}
          className={cn(field.mono && "font-mono text-sm")}
          {...register(name)}
        />
      </Field>
    );
  }

  return (
    <Field label={label} description={description} error={error}>
      <Input
        type={field.kind === "secret" ? "password" : "text"}
        autoComplete="off"
        spellCheck={false}
        placeholder={
          field.kind === "secret" && typeof masked === "string" && masked !== "" ? masked : field.placeholder
        }
        className={cn(field.mono && "font-mono text-sm")}
        {...register(name)}
      />
    </Field>
  );
}
