"use client";

import { useTranslations } from "next-intl";

import { CopyField } from "@/components/copy-button";
import { RelativeTime } from "@/components/relative-time";
import { useDuration, useInterval } from "@/hooks/use-duration";
import type { Monitor } from "@/lib/api/types";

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
  const interval = useInterval();
  const duration = useDuration();

  if (monitor.type === "heartbeat" && monitor.heartbeat) {
    const curl = `curl -fsS -m 10 --retry 3 ${monitor.heartbeat.url}`;

    return (
      <div className="grid gap-6">
        <div className="grid gap-3 rounded-xl border p-4">
          <p className="text-sm font-medium">{t("heartbeatUrl")}</p>
          <CopyField value={monitor.heartbeat.url} />
          <p className="text-sm text-muted-foreground">{t("heartbeatHelp")}</p>
          <CopyField value={curl} />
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
          <Row label={t("failureThreshold")}>{t("failures", { count: monitor.failure_threshold })}</Row>
        </dl>
      </div>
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
    </dl>
  );
}
