"use client";

import { useFormatter, useTranslations } from "next-intl";

import { CopyField } from "@/components/copy-button";
import { InboundSetupSteps } from "@/components/monitors/inbound-setup-steps";
import { RelativeTime } from "@/components/relative-time";
import { useDuration, useInterval } from "@/hooks/use-duration";
import type { ExpirationInfo, Monitor } from "@/lib/api/types";
import { cn } from "@/lib/utils";

function Expiration({ info, source }: { info: ExpirationInfo; source: string | null }) {
  const t = useTranslations("monitors.detail");
  const format = useFormatter();

  if (info.alert_days === null && info.expires_at === null) return <>{t("expiryOff")}</>;
  if (info.error) return <span className="text-down">{info.error}</span>;
  if (!info.expires_at || info.days_left === null) return <>{t("expiryNotChecked")}</>;

  const soon = info.alert_days !== null && info.days_left <= info.alert_days;

  return (
    <span className={cn(soon && "font-medium text-down")}>
      {info.days_left < 0 ? t("expired") : t("expiresIn", { count: info.days_left })}
      {" · "}
      {format.dateTime(new Date(info.expires_at), { dateStyle: "medium" })}
      {source ? <span className="text-muted-foreground"> · {source}</span> : null}
    </span>
  );
}

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  );
}

export function MonitorConfiguration({ monitor }: { monitor: Monitor }) {
  const t = useTranslations("monitors.detail");
  const tf = useTranslations("monitors.form");
  const ts = useTranslations("monitors.form.steps");
  const interval = useInterval();
  const duration = useDuration();

  if (monitor.type === "browser") {
    return (
      <dl className="divide-y">
        <Row label={t("stepsTitle")}>
          <ol className="grid gap-1">
            {(monitor.browser_steps ?? []).map((step, index) => (
              <li key={index} className="grid gap-0.5 sm:grid-cols-[6rem_minmax(0,1fr)]">
                <span className="font-mono text-xs text-muted-foreground">{ts("step", { number: index + 1 })}</span>
                <span className="min-w-0 text-sm">
                  {step.name || ts(`types.${step.type}`)}
                  <span className="ml-2 font-mono text-xs text-muted-foreground">
                    {step.url ?? step.selector ?? step.text ?? step.key ?? ""}
                    {step.type === "fill" && step.secret ? ` · ${ts("secretKept")}` : ""}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </Row>
        <Row label={t("checkInterval")}>{interval(monitor.interval_seconds)}</Row>
        <Row label={t("timeout")}>{duration(monitor.timeout_seconds)}</Row>
        <Row label={t("failureThreshold")}>{t("failures", { count: monitor.failure_threshold })}</Row>
      </dl>
    );
  }

  if (monitor.type === "inbound" && monitor.inbound) {
    return (
      <div className="grid gap-6">
        <div className="grid gap-3 rounded-xl border p-4">
          <p className="text-sm font-medium">{t("inbound.url")}</p>
          <CopyField value={monitor.inbound.url} />
          <p className="text-sm text-muted-foreground">{t("inbound.urlHelp")}</p>
          <InboundSetupSteps provider={monitor.inbound.provider} />
        </div>
        <dl className="divide-y">
          <Row label={t("inbound.provider")}>
            {tf(
              `providerOptions.${
                ["sentry", "grafana", "datadog", "generic"].includes(monitor.inbound.provider)
                  ? monitor.inbound.provider
                  : "generic"
              }`,
            )}
          </Row>
          <Row label={t("inbound.secret")}>
            {monitor.inbound.secret_set ? t("inbound.secretSet") : t("inbound.secretNotSet")}
          </Row>
          <Row label={t("allowedIps")}>
            {monitor.inbound.allowed_ips.length > 0 ? (
              <span className="font-mono text-xs">{monitor.inbound.allowed_ips.join(", ")}</span>
            ) : (
              t("anyIp")
            )}
          </Row>
          <Row label={t("failureThreshold")}>{t("failures", { count: monitor.failure_threshold })}</Row>
        </dl>
      </div>
    );
  }

  if (monitor.type === "heartbeat" && monitor.heartbeat) {
    const curl = `curl -fsS -m 10 --retry 3 ${monitor.heartbeat.url}`;
    const run = monitor.heartbeat.last_run;
    // Times the run and reports its exit code: start, the job, then the end with the job's exit code.
    const wrapped = `curl -fsS -m 10 ${monitor.heartbeat.url}/start; your-job; curl -fsS -m 10 "${monitor.heartbeat.url}?exit_code=$?"`;

    return (
      <div className="grid gap-6">
        <div className="grid gap-3 rounded-xl border p-4">
          <p className="text-sm font-medium">{t("heartbeatUrl")}</p>
          <CopyField value={monitor.heartbeat.url} />
          <p className="text-sm text-muted-foreground">{t("heartbeatHelp")}</p>
          <CopyField value={curl} />
          <p className="text-sm text-muted-foreground">{t("heartbeatRunsHelp")}</p>
          <CopyField value={wrapped} />
        </div>
        <dl className="divide-y">
          <Row label={t("checkInterval")}>{interval(monitor.interval_seconds)}</Row>
          <Row label={t("grace")}>{duration(monitor.heartbeat.grace_seconds)}</Row>
          <Row label={t("allowedIps")}>
            {monitor.heartbeat.allowed_ips.length > 0 ? (
              <span className="font-mono text-xs">{monitor.heartbeat.allowed_ips.join(", ")}</span>
            ) : (
              t("anyIp")
            )}
          </Row>
          <Row label={t("lastPing")}>
            <RelativeTime value={monitor.heartbeat.last_received_at} />
          </Row>
          <Row label={t("maxDuration")}>
            {monitor.heartbeat.max_duration_seconds ? duration(monitor.heartbeat.max_duration_seconds) : t("expiryOff")}
          </Row>
          {run ? (
            <Row label={t("lastRun")}>
              {run.running ? (
                <span>
                  {t("runRunning")} · <RelativeTime value={run.started_at} />
                </span>
              ) : (
                <span className={cn(run.exit_code !== null && run.exit_code !== 0 && "font-medium text-down")}>
                  {run.duration_ms !== null ? duration(Math.round(run.duration_ms / 1000)) : "—"}
                  {run.exit_code !== null ? ` · ${t("exitCode", { code: run.exit_code })}` : ""}
                </span>
              )}
            </Row>
          ) : null}
          <Row label={t("failureThreshold")}>{t("failures", { count: monitor.failure_threshold })}</Row>
        </dl>
      </div>
    );
  }

  if (monitor.type === "api_flow") {
    return (
      <div className="grid gap-6">
        <ol className="divide-y rounded-lg border">
          {(monitor.steps ?? []).map((step, index) => (
            <li key={index} className="grid gap-2 p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="font-medium">{step.name || t("flowSteps")}</span>
                <span className="font-mono text-xs text-muted-foreground">{step.method}</span>
                <span className="text-muted-foreground">
                  {step.expected_status ? `HTTP ${step.expected_status}` : t("anySuccess")}
                </span>
              </div>
              <code className="text-xs break-all text-muted-foreground">{step.url}</code>
            </li>
          ))}
        </ol>
        <dl className="divide-y">
          <Row label={t("checkInterval")}>{interval(monitor.interval_seconds)}</Row>
          <Row label={t("timeout")}>{duration(monitor.timeout_seconds)}</Row>
          <Row label={t("failureThreshold")}>{t("failures", { count: monitor.failure_threshold })}</Row>
          <Row label={t("degradedThreshold")}>
            {monitor.degraded_threshold_ms ? t("slowerThan", { ms: monitor.degraded_threshold_ms }) : t("expiryOff")}
          </Row>
        </dl>
      </div>
    );
  }

  if (
    (monitor.type === "tcp" && monitor.tcp) ||
    (monitor.type === "dns" && monitor.dns) ||
    (monitor.type === "ping" && monitor.ping) ||
    (monitor.type === "smtp" && monitor.smtp) ||
    (monitor.type === "udp" && monitor.udp) ||
    (monitor.type === "grpc" && monitor.grpc)
  ) {
    const host =
      monitor.tcp?.host ??
      monitor.dns?.host ??
      monitor.ping?.host ??
      monitor.smtp?.host ??
      monitor.udp?.host ??
      monitor.grpc?.host;

    return (
      <dl className="divide-y">
        <Row label={t("host")}>
          <span className="font-mono text-xs">{host}</span>
        </Row>
        {monitor.tcp || monitor.smtp || monitor.udp || monitor.grpc ? (
          <Row label={t("port")}>
            <span className="font-mono text-xs">
              {monitor.tcp?.port ?? monitor.smtp?.port ?? monitor.udp?.port ?? monitor.grpc?.port}
            </span>
          </Row>
        ) : null}
        {monitor.smtp ? (
          <Row label={t("security")}>
            <span className="font-mono text-xs">{monitor.smtp.security}</span>
          </Row>
        ) : null}
        {monitor.udp ? (
          <>
            <Row label={t("payload")}>
              {monitor.udp.payload ? <code className="text-xs">{monitor.udp.payload}</code> : t("none")}
            </Row>
            <Row label={t("expectedResponse")}>
              {monitor.udp.expect ? <code className="text-xs">{monitor.udp.expect}</code> : t("none")}
            </Row>
          </>
        ) : null}
        {monitor.grpc ? (
          <>
            <Row label={t("service")}>
              {monitor.grpc.service ? <code className="text-xs">{monitor.grpc.service}</code> : t("none")}
            </Row>
            <Row label={t("tls")}>{monitor.grpc.tls ? t("on") : t("off")}</Row>
          </>
        ) : null}
        {monitor.dns ? (
          <>
            <Row label={t("recordType")}>
              <span className="font-mono text-xs">{monitor.dns.record_type}</span>
            </Row>
            <Row label={t("expectedValue")}>
              {monitor.dns.expected_value ? <code className="text-xs">{monitor.dns.expected_value}</code> : t("none")}
            </Row>
          </>
        ) : null}
        <Row label={t("checkInterval")}>{interval(monitor.interval_seconds)}</Row>
        <Row label={t("timeout")}>{duration(monitor.timeout_seconds)}</Row>
        <Row label={t("failureThreshold")}>{t("failures", { count: monitor.failure_threshold })}</Row>
      </dl>
    );
  }

  return (
    <dl className="divide-y">
      <Row label={t("url")}>
        <CopyField value={monitor.url ?? ""} className="max-w-xl" />
      </Row>
      <Row label={t("method")}>
        <span className="font-mono text-xs">{monitor.method}</span>
      </Row>
      <Row label={t("expectedStatus")}>
        {monitor.expected_status ? (
          <span className="font-mono text-xs">{monitor.expected_status}</span>
        ) : (
          t("anySuccess")
        )}
      </Row>
      <Row label={t("keyword")}>{monitor.keyword ? <code className="text-xs">{monitor.keyword}</code> : t("none")}</Row>
      <Row label={t("checkInterval")}>{interval(monitor.interval_seconds)}</Row>
      <Row label={t("timeout")}>{duration(monitor.timeout_seconds)}</Row>
      <Row label={t("failureThreshold")}>{t("failures", { count: monitor.failure_threshold })}</Row>
      <Row label={t("degradedThreshold")}>
        {monitor.degraded_threshold_ms ? t("slowerThan", { ms: monitor.degraded_threshold_ms }) : t("expiryOff")}
      </Row>
      {monitor.certificate ? (
        <Row label={t("certificate")}>
          <Expiration info={monitor.certificate} source={monitor.certificate.issuer} />
        </Row>
      ) : null}
      {monitor.domain ? (
        <Row label={t("domain")}>
          <Expiration info={monitor.domain} source={monitor.domain.registrar} />
        </Row>
      ) : null}
    </dl>
  );
}
