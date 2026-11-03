"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRightIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useSession } from "@/components/app/session-provider";
import { CopyField } from "@/components/copy-button";
import { Field, FormError } from "@/components/form/field";
import { SettingsCard } from "@/components/settings/settings-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Switch } from "@/components/ui/switch";
import { GROUPS, useEventLabels } from "@/components/webhooks/event-labels";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, Webhook } from "@/lib/api/types";
import { keys, useWebhookEvents } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { compressEvents, expandEvents, groupEvents } from "@/lib/webhook-events";

const HEADER_NAME = /^[A-Za-z0-9-]+$/;

export function WebhookForm({ webhook }: { webhook?: Webhook }) {
  const t = useTranslations("webhooks.form");
  const tc = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const catalogue = useWebhookEvents();
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<Webhook | null>(null);
  const [advanced, setAdvanced] = useState(Boolean(webhook && Object.keys(webhook.headers ?? {}).length > 0));

  const schema = z.object({
    name: z.string().trim().min(1, t("validation.nameRequired")).max(255),
    url: z.url({ protocol: /^https?$/, message: t("validation.urlInvalid") }).max(500),
    events: z.array(z.string()).min(1, t("validation.eventsRequired")),
    is_active: z.boolean(),
    timeout: z.number().int().min(1).max(60),
    retry_limit: z.number().int().min(0).max(10),
    headers: z
      .array(
        z.object({
          name: z.string().trim().regex(HEADER_NAME, t("validation.headerName")),
          value: z
            .string()
            .max(1000)
            .refine((value) => !/[\r\n]/.test(value), t("validation.headerValue")),
        }),
      )
      .max(20),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: webhook?.name ?? "",
      url: webhook?.url ?? "",
      events: webhook?.events ?? ["monitor.*"],
      is_active: webhook?.is_active ?? true,
      timeout: webhook?.timeout ?? 30,
      retry_limit: webhook?.retry_limit ?? 3,
      headers: Object.entries(webhook?.headers ?? {}).map(([name, value]) => ({ name, value })),
    },
  });
  const headers = useFieldArray({ control: form.control, name: "headers" });

  const save = useMutation({
    mutationFn: (values: Values) => {
      const body = {
        ...values,
        headers: Object.fromEntries(values.headers.map((header) => [header.name, header.value])),
      };
      return webhook
        ? api<Envelope<Webhook>>(`/webhooks/${webhook.id}`, { method: "PUT", body })
        : api<Envelope<Webhook>>("/webhooks", { method: "POST", body });
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: keys.webhooks(organization.id) });
      if (webhook) {
        queryClient.setQueryData(keys.webhook(organization.id, webhook.id), result.data);
        form.reset(form.getValues());
        toast.success(t("saved"));
      } else {
        setCreated(result.data);
      }
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422) {
        const fields = error.fieldErrors;
        if (fields.url) {
          const message = fields.url[0] ?? "";
          form.setError("url", {
            message: /private|internal|reserved|public/i.test(message) ? t("validation.urlNotPublic") : message,
          });
        }
        if (fields.events) form.setError("events", { message: fields.events[0] });
        if (fields.name) form.setError("name", { message: fields.name[0] });
        if (!fields.url && !fields.events && !fields.name) setFormError(error.message);
        return;
      }
      toastError(error, tc);
    },
  });

  return (
    <>
      <form
        onSubmit={form.handleSubmit((values) => {
          setFormError(null);
          save.mutate(values);
        })}
        noValidate
      >
        <SettingsCard
          title={webhook ? t("editTitle") : t("createTitle")}
          description={t("description")}
          footer={
            <>
              {!webhook ? (
                <Button type="button" variant="outline" size="sm" onClick={() => router.push("/settings/webhooks")}>
                  {tc("actions.cancel")}
                </Button>
              ) : null}
              <Button type="submit" size="sm" disabled={save.isPending || (webhook && !form.formState.isDirty)}>
                {webhook ? tc("actions.saveChanges") : t("submit")}
              </Button>
            </>
          }
        >
          <div className="grid gap-6">
            <FormError message={formError} />
            <div className="grid gap-5 md:max-w-lg">
              <Field label={t("name")} error={form.formState.errors.name?.message}>
                <Input autoComplete="off" placeholder={t("namePlaceholder")} {...form.register("name")} />
              </Field>
              <Field label={t("url")} description={t("urlHelp")} error={form.formState.errors.url?.message}>
                <Input
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="https://example.com/webhooks/uptime"
                  className="font-mono text-sm"
                  {...form.register("url")}
                />
              </Field>
            </div>

            <Controller
              control={form.control}
              name="events"
              render={({ field }) => (
                <div className="grid gap-3">
                  <div className="grid gap-1">
                    <Label>{t("events")}</Label>
                    <p className="text-sm text-muted-foreground">{t("eventsHelp")}</p>
                  </div>
                  {catalogue.isPending ? (
                    <Skeleton className="h-48 rounded-lg" />
                  ) : (
                    <EventPicker catalogue={catalogue.data ?? []} value={field.value} onChange={field.onChange} />
                  )}
                  {form.formState.errors.events ? (
                    <p className="text-sm text-destructive">{form.formState.errors.events.message}</p>
                  ) : null}
                </div>
              )}
            />

            <Controller
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <label className="flex items-start justify-between gap-6 rounded-lg border p-4">
                  <span className="grid gap-1">
                    <span className="text-sm font-medium">{t("active")}</span>
                    <span className="text-sm text-muted-foreground">{t("activeHelp")}</span>
                  </span>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </label>
              )}
            />

            <div className="grid gap-4">
              <button
                type="button"
                onClick={() => setAdvanced((open) => !open)}
                aria-expanded={advanced}
                className="flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <ChevronRightIcon
                  className={advanced ? "size-4 rotate-90 transition-transform" : "size-4 transition-transform"}
                  aria-hidden="true"
                />
                {t("advanced")}
              </button>
              {advanced ? (
                <div className="grid gap-5 border-l pl-5">
                  <div className="grid gap-5 sm:grid-cols-2 md:max-w-lg">
                    <Field
                      label={t("timeout")}
                      description={t("timeoutHelp")}
                      error={form.formState.errors.timeout ? t("validation.timeout") : undefined}
                    >
                      <Input type="number" min={1} max={60} {...form.register("timeout", { valueAsNumber: true })} />
                    </Field>
                    <Field
                      label={t("retries")}
                      description={t("retriesHelp")}
                      error={form.formState.errors.retry_limit ? t("validation.retries") : undefined}
                    >
                      <Input
                        type="number"
                        min={0}
                        max={10}
                        {...form.register("retry_limit", { valueAsNumber: true })}
                      />
                    </Field>
                  </div>
                  <div className="grid gap-3">
                    <div className="grid gap-1">
                      <Label>{t("headers")}</Label>
                      <p className="text-sm text-muted-foreground">{t("headersHelp")}</p>
                    </div>
                    {headers.fields.map((header, index) => (
                      <div key={header.id} className="grid grid-cols-[1fr_1fr_auto] items-start gap-2 md:max-w-2xl">
                        <Field
                          hideLabel
                          label={t("headerName")}
                          error={form.formState.errors.headers?.[index]?.name?.message}
                        >
                          <Input
                            placeholder="Authorization"
                            autoComplete="off"
                            spellCheck={false}
                            className="font-mono text-sm"
                            {...form.register(`headers.${index}.name`)}
                          />
                        </Field>
                        <Field
                          hideLabel
                          label={t("headerValue")}
                          error={form.formState.errors.headers?.[index]?.value?.message}
                        >
                          <Input
                            placeholder="Bearer …"
                            autoComplete="off"
                            spellCheck={false}
                            className="font-mono text-sm"
                            {...form.register(`headers.${index}.value`)}
                          />
                        </Field>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => headers.remove(index)}
                          aria-label={t("removeHeader")}
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    ))}
                    {headers.fields.length < 20 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-fit"
                        onClick={() => headers.append({ name: "", value: "" })}
                      >
                        <PlusIcon />
                        {t("addHeader")}
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </SettingsCard>
      </form>

      <Dialog
        open={created !== null}
        onOpenChange={(open) => {
          if (!open && created) router.push(`/settings/webhooks/${created.id}`);
        }}
      >
        <DialogContent closeLabel={tc("actions.close")}>
          <DialogHeader>
            <DialogTitle>{t("createdTitle")}</DialogTitle>
            <DialogDescription>{t("createdDescription")}</DialogDescription>
          </DialogHeader>
          {created?.secret ? <CopyField value={created.secret} label={t("copySecret")} /> : null}
          <Alert>
            <AlertTitle>{t("verifyTitle")}</AlertTitle>
            <AlertDescription>{t("verifyDescription")}</AlertDescription>
          </Alert>
          <DialogFooter>
            <Button onClick={() => created && router.push(`/settings/webhooks/${created.id}`)}>{t("done")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Known groups first, in product order; unknown ones after them. */
function groupOrder(group: string): number {
  const index = (GROUPS as readonly string[]).indexOf(group);
  return index === -1 ? GROUPS.length : index;
}

function EventPicker({
  catalogue,
  value,
  onChange,
}: {
  catalogue: string[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const t = useTranslations("webhooks.form");
  const labels = useEventLabels();
  const selected = expandEvents(value, catalogue);
  const update = (next: Set<string>) => onChange(compressEvents(next, catalogue));
  const allState = selected.size === catalogue.length ? true : selected.size > 0 ? "indeterminate" : false;

  return (
    <div className="divide-y rounded-lg border">
      <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
        <Checkbox
          checked={allState}
          onCheckedChange={() => update(allState === true ? new Set() : new Set(catalogue))}
        />
        <span className="text-sm font-medium">{t("allEvents")}</span>
      </label>
      {[...groupEvents(catalogue)]
        .sort(([a], [b]) => groupOrder(a) - groupOrder(b))
        .map(([group, events]) => {
          const count = events.filter((event) => selected.has(event)).length;
          const state = count === events.length ? true : count > 0 ? "indeterminate" : false;

          return (
            <fieldset key={group} className="grid gap-2.5 px-4 py-3">
              <legend className="sr-only">{labels.group(group)}</legend>
              <label className="flex cursor-pointer items-center gap-3">
                <Checkbox
                  checked={state}
                  onCheckedChange={() => {
                    const next = new Set(selected);
                    events.forEach((event) => (state === true ? next.delete(event) : next.add(event)));
                    update(next);
                  }}
                />
                <span className="text-sm font-medium">{labels.group(group)}</span>
              </label>
              <div className="grid gap-2 pl-7 sm:grid-cols-2">
                {events.map((event) => (
                  <label key={event} className="flex cursor-pointer items-center gap-3">
                    <Checkbox
                      checked={selected.has(event)}
                      onCheckedChange={(checked) => {
                        const next = new Set(selected);
                        if (checked) next.add(event);
                        else next.delete(event);
                        update(next);
                      }}
                    />
                    <span className="text-sm">{labels.event(event)}</span>
                    <code className="hidden font-mono text-xs text-muted-foreground lg:inline">{event}</code>
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
    </div>
  );
}
