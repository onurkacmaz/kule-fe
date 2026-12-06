"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EllipsisIcon, ExternalLinkIcon, InfoIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useCan, useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field, FormError } from "@/components/form/field";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { CustomDomainCard } from "@/components/status-pages/custom-domain-card";
import { PageExtrasCard } from "@/components/status-pages/page-extras-card";
import { Section } from "@/components/status-pages/form-section";
import { MonitorPicker } from "@/components/status-pages/monitor-picker";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { hasLocaleChoice } from "@/i18n/config";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { publicHref } from "@/lib/custom-domain";
import type { Envelope, StatusPage } from "@/lib/api/types";
import { keys, useMonitoringUsage, useMonitors, useOrganizationSettings, useStatusPage } from "@/lib/queries";
import { SLUG_PATTERN, slugify } from "@/lib/slug";
import { useOrigin } from "@/hooks/use-origin";
import { toastError } from "@/lib/toast-error";

export function EditStatusPage({ id }: { id: string }) {
  const page = useStatusPage(id);

  if (page.isError) {
    return <QueryError error={page.error} onRetry={() => page.refetch()} />;
  }

  if (page.isPending) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    );
  }

  return <StatusPageForm page={page.data} />;
}

export function StatusPageForm({ page }: { page?: StatusPage }) {
  const t = useTranslations("statusPages");
  const tc = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { organization, isAdmin } = useSession();
  const can = useCan();
  const usage = useMonitoringUsage();
  const settings = useOrganizationSettings();
  const monitors = useMonitors({ per_page: 100 }, { refetchInterval: 0 });
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [slugEdited, setSlugEdited] = useState(Boolean(page));
  const editing = Boolean(page);
  const canManage = can("status-pages.manage");
  const origin = useOrigin();

  const brandingAllowed = usage.data?.features.status_page_branding ?? false;
  const brandingFlagOn = settings.data?.feature_flags?.custom_branding === true;
  const quota = usage.data?.status_pages;
  const quotaReached = !editing && quota !== undefined && quota.limit >= 0 && quota.current >= quota.limit;

  const schema = z.object({
    title: z.string().trim().min(1, t("form.validation.titleRequired")).max(255),
    slug: z.string().regex(SLUG_PATTERN, t("form.validation.slugInvalid")).max(60),
    description: z.string().max(2000),
    is_public: z.boolean(),
    language: z.enum(["organization", "en", "tr"]),
    monitor_ids: z.array(z.string()).max(100),
    groups: z.record(z.string(), z.string()),
    protect: z.boolean(),
    password: z.string().max(100),
    logo_url: z.union([z.literal(""), z.url({ protocol: /^https$/, message: t("form.validation.logoInvalid") })]),
    accent_color: z.union([z.literal(""), z.string().regex(/^#[0-9a-fA-F]{6}$/, t("form.validation.colorInvalid"))]),
  });

  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: page?.title ?? "",
      slug: page?.slug ?? "",
      description: page?.description ?? "",
      is_public: page?.is_public ?? true,
      language: page?.language ?? "organization",
      monitor_ids: page?.monitors.map((monitor) => monitor.id) ?? [],
      groups: Object.fromEntries((page?.monitors ?? []).map((monitor) => [monitor.id, monitor.group ?? ""])),
      protect: page?.is_private ?? false,
      password: "",
      logo_url: page?.branding.logo_url ?? "",
      accent_color: page?.branding.accent_color ?? "",
    },
  });

  const slug = useWatch({ control: form.control, name: "slug" });
  const protect = useWatch({ control: form.control, name: "protect" });
  const monitorIds = useWatch({ control: form.control, name: "monitor_ids" });
  const privateAllowed = usage.data?.features.status_page_private ?? false;
  const accent = useWatch({ control: form.control, name: "accent_color" });

  const save = useMutation({
    mutationFn: (values: Values) => {
      const body: Record<string, unknown> = {
        title: values.title,
        slug: values.slug,
        description: values.description.trim() === "" ? null : values.description,
        is_public: values.is_public,
        language: values.language === "organization" ? null : values.language,
      };

      // Consecutive monitors with the same group name are shown under one heading.
      if (values.monitor_ids.some((id) => (values.groups[id] ?? "").trim() !== "")) {
        const groups: { name: string | null; monitor_ids: string[] }[] = [];
        for (const id of values.monitor_ids) {
          const name = (values.groups[id] ?? "").trim() || null;
          const last = groups.at(-1);
          if (last && last.name === name) last.monitor_ids.push(id);
          else groups.push({ name, monitor_ids: [id] });
        }
        body.groups = groups;
      } else {
        body.monitor_ids = values.monitor_ids;
      }

      if (!values.protect && page?.is_private) body.password = null;
      if (values.protect && values.password !== "") body.password = values.password;

      if (brandingAllowed) {
        body.branding = {
          logo_url: values.logo_url === "" ? null : values.logo_url,
          accent_color: values.accent_color === "" ? null : values.accent_color,
        };
      }

      return page
        ? api<Envelope<StatusPage>>(`/status-pages/${page.id}`, { method: "PUT", body })
        : api<Envelope<StatusPage>>("/status-pages", { method: "POST", body });
    },
    onSuccess: async (result) => {
      toast.success(editing ? t("form.saved") : t("form.created"));
      await queryClient.invalidateQueries({ queryKey: keys.statusPages(organization.id) });
      await queryClient.invalidateQueries({ queryKey: keys.usage(organization.id) });
      if (!editing) router.push(`/status-pages/${result.data.id}`);
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        setFormError(tc("errors.generic"));
        return;
      }
      if (error.status === 402) {
        setFormError(error.message);
        return;
      }
      if (error.status === 429 && error.upgradeRequired) {
        setFormError(t("form.limitReached", { limit: quota?.limit ?? 0 }));
        return;
      }
      if (error.status === 422) {
        const fields = error.fieldErrors;
        let placed = false;

        if (fields.slug) {
          form.setError("slug", {
            type: "server",
            message: /taken/i.test(fields.slug[0] ?? "") ? t("form.validation.slugTaken") : fields.slug[0],
          });
          placed = true;
        }
        for (const [field, messages] of Object.entries(fields)) {
          if (field === "slug") continue;
          const name = (
            field.startsWith("branding.") ? field.replace("branding.", "") : field.split(".")[0]
          ) as keyof Values;
          if (name in form.getValues()) {
            form.setError(name, { type: "server", message: messages[0] });
            placed = true;
          }
        }
        if (!placed) setFormError(error.message);
        return;
      }
      setFormError(error.status === 403 ? tc("errors.forbidden") : tc("errors.generic"));
    },
  });

  const remove = useMutation({
    mutationFn: () => api(`/status-pages/${page?.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success(t("form.deleted"));
      router.replace("/status-pages");
      await queryClient.invalidateQueries({ queryKey: keys.statusPages(organization.id) });
      await queryClient.invalidateQueries({ queryKey: keys.usage(organization.id) });
    },
    onError: (error) => toastError(error, tc),
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    save.mutate(values);
  });

  const { errors } = form.formState;
  const titleField = form.register("title");

  return (
    <>
      <PageHeader
        back={{ href: "/status-pages", label: t("title") }}
        title={editing ? page!.title : t("form.createTitle")}
        actions={
          editing ? (
            <>
              {page!.is_public ? (
                <Button variant="outline" asChild>
                  <a href={publicHref(page!)} target="_blank" rel="noreferrer">
                    <ExternalLinkIcon />
                    {t("open")}
                  </a>
                </Button>
              ) : null}
              {canManage ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" aria-label={tc("actions.more")}>
                      <EllipsisIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
                      <Trash2Icon />
                      {t("form.delete")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </>
          ) : null
        }
      />

      {quotaReached ? (
        <Alert className="mb-6">
          <TriangleAlertIcon />
          <AlertTitle>{t("form.limitReached", { limit: quota?.limit ?? 0 })}</AlertTitle>
          {isAdmin ? (
            <AlertDescription>
              <Button asChild size="sm" className="mt-2">
                <Link href="/plans">{tc("actions.upgrade")}</Link>
              </Button>
            </AlertDescription>
          ) : null}
        </Alert>
      ) : null}

      <form onSubmit={onSubmit} noValidate>
        <fieldset disabled={!canManage || quotaReached || save.isPending} className="grid gap-6">
          <Card>
            <CardContent className="grid gap-8">
              <FormError message={formError} />

              <Section title={t("form.general")}>
                <Field label={t("form.title")} error={errors.title?.message}>
                  <Input
                    placeholder={t("form.titlePlaceholder")}
                    autoFocus={!editing}
                    {...titleField}
                    onChange={(event) => {
                      void titleField.onChange(event);
                      if (!slugEdited) form.setValue("slug", slugify(event.target.value));
                    }}
                  />
                </Field>
                <Field
                  label={t("form.slug")}
                  error={errors.slug?.message}
                  description={
                    <span className="break-all">
                      {origin}/status/<span className="font-medium text-foreground">{slug || "…"}</span>
                    </span>
                  }
                >
                  <Input
                    className="font-mono text-sm"
                    spellCheck={false}
                    {...form.register("slug", { onChange: () => setSlugEdited(true) })}
                  />
                </Field>
                <Field label={t("form.descriptionLabel")} error={errors.description?.message}>
                  <Textarea rows={2} placeholder={t("form.descriptionPlaceholder")} {...form.register("description")} />
                </Field>
                {/* Hidden while there is one language; a saved language stays as it is. */}
                {hasLocaleChoice ? (
                  <Field label={t("form.language")} description={t("form.languageHelp")}>
                    <Controller
                      control={form.control}
                      name="language"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full sm:w-1/2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="organization">{t("form.languageOrganization")}</SelectItem>
                            <SelectItem value="en">English</SelectItem>
                            <SelectItem value="tr">Türkçe</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                ) : null}
                <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
                  <div className="grid gap-1">
                    <Label htmlFor="is-public">{t("form.publicLabel")}</Label>
                    <p className="text-sm text-muted-foreground">{t("form.publicHelp")}</p>
                  </div>
                  <Controller
                    control={form.control}
                    name="is_public"
                    render={({ field }) => (
                      <Switch id="is-public" checked={field.value} onCheckedChange={field.onChange} />
                    )}
                  />
                </div>
              </Section>

              <Separator />

              <Section title={t("form.monitors")} description={t("form.monitorsHelp")}>
                {monitors.data ? (
                  <Controller
                    control={form.control}
                    name="monitor_ids"
                    render={({ field }) => (
                      <MonitorPicker monitors={monitors.data.data} value={field.value} onChange={field.onChange} />
                    )}
                  />
                ) : (
                  <Skeleton className="h-24" />
                )}
              </Section>

              <Section title={t("form.groups")} description={t("form.groupsHelp")}>
                <Controller
                  control={form.control}
                  name="groups"
                  render={({ field }) => (
                    <GroupNames
                      monitorIds={monitorIds}
                      names={Object.fromEntries(
                        (monitors.data?.data ?? []).map((monitor) => [monitor.id, monitor.name]),
                      )}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </Section>

              <Separator />

              <Section title={t("form.password")} description={t("form.passwordHelp")}>
                {!privateAllowed && !page?.is_private ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant="secondary">Pro</Badge>
                    {t("form.passwordNeedsPro")}
                  </div>
                ) : (
                  <div className="grid gap-3">
                    <Controller
                      control={form.control}
                      name="protect"
                      render={({ field }) => (
                        <label className="flex items-center gap-2 text-sm">
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                          {t("form.protect")}
                        </label>
                      )}
                    />
                    {protect ? (
                      <Input
                        type="password"
                        autoComplete="new-password"
                        aria-label={t("form.password")}
                        placeholder={page?.is_private ? t("form.passwordKept") : t("form.passwordPlaceholder")}
                        className="sm:max-w-xs"
                        {...form.register("password")}
                      />
                    ) : null}
                  </div>
                )}
              </Section>

              <Separator />

              <Section title={t("form.branding")} description={t("form.brandingHelp")}>
                {!brandingAllowed ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant="secondary">Pro</Badge>
                    {t("form.brandingNeedsPro")}
                  </div>
                ) : !brandingFlagOn && settings.data ? (
                  <Alert>
                    <InfoIcon />
                    <AlertDescription>{t("form.brandingFlagOff")}</AlertDescription>
                  </Alert>
                ) : null}
                <fieldset
                  disabled={!brandingAllowed}
                  className="grid gap-5 disabled:opacity-60 sm:grid-cols-[1fr_12rem]"
                >
                  <Field label={t("form.logoUrl")} error={errors.logo_url?.message} description={t("form.logoUrlHelp")}>
                    <Input
                      type="url"
                      placeholder="https://"
                      className="font-mono text-sm"
                      {...form.register("logo_url")}
                    />
                  </Field>
                  <Field label={t("form.accentColor")} error={errors.accent_color?.message}>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        aria-label={t("form.accentColor")}
                        value={/^#[0-9a-fA-F]{6}$/.test(accent) ? accent : "#2563eb"}
                        onChange={(event) => form.setValue("accent_color", event.target.value, { shouldDirty: true })}
                        className="h-9 w-10 shrink-0 cursor-pointer rounded-md border bg-transparent p-1"
                      />
                      <Input placeholder="#2563eb" className="font-mono text-sm" {...form.register("accent_color")} />
                    </div>
                  </Field>
                </fieldset>
              </Section>
            </CardContent>
          </Card>

          {canManage ? (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => router.push("/status-pages")}>
                {tc("actions.cancel")}
              </Button>
              <Button type="submit">
                {save.isPending
                  ? editing
                    ? t("form.saving")
                    : t("form.creating")
                  : editing
                    ? t("form.save")
                    : t("form.create")}
              </Button>
            </div>
          ) : null}
        </fieldset>
      </form>

      {page ? (
        <div className="mt-6">
          <CustomDomainCard page={page} />
        </div>
      ) : null}

      {page ? (
        <div className="mt-6">
          <PageExtrasCard page={page} />
        </div>
      ) : null}

      {page ? (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={t("form.deleteTitle", { title: page.title })}
          description={t("form.deleteDescription")}
          confirmLabel={t("form.delete")}
          onConfirm={() => remove.mutateAsync()}
        />
      ) : null}
    </>
  );
}

/** A group name for each monitor of the page; consecutive monitors with the same name share a heading. */
function GroupNames({
  monitorIds,
  names,
  value,
  onChange,
}: {
  monitorIds: string[];
  names: Record<string, string>;
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
}) {
  const t = useTranslations("statusPages.form");
  const existing = [...new Set(Object.values(value).filter(Boolean))];

  if (monitorIds.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("groupsEmpty")}</p>;
  }

  return (
    <div className="grid gap-2">
      <datalist id="status-page-groups">
        {existing.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {monitorIds.map((id) => (
        <div key={id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-3">
          <span className="truncate text-sm">{names[id] ?? id}</span>
          <Input
            list="status-page-groups"
            aria-label={t("groupOf", { monitor: names[id] ?? id })}
            placeholder={t("groupPlaceholder")}
            value={value[id] ?? ""}
            onChange={(event) => onChange({ ...value, [id]: event.target.value })}
          />
        </div>
      ))}
    </div>
  );
}
