"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AppWindowIcon,
  ActivityIcon,
  GlobeIcon,
  HeartPulseIcon,
  ListOrderedIcon,
  MailIcon,
  NetworkIcon,
  RadarIcon,
  RadioIcon,
  ServerIcon,
  TriangleAlertIcon,
  WebhookIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { type Control, Controller, type FieldValues, type Path, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useSession } from "@/components/app/session-provider";
import {
  BrowserStepsEditor,
  browserStepsBody,
  initialBrowserSteps,
  MAX_BROWSER_STEPS,
  type BrowserStepValue,
} from "@/components/monitors/browser-steps";
import { Field, FormError } from "@/components/form/field";
import { type ApiFlowStep, ApiFlowStepsEditor, emptyApiFlowStep } from "@/components/monitors/api-flow-steps";
import {
  initialRequestOptions,
  type RequestOptions,
  RequestOptionsEditor,
  requestOptionsBody,
} from "@/components/monitors/request-options";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { ApiFlowStepConfig, Envelope, Monitor, MonitorType } from "@/lib/api/types";
import { isIpOrCidr } from "@/lib/ip";
import { splitList } from "@/lib/lists";
import {
  keys,
  useEscalationPolicies,
  useMonitor,
  useMonitoringUsage,
  useMonitors,
  useNotificationChannels,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

const HTTP_INTERVALS = [30, 60, 120, 300, 600, 900, 1800, 3600, 21600, 43200, 86400];
const HEARTBEAT_INTERVALS = [60, 300, 600, 900, 1800, 3600, 7200, 21600, 43200, 86400];
const BROWSER_INTERVALS = [300, 600, 900, 1800, 3600, 21600, 43200, 86400];
const GRACE_PERIODS = [0, 60, 300, 600, 1800, 3600, 7200];
const MAX_DURATIONS = [60, 300, 600, 1800, 3600, 7200, 21600, 86400];
const TIMEOUTS = [5, 10, 15, 20, 30];
const BROWSER_TIMEOUTS = [15, 30, 60];
const THRESHOLDS = [1, 2, 3, 4, 5, 10];
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "OPTIONS"] as const;
const DNS_RECORD_TYPES = ["A", "AAAA", "CNAME", "MX", "TXT", "NS"] as const;
const SMTP_SECURITIES = ["none", "starttls", "tls"] as const;
const INBOUND_PROVIDERS = ["sentry", "grafana", "datadog", "generic"] as const;
const HOST_TYPES = ["tcp", "dns", "ping", "smtp", "udp", "grpc"] as const;
const PORT_TYPES = ["tcp", "smtp", "udp", "grpc"] as const;
const SLO_TARGETS = ["99", "99.5", "99.9", "99.95", "99.99"];
const DEGRADED_THRESHOLDS = [500, 1000, 2000, 3000, 5000, 10000];
const CERTIFICATE_ALERT_DAYS = [7, 14, 21, 30];
const DOMAIN_ALERT_DAYS = [14, 30, 60, 90];

function apiFlowStepFromConfig(step: ApiFlowStepConfig): ApiFlowStep {
  return {
    name: step.name,
    method: step.method,
    url: step.url,
    headers: step.headers ?? {},
    body: step.body ?? "",
    expected_status: step.expected_status === null ? "" : String(step.expected_status),
    extract: step.extract ?? [],
    assertions: step.assertions ?? [],
    follow_redirects: step.follow_redirects ?? false,
  };
}

function apiFlowStepToConfig(step: ApiFlowStep): ApiFlowStepConfig {
  return {
    name: step.name.trim(),
    method: step.method,
    url: step.url.trim(),
    headers: step.headers,
    body: step.body === "" ? null : step.body,
    expected_status: step.expected_status === "" ? null : Number(step.expected_status),
    extract: step.extract,
    assertions: step.assertions,
    follow_redirects: step.follow_redirects,
  };
}

function useSecondsLabel() {
  const t = useTranslations("monitors.form");

  return (seconds: number) => {
    if (seconds >= 3600 && seconds % 3600 === 0) return t("hours", { count: seconds / 3600 });
    if (seconds >= 60 && seconds % 60 === 0) return t("minutes", { count: seconds / 60 });
    return t("seconds", { count: seconds });
  };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 md:grid-cols-[14rem_1fr] md:gap-10">
      <h2 className="text-sm font-medium">{title}</h2>
      <div className="grid gap-5">{children}</div>
    </section>
  );
}

function TypeOption({
  selected,
  disabled,
  onSelect,
  icon: Icon,
  title,
  description,
  badge,
}: {
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  icon: typeof ActivityIcon;
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex gap-3 rounded-lg border p-4 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
        selected ? "border-primary bg-primary/[0.03] ring-1 ring-primary" : "hover:bg-muted/50",
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="grid gap-1">
        <span className="flex items-center gap-2 text-sm font-medium">
          {title}
          {badge ? <Badge variant="secondary">{badge}</Badge> : null}
        </span>
        <span className="text-sm text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}

export function EditMonitor({ id }: { id: string }) {
  const monitor = useMonitor(id);

  if (monitor.isError) {
    return <QueryError error={monitor.error} onRetry={() => monitor.refetch()} />;
  }

  if (monitor.isPending) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  return <MonitorForm monitor={monitor.data} />;
}

export function MonitorForm({ monitor }: { monitor?: Monitor }) {
  const t = useTranslations("monitors");
  const tc = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { organization, isAdmin } = useSession();
  const usage = useMonitoringUsage();
  const secondsLabel = useSecondsLabel();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = Boolean(monitor);

  const minInterval = usage.data?.min_interval_seconds ?? 300;
  const regions = usage.data?.regions ?? [];
  const heartbeatAllowed = usage.data?.features.heartbeat_monitors ?? false;
  const browserAllowed = usage.data?.features.browser_checks ?? false;
  const multiStepAllowed = usage.data?.features.multi_step_checks ?? false;
  const pingAvailable = usage.data?.ping_available ?? false;
  const browserAvailable = usage.data?.browser_available ?? false;
  const availableTypes = usage.data?.available_types;
  const typeAvailable = (value: MonitorType) => !availableTypes || availableTypes.includes(value);
  const quota = usage.data?.monitors;
  const browserQuota = usage.data?.browser_monitors;
  const quotaReached = !editing && quota !== undefined && quota.limit >= 0 && quota.current >= quota.limit;

  const schema = z
    .object({
      type: z.enum([
        "http",
        "api_flow",
        "heartbeat",
        "tcp",
        "dns",
        "ping",
        "smtp",
        "udp",
        "grpc",
        "inbound",
        "browser",
      ]),
      inbound_provider: z.enum(INBOUND_PROVIDERS),
      inbound_secret: z.string().trim().max(255),
      host: z.string().trim(),
      port: z.string().trim(),
      smtp_security: z.enum(SMTP_SECURITIES),
      udp_payload: z.string().trim().max(512),
      udp_expect: z.string().trim().max(512),
      grpc_service: z.string().trim().max(255),
      grpc_tls: z.boolean(),
      dns_record_type: z.enum(DNS_RECORD_TYPES),
      dns_expected_value: z.string().trim().max(255),
      name: z.string().trim().min(1, t("form.validation.nameRequired")).max(255),
      url: z.string().trim(),
      method: z.enum(METHODS),
      expected_status: z.string().trim(),
      keyword: z.string().max(255),
      interval_seconds: z.number().int(),
      timeout_seconds: z.number().int().min(1).max(60),
      failure_threshold: z.number().int().min(1).max(10),
      heartbeat_grace_seconds: z.number().int().min(0).max(86400),
      allowed_ips: z.string(),
      notification_channel_ids: z.array(z.string()),
      escalation_policy_id: z.string(),
      parent_monitor_id: z.string(),
      slowdown_alerts: z.boolean(),
      heartbeat_max_duration_seconds: z.number().int().nullable(),
      tags: z.string().max(400),
      slo_target: z.string(),
      regions: z.array(z.string()),
      request: z.custom<RequestOptions>(),
      browser_steps: z.array(z.custom<BrowserStepValue>()),
      steps: z.array(z.custom<ApiFlowStep>()).min(1).max(10),
      degraded_threshold_ms: z.number().int().nullable(),
      certificate_alert_days: z.number().int().nullable(),
      domain_alert_days: z.number().int().nullable(),
    })
    .superRefine((values, context) => {
      if (values.type === "http") {
        let valid = false;
        try {
          const parsed = new URL(values.url);
          valid = ["http:", "https:"].includes(parsed.protocol) && parsed.hostname !== "";
        } catch {
          valid = false;
        }
        if (!valid) {
          context.addIssue({ code: "custom", path: ["url"], message: t("form.validation.urlInvalid") });
        }
        if (values.expected_status !== "") {
          const status = Number(values.expected_status);
          if (!Number.isInteger(status) || status < 100 || status > 599) {
            context.addIssue({ code: "custom", path: ["expected_status"], message: t("form.validation.statusRange") });
          }
        }
      }
      if (values.type === "api_flow") {
        values.steps.forEach((step, index) => {
          let valid = false;
          try {
            const parsed = new URL(step.url);
            valid = ["http:", "https:"].includes(parsed.protocol) && parsed.hostname !== "";
          } catch {
            valid = false;
          }
          if (!valid) {
            context.addIssue({
              code: "custom",
              path: ["steps", index, "url"],
              message: t("form.validation.urlInvalid"),
            });
          }
          if (step.expected_status !== "") {
            const status = Number(step.expected_status);
            if (!Number.isInteger(status) || status < 100 || status > 599) {
              context.addIssue({
                code: "custom",
                path: ["steps", index, "expected_status"],
                message: t("form.validation.statusRange"),
              });
            }
          }
        });
      }
      if ((HOST_TYPES as readonly string[]).includes(values.type) && values.host === "") {
        context.addIssue({ code: "custom", path: ["host"], message: t("form.validation.hostRequired") });
      }
      if ((PORT_TYPES as readonly string[]).includes(values.type)) {
        const port = Number(values.port);
        if (!Number.isInteger(port) || port < 1 || port > 65535) {
          context.addIssue({ code: "custom", path: ["port"], message: t("form.validation.portRange") });
        }
      }
      if (values.type === "smtp") {
        const port = Number(values.port);
        const securePort = values.smtp_security === "tls" ? 465 : 587;
        if (port !== securePort && port !== 25) {
          context.addIssue({
            code: "custom",
            path: ["port"],
            message: t("form.validation.smtpPort", { port: securePort }),
          });
        }
      }
      if (values.type === "udp") {
        for (const [field, value] of [
          ["udp_payload", values.udp_payload],
          ["udp_expect", values.udp_expect],
        ] as const) {
          if (value !== "" && !/^(?:[0-9a-fA-F]{2})*$/.test(value)) {
            context.addIssue({ code: "custom", path: [field], message: t("form.validation.hexInvalid") });
          }
        }
      }
      if (values.type === "browser") {
        if (values.browser_steps.length === 0) {
          context.addIssue({
            code: "custom",
            path: ["browser_steps"],
            message: t("form.validation.stepsRequired"),
          });
        }

        if (values.browser_steps.length > MAX_BROWSER_STEPS) {
          context.addIssue({
            code: "custom",
            path: ["browser_steps"],
            message: t("form.validation.stepsTooMany", { max: MAX_BROWSER_STEPS }),
          });
        }

        // A goto must start somewhere; each type needs its own fields. A
        // secret fill left empty keeps the value that is already saved.
        if (values.browser_steps[0]?.type !== "goto") {
          context.addIssue({
            code: "custom",
            path: ["browser_steps"],
            message: t("form.validation.stepsStartWithGoto"),
          });
        }

        values.browser_steps.forEach((step, index) => {
          const required = (field: keyof BrowserStepValue, message: string) => {
            if (String(step[field] ?? "").trim() === "") {
              context.addIssue({ code: "custom", path: ["browser_steps", index, field], message });
            }
          };

          if (step.type === "goto" || step.type === "expect_url") {
            required("url", t("form.validation.stepUrlRequired"));
          }
          if (step.type === "click" || step.type === "fill") {
            required("selector", t("form.validation.stepSelectorRequired"));
          }
          if (step.type === "fill" && !step.secret) {
            required("value", t("form.validation.stepValueRequired"));
          }
          if (step.type === "press") {
            required("key", t("form.validation.stepKeyRequired"));
          }
          if (step.type === "wait_for_text" || step.type === "expect_text") {
            required("text", t("form.validation.stepTextRequired"));
          }
        });
      }
      for (const entry of values.allowed_ips.split(/\s+/).filter(Boolean)) {
        if (!isIpOrCidr(entry)) {
          context.addIssue({
            code: "custom",
            path: ["allowed_ips"],
            message: t("form.validation.ipInvalid", { value: entry }),
          });
          break;
        }
      }
    });

  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: monitor?.type ?? "http",
      name: monitor?.name ?? "",
      url: monitor?.url ?? "",
      host:
        monitor?.tcp?.host ??
        monitor?.dns?.host ??
        monitor?.ping?.host ??
        monitor?.smtp?.host ??
        monitor?.udp?.host ??
        monitor?.grpc?.host ??
        "",
      port: monitor?.tcp?.port
        ? String(monitor.tcp.port)
        : monitor?.smtp?.port
          ? String(monitor.smtp.port)
          : monitor?.udp?.port
            ? String(monitor.udp.port)
            : monitor?.grpc?.port
              ? String(monitor.grpc.port)
              : "",
      smtp_security: monitor?.smtp?.security ?? "starttls",
      udp_payload: monitor?.udp?.payload ?? "",
      udp_expect: monitor?.udp?.expect ?? "",
      grpc_service: monitor?.grpc?.service ?? "",
      grpc_tls: monitor?.grpc?.tls ?? true,
      dns_record_type: monitor?.dns?.record_type ?? "A",
      dns_expected_value: monitor?.dns?.expected_value ?? "",
      method: monitor?.method ?? "GET",
      expected_status: monitor?.expected_status ? String(monitor.expected_status) : "",
      keyword: monitor?.keyword ?? "",
      interval_seconds: monitor?.interval_seconds ?? 300,
      timeout_seconds: monitor?.timeout_seconds ?? 10,
      failure_threshold: monitor?.failure_threshold ?? 2,
      heartbeat_grace_seconds: monitor?.heartbeat?.grace_seconds ?? 300,
      inbound_provider: monitor?.inbound?.provider ?? "generic",
      inbound_secret: "",
      allowed_ips: monitor?.heartbeat?.allowed_ips.join("\n") ?? monitor?.inbound?.allowed_ips.join("\n") ?? "",
      notification_channel_ids: monitor?.notification_channel_ids ?? [],
      escalation_policy_id: monitor?.escalation_policy_id ?? "none",
      parent_monitor_id: monitor?.parent_monitor_id ?? "none",
      slowdown_alerts: monitor?.slowdown_alerts ?? false,
      heartbeat_max_duration_seconds: monitor?.heartbeat?.max_duration_seconds ?? null,
      tags: (monitor?.tags ?? []).join(", "),
      slo_target: monitor?.slo_target ? String(monitor.slo_target) : "none",
      regions: monitor?.regions ?? [],
      request: initialRequestOptions(monitor),
      browser_steps: initialBrowserSteps(monitor),
      steps: monitor?.steps?.map(apiFlowStepFromConfig) ?? [emptyApiFlowStep()],
      degraded_threshold_ms: monitor?.degraded_threshold_ms ?? null,
      certificate_alert_days: monitor ? (monitor.certificate?.alert_days ?? null) : 14,
      domain_alert_days: monitor?.domain?.alert_days ?? null,
    },
  });

  const type = useWatch({ control: form.control, name: "type" }) as MonitorType;
  const isInbound = type === "inbound";
  const TYPE_TITLES: Record<MonitorType, string> = {
    http: t("form.typeHttp"),
    api_flow: t("form.typeApiFlow"),
    heartbeat: t("form.typeHeartbeat"),
    tcp: t("form.typeTcp"),
    dns: t("form.typeDns"),
    ping: t("form.typePing"),
    smtp: t("form.typeSmtp"),
    udp: t("form.typeUdp"),
    grpc: t("form.typeGrpc"),
    browser: t("form.typeBrowser"),
    inbound: t("form.typeInbound"),
  };
  const url = useWatch({ control: form.control, name: "url" });
  const method = useWatch({ control: form.control, name: "method" });
  const [requestErrors, setRequestErrors] = useState<Record<string, string>>({});
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const isHttps = type === "http" && url.trim().toLowerCase().startsWith("https://");
  const intervals = (
    type === "heartbeat" ? HEARTBEAT_INTERVALS : type === "browser" ? BROWSER_INTERVALS : HTTP_INTERVALS
  ).filter((seconds) => seconds >= minInterval || seconds === monitor?.interval_seconds);
  const timeouts = type === "browser" ? BROWSER_TIMEOUTS : TIMEOUTS;

  const save = useMutation({
    mutationFn: (values: Values) => {
      const body: Record<string, unknown> = {
        name: values.name,
        interval_seconds: values.interval_seconds,
        failure_threshold: values.failure_threshold,
        notification_channel_ids: values.notification_channel_ids,
        escalation_policy_id: values.escalation_policy_id === "none" ? null : values.escalation_policy_id,
        parent_monitor_id: values.parent_monitor_id === "none" ? null : values.parent_monitor_id,
        tags: splitList(values.tags),
        slo_target: values.slo_target === "none" ? null : Number(values.slo_target),
      };

      if (values.type !== "heartbeat" && values.type !== "inbound") {
        body.slowdown_alerts = values.slowdown_alerts;
      }

      if (values.type !== "heartbeat" && values.type !== "inbound" && regions.length > 1) {
        body.regions = values.regions.length === 0 || values.regions.length === regions.length ? null : values.regions;
      }

      if (values.type === "api_flow") {
        Object.assign(body, {
          steps: values.steps.map(apiFlowStepToConfig),
          timeout_seconds: values.timeout_seconds,
          degraded_threshold_ms: values.degraded_threshold_ms,
        });
      } else if (values.type === "http") {
        Object.assign(body, {
          url: values.url,
          method: values.method,
          expected_status: values.expected_status === "" ? null : Number(values.expected_status),
          keyword: values.keyword.trim() === "" ? null : values.keyword,
          ...requestOptionsBody(values.request, values.method),
          timeout_seconds: values.timeout_seconds,
          degraded_threshold_ms: values.degraded_threshold_ms,
          certificate_alert_days: values.certificate_alert_days,
          domain_alert_days: values.domain_alert_days,
        });
      } else if (values.type === "tcp") {
        Object.assign(body, { host: values.host, port: Number(values.port), timeout_seconds: values.timeout_seconds });
      } else if (values.type === "smtp") {
        Object.assign(body, {
          host: values.host,
          port: Number(values.port),
          smtp_security: values.smtp_security,
          timeout_seconds: values.timeout_seconds,
        });
      } else if (values.type === "udp") {
        Object.assign(body, {
          host: values.host,
          port: Number(values.port),
          udp_payload: values.udp_payload === "" ? null : values.udp_payload,
          udp_expect: values.udp_expect === "" ? null : values.udp_expect,
          timeout_seconds: values.timeout_seconds,
        });
      } else if (values.type === "grpc") {
        Object.assign(body, {
          host: values.host,
          port: Number(values.port),
          grpc_service: values.grpc_service === "" ? null : values.grpc_service,
          grpc_tls: values.grpc_tls,
          timeout_seconds: values.timeout_seconds,
        });
      } else if (values.type === "ping") {
        Object.assign(body, { host: values.host, timeout_seconds: values.timeout_seconds });
      } else if (values.type === "dns") {
        Object.assign(body, {
          host: values.host,
          dns_record_type: values.dns_record_type,
          dns_expected_value: values.dns_expected_value === "" ? null : values.dns_expected_value,
          timeout_seconds: values.timeout_seconds,
        });
      } else if (values.type === "browser") {
        Object.assign(body, {
          browser_steps: browserStepsBody(values.browser_steps),
          timeout_seconds: values.timeout_seconds,
        });
      } else if (values.type === "heartbeat") {
        Object.assign(body, {
          heartbeat_grace_seconds: values.heartbeat_grace_seconds,
          heartbeat_max_duration_seconds: values.heartbeat_max_duration_seconds,
          allowed_ips: values.allowed_ips.split(/\s+/).filter(Boolean),
        });
      } else {
        Object.assign(body, {
          inbound_provider: values.inbound_provider,
          allowed_ips: values.allowed_ips.split(/\s+/).filter(Boolean),
          failure_threshold: 1,
        });
        // The secret is write-only: an empty field keeps the saved one.
        if (values.inbound_secret !== "") body.inbound_secret = values.inbound_secret;
      }

      return monitor
        ? api<Envelope<Monitor>>(`/monitors/${monitor.id}`, { method: "PUT", body })
        : api<Envelope<Monitor>>("/monitors", { method: "POST", body: { ...body, type: values.type } });
    },
    onSuccess: async (result) => {
      toast.success(editing ? t("form.saved") : t("form.created"));
      await queryClient.invalidateQueries({ queryKey: keys.monitors(organization.id) });
      await queryClient.invalidateQueries({ queryKey: keys.usage(organization.id) });
      router.push(`/monitors/${result.data.id}`);
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        setFormError(tc("errors.generic"));
        return;
      }

      if (error.status === 402) {
        setFormError(type === "browser" ? t("form.browserNeedsPro") : t("form.heartbeatNeedsPro"));
        return;
      }
      if (error.status === 429 && error.upgradeRequired) {
        const limit = type === "browser" && browserQuota !== undefined ? browserQuota.limit : (quota?.limit ?? 0);

        setFormError(type === "browser" ? t("form.browserLimitReached", { limit }) : t("form.limitReached", { limit }));
        return;
      }
      if (error.status === 422) {
        const fields = error.fieldErrors;
        let placed = false;

        const nested: Record<string, string> = {};
        for (const [field, messages] of Object.entries(fields)) {
          if (/^(request_|assertions)/.test(field)) {
            nested[field.startsWith("request_auth") ? "request_auth" : field] = messages[0] ?? "";
            placed = true;
          }
        }
        setRequestErrors(nested);

        const steps: Record<string, string> = {};
        for (const [field, messages] of Object.entries(fields)) {
          if (/^browser_steps\./.test(field)) {
            steps[field] = messages[0] ?? "";
            placed = true;
          }
        }
        setStepErrors(steps);

        for (const [field, messages] of Object.entries(fields)) {
          const name = field.split(".")[0] as keyof Values;

          if (name === "browser_steps") {
            // The list itself (too many steps, none at all): shown at the top.
            if (field === "browser_steps") {
              setFormError(messages[0] ?? error.message);
            }

            // The per-step errors already sit in stepErrors.
            placed = true;
            continue;
          }

          if (!(name in form.getValues())) continue;

          const message =
            name === "url" && /public/i.test(messages[0] ?? "")
              ? t("form.validation.urlNotPublic")
              : name === "interval_seconds"
                ? t("form.validation.intervalTooShort", { min: secondsLabel(minInterval) })
                : messages[0];
          form.setError(name, { type: "server", message }, { shouldFocus: !placed });
          placed = true;
        }

        if (!placed) setFormError(error.message);
        return;
      }

      setFormError(
        error.status === 403
          ? type === "api_flow"
            ? t("form.multiStepNeedsPro")
            : tc("errors.forbidden")
          : tc("errors.generic"),
      );
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    save.mutate(values);
  });

  const { errors } = form.formState;
  const back = monitor
    ? { href: `/monitors/${monitor.id}`, label: monitor.name }
    : { href: "/monitors", label: t("title") };

  return (
    <>
      <PageHeader
        back={back}
        title={editing ? t("form.editTitle") : t("form.createTitle")}
        description={editing ? undefined : t("form.createDescription")}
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
        <fieldset disabled={quotaReached || save.isPending} className="grid gap-6">
          <Card>
            <CardContent className="grid gap-8">
              <FormError message={formError} />

              {!editing ? (
                <>
                  <Section title={t("form.typeLabel")}>
                    <div role="radiogroup" aria-label={t("form.typeLabel")} className="grid gap-3 sm:grid-cols-2">
                      <TypeOption
                        selected={type === "http"}
                        onSelect={() => form.setValue("type", "http")}
                        icon={ActivityIcon}
                        title={t("form.typeHttp")}
                        description={t("form.typeHttpDescription")}
                      />
                      <TypeOption
                        selected={type === "api_flow"}
                        disabled={!multiStepAllowed}
                        onSelect={() => form.setValue("type", "api_flow")}
                        icon={ListOrderedIcon}
                        title={t("form.typeApiFlow")}
                        description={multiStepAllowed ? t("form.typeApiFlowDescription") : t("form.multiStepNeedsPro")}
                        badge={multiStepAllowed ? undefined : t("form.proFeature")}
                      />
                      <TypeOption
                        selected={type === "heartbeat"}
                        disabled={!heartbeatAllowed}
                        onSelect={() => {
                          form.setValue("type", "heartbeat");
                          if (form.getValues("interval_seconds") < 3600) form.setValue("interval_seconds", 3600);
                        }}
                        icon={HeartPulseIcon}
                        title={t("form.typeHeartbeat")}
                        description={
                          heartbeatAllowed ? t("form.typeHeartbeatDescription") : t("form.heartbeatNeedsPro")
                        }
                        badge={heartbeatAllowed ? undefined : t("form.proFeature")}
                      />
                      <TypeOption
                        selected={type === "tcp"}
                        onSelect={() => form.setValue("type", "tcp")}
                        icon={NetworkIcon}
                        title={t("form.typeTcp")}
                        description={t("form.typeTcpDescription")}
                      />
                      <TypeOption
                        selected={type === "dns"}
                        onSelect={() => form.setValue("type", "dns")}
                        icon={GlobeIcon}
                        title={t("form.typeDns")}
                        description={t("form.typeDnsDescription")}
                      />
                      <TypeOption
                        selected={type === "ping"}
                        disabled={!pingAvailable || !typeAvailable("ping")}
                        onSelect={() => form.setValue("type", "ping")}
                        icon={RadarIcon}
                        title={t("form.typePing")}
                        description={pingAvailable ? t("form.typePingDescription") : t("form.typePingUnavailable")}
                      />
                      <TypeOption
                        selected={type === "smtp"}
                        disabled={!typeAvailable("smtp")}
                        onSelect={() => form.setValue("type", "smtp")}
                        icon={MailIcon}
                        title={t("form.typeSmtp")}
                        description={t("form.typeSmtpDescription")}
                      />
                      <TypeOption
                        selected={type === "udp"}
                        disabled={!typeAvailable("udp")}
                        onSelect={() => form.setValue("type", "udp")}
                        icon={RadioIcon}
                        title={t("form.typeUdp")}
                        description={t("form.typeUdpDescription")}
                      />
                      <TypeOption
                        selected={type === "grpc"}
                        disabled={!typeAvailable("grpc")}
                        onSelect={() => form.setValue("type", "grpc")}
                        icon={ServerIcon}
                        title={t("form.typeGrpc")}
                        description={t("form.typeGrpcDescription")}
                      />
                      {browserAvailable && typeAvailable("browser") ? (
                        <TypeOption
                          selected={type === "browser"}
                          disabled={!browserAllowed}
                          onSelect={() => {
                            form.setValue("type", "browser");
                            if (!BROWSER_TIMEOUTS.includes(form.getValues("timeout_seconds"))) {
                              form.setValue("timeout_seconds", 60);
                            }
                            if (form.getValues("interval_seconds") < 300) {
                              form.setValue("interval_seconds", 300);
                            }
                          }}
                          icon={AppWindowIcon}
                          title={t("form.typeBrowser")}
                          description={browserAllowed ? t("form.typeBrowserDescription") : t("form.browserNeedsPro")}
                          badge={!browserAllowed ? t("form.proFeature") : undefined}
                        />
                      ) : null}
                      <TypeOption
                        selected={isInbound}
                        onSelect={() => {
                          form.setValue("type", "inbound");
                          form.setValue("failure_threshold", 1);
                        }}
                        icon={WebhookIcon}
                        title={t("form.typeInbound")}
                        description={t("form.typeInboundDescription")}
                      />
                    </div>
                  </Section>
                  <Separator />
                </>
              ) : null}

              <Section title={TYPE_TITLES[type]}>
                <Field label={t("form.name")} error={errors.name?.message}>
                  <Input placeholder={t("form.namePlaceholder")} autoFocus={!editing} {...form.register("name")} />
                </Field>
                <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
                  <Field label={t("form.tags")} description={t("form.tagsHelp")} error={errors.tags?.message}>
                    <Input placeholder="production, api" {...form.register("tags")} />
                  </Field>
                  <Field label={t("form.slo")} description={t("form.sloHelp")}>
                    <Controller
                      control={form.control}
                      name="slo_target"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">{t("form.expiryOff")}</SelectItem>
                            {[...new Set([...SLO_TARGETS, ...(field.value === "none" ? [] : [field.value])])].map(
                              (target) => (
                                <SelectItem key={target} value={target}>
                                  {target}%
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                </div>

                {type === "api_flow" ? (
                  <Controller
                    control={form.control}
                    name="steps"
                    render={({ field }) => (
                      <>
                        <ApiFlowStepsEditor value={field.value} onChange={field.onChange} />
                        {errors.steps ? (
                          <FormError message={errors.steps.message ?? t("form.apiFlow.validation")} />
                        ) : null}
                      </>
                    )}
                  />
                ) : null}

                {(HOST_TYPES as readonly string[]).includes(type) ? (
                  <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
                    <Field
                      label={t("form.host")}
                      error={errors.host?.message}
                      description={t(type === "dns" ? "form.hostHelpDns" : "form.hostHelpTcp")}
                    >
                      <Input
                        placeholder={type === "dns" ? "example.com" : "db.example.com"}
                        className="font-mono text-sm"
                        {...form.register("host")}
                      />
                    </Field>
                    {type === "tcp" || type === "smtp" || type === "udp" || type === "grpc" ? (
                      <Field label={t("form.port")} error={errors.port?.message}>
                        <Input inputMode="numeric" placeholder="5432" {...form.register("port")} />
                      </Field>
                    ) : null}
                    {type === "dns" ? (
                      <Field label={t("form.recordType")}>
                        <Controller
                          control={form.control}
                          name="dns_record_type"
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {DNS_RECORD_TYPES.map((record) => (
                                  <SelectItem key={record} value={record}>
                                    {record}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </Field>
                    ) : null}
                    {type === "dns" ? (
                      <Field
                        label={t("form.expectedValue")}
                        description={t("form.expectedValueHelp")}
                        className="sm:col-span-2"
                      >
                        <Input className="font-mono text-sm" {...form.register("dns_expected_value")} />
                      </Field>
                    ) : null}
                  </div>
                ) : null}

                {type === "smtp" ? (
                  <Field label={t("form.connectionSecurity")}>
                    <Controller
                      control={form.control}
                      name="smtp_security"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue>{field.value === "starttls" ? t("form.starttls") : undefined}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">{t("form.starttlsOff")}</SelectItem>
                            <SelectItem value="starttls">{t("form.starttlsUpgrade")}</SelectItem>
                            <SelectItem value="tls">{t("form.implicitTls")}</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                ) : null}

                {type === "udp" ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field
                      label={t("form.udpPayload")}
                      description={t("form.hexHelp")}
                      error={errors.udp_payload?.message}
                    >
                      <Input className="font-mono text-sm" {...form.register("udp_payload")} />
                    </Field>
                    <Field
                      label={t("form.udpExpect")}
                      description={t("form.hexHelp")}
                      error={errors.udp_expect?.message}
                    >
                      <Input className="font-mono text-sm" {...form.register("udp_expect")} />
                    </Field>
                  </div>
                ) : null}

                {type === "grpc" ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label={t("form.grpcService")} description={t("form.grpcServiceHelp")}>
                      <Input className="font-mono text-sm" {...form.register("grpc_service")} />
                    </Field>
                    <Field label={t("form.useTls")} className="flex items-center gap-3">
                      <Controller
                        control={form.control}
                        name="grpc_tls"
                        render={({ field }) => <Checkbox checked={field.value} onCheckedChange={field.onChange} />}
                      />
                    </Field>
                  </div>
                ) : null}

                {isInbound ? (
                  <>
                    <Field label={t("form.provider")} description={t("form.providerHelp")}>
                      <Controller
                        control={form.control}
                        name="inbound_provider"
                        render={({ field }) => (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger aria-label={t("form.provider")} className="w-full sm:w-1/2">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {INBOUND_PROVIDERS.map((provider) => (
                                <SelectItem key={provider} value={provider}>
                                  {t(`form.providerOptions.${provider}`)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </Field>
                    <Field
                      label={t("form.secret")}
                      description={monitor?.inbound?.secret_set ? t("form.secretSaved") : t("form.secretHelp")}
                      error={errors.inbound_secret?.message}
                    >
                      <Input
                        type="password"
                        autoComplete="off"
                        placeholder="••••••••"
                        {...form.register("inbound_secret")}
                      />
                    </Field>
                  </>
                ) : null}

                {type === "http" ? (
                  <>
                    <Field label={t("form.url")} error={errors.url?.message} description={t("form.urlHelp")}>
                      <Input
                        type="url"
                        inputMode="url"
                        placeholder={t("form.urlPlaceholder")}
                        className="font-mono text-sm"
                        {...form.register("url")}
                      />
                    </Field>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label={t("form.method")}>
                        <Controller
                          control={form.control}
                          name="method"
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {METHODS.map((method) => (
                                  <SelectItem key={method} value={method}>
                                    {method}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </Field>
                      <Field
                        label={t("form.expectedStatus")}
                        error={errors.expected_status?.message}
                        description={t("form.expectedStatusHelp")}
                      >
                        <Input inputMode="numeric" placeholder="200" {...form.register("expected_status")} />
                      </Field>
                    </div>
                    <Field
                      label={t("form.keyword")}
                      error={errors.keyword?.message}
                      description={t("form.keywordHelp")}
                    >
                      <Input {...form.register("keyword")} />
                    </Field>
                    <Controller
                      control={form.control}
                      name="request"
                      render={({ field }) => (
                        <RequestOptionsEditor
                          value={field.value}
                          onChange={field.onChange}
                          method={method}
                          savedAuth={Boolean(
                            monitor?.request_auth && monitor.request_auth.type === field.value.authType,
                          )}
                          errors={requestErrors}
                        />
                      )}
                    />
                  </>
                ) : null}

                {type === "browser" ? (
                  <>
                    <Controller
                      control={form.control}
                      name="browser_steps"
                      render={({ field }) => (
                        <BrowserStepsEditor value={field.value} onChange={field.onChange} errors={stepErrors} />
                      )}
                    />
                    {errors.browser_steps?.message ? (
                      <p className="text-sm text-destructive">{errors.browser_steps.message}</p>
                    ) : null}
                  </>
                ) : null}
              </Section>

              <Separator />

              <Section title={t("form.advanced")}>
                {type !== "inbound" ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field
                      label={type !== "heartbeat" ? t("form.interval") : t("form.heartbeatInterval")}
                      error={errors.interval_seconds?.message}
                      description={
                        type !== "heartbeat"
                          ? t("form.intervalHelp", { min: secondsLabel(minInterval) })
                          : t("form.heartbeatIntervalHelp")
                      }
                    >
                      <Controller
                        control={form.control}
                        name="interval_seconds"
                        render={({ field }) => (
                          <Select value={String(field.value)} onValueChange={(value) => field.onChange(Number(value))}>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {intervals.map((seconds) => (
                                <SelectItem key={seconds} value={String(seconds)}>
                                  {secondsLabel(seconds)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </Field>

                    {type !== "heartbeat" ? (
                      <Field label={t("form.timeout")}>
                        <Controller
                          control={form.control}
                          name="timeout_seconds"
                          render={({ field }) => (
                            <Select
                              value={String(field.value)}
                              onValueChange={(value) => field.onChange(Number(value))}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {timeouts.map((seconds) => (
                                  <SelectItem key={seconds} value={String(seconds)}>
                                    {secondsLabel(seconds)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </Field>
                    ) : (
                      <Field label={t("form.grace")} description={t("form.graceHelp")}>
                        <Controller
                          control={form.control}
                          name="heartbeat_grace_seconds"
                          render={({ field }) => (
                            <Select
                              value={String(field.value)}
                              onValueChange={(value) => field.onChange(Number(value))}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {GRACE_PERIODS.map((seconds) => (
                                  <SelectItem key={seconds} value={String(seconds)}>
                                    {secondsLabel(seconds)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </Field>
                    )}
                  </div>
                ) : null}

                <Field label={t("form.failureThreshold")} description={t("form.failureThresholdHelp")}>
                  <Controller
                    control={form.control}
                    name="failure_threshold"
                    render={({ field }) => (
                      <Select value={String(field.value)} onValueChange={(value) => field.onChange(Number(value))}>
                        <SelectTrigger className="w-full sm:w-1/2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {THRESHOLDS.map((count) => (
                            <SelectItem key={count} value={String(count)}>
                              {t("form.checks", { count })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>

                {type === "http" || type === "api_flow" ? (
                  <Field label={t("form.degradedThreshold")} description={t("form.degradedThresholdHelp")}>
                    <Controller
                      control={form.control}
                      name="degraded_threshold_ms"
                      render={({ field }) => (
                        <Select
                          value={field.value === null ? "off" : String(field.value)}
                          onValueChange={(value) => field.onChange(value === "off" ? null : Number(value))}
                        >
                          <SelectTrigger className="w-full sm:w-1/2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="off">{t("form.expiryOff")}</SelectItem>
                            {[...new Set([...DEGRADED_THRESHOLDS, ...(field.value === null ? [] : [field.value])])]
                              .sort((a, b) => a - b)
                              .map((ms) => (
                                <SelectItem key={ms} value={String(ms)}>
                                  {t("form.slowerThan", { ms })}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                ) : null}

                {type !== "heartbeat" && !isInbound ? (
                  <Controller
                    control={form.control}
                    name="slowdown_alerts"
                    render={({ field }) => (
                      <label className="flex items-start gap-3">
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked === true)}
                          className="mt-0.5"
                        />
                        <span className="grid gap-1">
                          <span className="text-sm font-medium">{t("form.slowdownAlerts")}</span>
                          <span className="text-sm text-muted-foreground">{t("form.slowdownAlertsHelp")}</span>
                        </span>
                      </label>
                    )}
                  />
                ) : null}

                {type === "heartbeat" ? (
                  <Field label={t("form.maxDuration")} description={t("form.maxDurationHelp")}>
                    <Controller
                      control={form.control}
                      name="heartbeat_max_duration_seconds"
                      render={({ field }) => (
                        <Select
                          value={field.value === null ? "off" : String(field.value)}
                          onValueChange={(value) => field.onChange(value === "off" ? null : Number(value))}
                        >
                          <SelectTrigger className="w-full sm:w-1/2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="off">{t("form.expiryOff")}</SelectItem>
                            {[...new Set([...MAX_DURATIONS, ...(field.value === null ? [] : [field.value])])]
                              .sort((a, b) => a - b)
                              .map((seconds) => (
                                <SelectItem key={seconds} value={String(seconds)}>
                                  {secondsLabel(seconds)}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                ) : null}

                {type === "heartbeat" || isInbound ? (
                  <Field
                    label={t("form.allowedIps")}
                    error={errors.allowed_ips?.message}
                    description={t("form.allowedIpsHelp")}
                  >
                    <Textarea
                      rows={3}
                      spellCheck={false}
                      className="font-mono text-sm"
                      placeholder="203.0.113.10&#10;10.0.0.0/8"
                      {...form.register("allowed_ips")}
                    />
                  </Field>
                ) : null}
              </Section>

              {isHttps ? (
                <>
                  <Separator />
                  <Section title={t("form.expirations")}>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <ExpirySelect
                        control={form.control}
                        name="certificate_alert_days"
                        label={t("form.certificateAlert")}
                        description={t("form.certificateAlertHelp")}
                        options={CERTIFICATE_ALERT_DAYS}
                      />
                      <ExpirySelect
                        control={form.control}
                        name="domain_alert_days"
                        label={t("form.domainAlert")}
                        description={t("form.domainAlertHelp")}
                        options={DOMAIN_ALERT_DAYS}
                      />
                    </div>
                  </Section>
                </>
              ) : null}

              {type !== "heartbeat" && !isInbound && regions.length > 1 ? (
                <>
                  <Separator />
                  <Section title={t("form.regions")}>
                    <Controller
                      control={form.control}
                      name="regions"
                      render={({ field }) => (
                        <div className="grid gap-3">
                          <p className="text-sm text-muted-foreground">{t("form.regionsHelp")}</p>
                          <div className="grid gap-2 rounded-lg border p-4 sm:grid-cols-2">
                            {regions.map((region) => {
                              const all = field.value.length === 0;
                              const checked = all || field.value.includes(region.id);

                              return (
                                <label key={region.id} className="flex cursor-pointer items-center gap-3">
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(next) => {
                                      const current = all ? regions.map((item) => item.id) : field.value;
                                      const updated = next
                                        ? [...current, region.id]
                                        : current.filter((id) => id !== region.id);
                                      if (updated.length > 0) field.onChange(updated);
                                    }}
                                  />
                                  <span className="text-sm">{region.name}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    />
                  </Section>
                </>
              ) : null}

              <Separator />

              <Section title={t("form.notifications")}>
                <Controller
                  control={form.control}
                  name="notification_channel_ids"
                  render={({ field }) => <ChannelPicker value={field.value} onChange={field.onChange} />}
                />
                <Controller
                  control={form.control}
                  name="escalation_policy_id"
                  render={({ field }) => <PolicyPicker value={field.value} onChange={field.onChange} />}
                />
                <Controller
                  control={form.control}
                  name="parent_monitor_id"
                  render={({ field }) => (
                    <ParentPicker
                      value={field.value}
                      onChange={field.onChange}
                      monitorId={monitor?.id}
                      error={errors.parent_monitor_id?.message}
                    />
                  )}
                />
              </Section>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.push(back.href)}>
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
        </fieldset>
      </form>
    </>
  );
}

/** The channels a monitor's alerts go to; none picked means the organization's default channels. */
function ChannelPicker({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const t = useTranslations("monitors.form");
  const tn = useTranslations("notificationChannels");
  const channels = useNotificationChannels();

  if (channels.isPending) {
    return <Skeleton className="h-24 rounded-lg" />;
  }

  const list = channels.data ?? [];
  const defaults = list.filter((channel) => channel.is_default && channel.is_enabled);

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">{t("notificationsHelp")}</p>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("noChannels")}{" "}
          <Link href="/settings/notifications" className="font-medium text-foreground underline underline-offset-4">
            {t("addChannel")}
          </Link>
        </p>
      ) : (
        <>
          <div className="grid gap-2 rounded-lg border p-4 sm:grid-cols-2">
            {list.map((channel) => (
              <label key={channel.id} className="flex cursor-pointer items-center gap-3">
                <Checkbox
                  checked={value.includes(channel.id)}
                  onCheckedChange={(checked) =>
                    onChange(checked ? [...value, channel.id] : value.filter((id) => id !== channel.id))
                  }
                />
                <span className="min-w-0 truncate text-sm">{channel.name}</span>
                <span className="text-xs text-muted-foreground">{tn(`types.${channel.type}.name`)}</span>
              </label>
            ))}
          </div>
          {value.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {defaults.length > 0
                ? t("usesDefaults", { channels: defaults.map((channel) => channel.name).join(", ") })
                : t("noDefaults")}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

function ExpirySelect<T extends FieldValues>({
  control,
  name,
  label,
  description,
  options,
}: {
  control: Control<T>;
  name: Path<T>;
  label: string;
  description: string;
  options: number[];
}) {
  const t = useTranslations("monitors.form");

  return (
    <Field label={label} description={description}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select
            value={field.value === null ? "off" : String(field.value)}
            onValueChange={(value) => field.onChange(value === "off" ? null : Number(value))}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="off">{t("expiryOff")}</SelectItem>
              {[...new Set([...options, ...(field.value === null ? [] : [field.value as number])])]
                .sort((a, b) => a - b)
                .map((days) => (
                  <SelectItem key={days} value={String(days)}>
                    {t("daysBefore", { count: days })}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        )}
      />
    </Field>
  );
}

/** The monitor this one depends on: while it is down, this monitor's outages alert nobody. */
function ParentPicker({
  value,
  onChange,
  monitorId,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  monitorId?: string;
  error?: string;
}) {
  const t = useTranslations("monitors.form");
  const monitors = useMonitors({ per_page: 100 }, { refetchInterval: 0 });
  const options = (monitors.data?.data ?? []).filter((candidate) => candidate.id !== monitorId);

  if (!options.length && value === "none") return null;

  return (
    <Field label={t("parentMonitor")} description={t("parentMonitorHelp")} error={error}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full sm:w-1/2">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">{t("noParent")}</SelectItem>
          {options.map((candidate) => (
            <SelectItem key={candidate.id} value={candidate.id}>
              {candidate.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function PolicyPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useTranslations("monitors.form");
  const policies = useEscalationPolicies();

  if (!policies.data?.length && value === "none") return null;

  return (
    <Field label={t("escalationPolicy")} description={t("escalationPolicyHelp")}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full sm:w-1/2">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">{t("noEscalation")}</SelectItem>
          {(policies.data ?? []).map((policy) => (
            <SelectItem key={policy.id} value={policy.id}>
              {policy.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
