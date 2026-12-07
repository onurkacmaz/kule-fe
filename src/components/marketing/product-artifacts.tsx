import { getTranslations } from "next-intl/server";

import { BrandMark } from "@/components/brand";
import { StatusPagePreview } from "@/components/marketing/status-page-preview";
import type { ProductPageKey } from "@/lib/product-pages";
import { cn } from "@/lib/utils";

/*
 * The picture at the top of each product page: what the feature actually
 * produces, drawn from the product's own vocabulary (assertions, response
 * bodies, pings, alerts, incident updates, a status page). None of it is live
 * data; each page says so under it.
 */

const mono = "font-mono text-[0.8125rem] leading-relaxed";
const panel = "grid content-start gap-4 bg-background p-5 sm:p-6";

function Dot({ tone }: { tone: "up" | "down" | "paused" | "muted" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-2 shrink-0 rounded-full",
        tone === "up" && "bg-up",
        tone === "down" && "bg-down",
        tone === "paused" && "bg-paused",
        tone === "muted" && "bg-foreground/30",
      )}
    />
  );
}

/** A pass or fail mark drawn for these tables: a tick or a cross, round caps, in the state's color. */
function Result({ ok }: { ok: boolean }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-3 shrink-0", ok ? "stroke-up" : "stroke-down")}
    >
      {ok ? <path d="M2.5 6.25 5 8.5l4.5-5" /> : <path d="M3 3l6 6M9 3 3 9" />}
    </svg>
  );
}

const ASSERTIONS = [
  { source: "json", target: '$.status equals "ok"' },
  { source: "json", target: '$.database equals "up"', got: '"down"' },
  { source: "header", target: 'content-type contains "json"' },
  { source: "response_time", target: "less_than 500 ms" },
] as const;

async function HttpArtifact() {
  const t = await getTranslations("marketing.productPages.http.artifact");

  const check = (failing: boolean) => (
    <div className={panel}>
      <p className="flex items-center gap-2 text-sm font-medium">
        <Dot tone={failing ? "down" : "up"} />
        {failing ? t("failing") : t("passing")}
      </p>
      <div className={cn(mono, "grid gap-0.5")}>
        <span className="break-all">GET https://api.acme.dev/health</span>
        <span className="text-muted-foreground">200 OK · {failing ? "211" : "182"} ms</span>
      </div>
      <div className="grid gap-2">
        <p className="text-xs text-muted-foreground">{t("assertions")}</p>
        <ul className={cn(mono, "grid divide-y border-y")}>
          {ASSERTIONS.map((assertion) => {
            const ok = !(failing && "got" in assertion);
            return (
              <li key={assertion.target} className="flex items-baseline gap-3 py-2">
                <Result ok={ok} />
                <span className="w-24 shrink-0 text-muted-foreground max-sm:w-auto">{assertion.source}</span>
                <span className="min-w-0 break-words">
                  {assertion.target}
                  {!ok && "got" in assertion ? <span className="text-down"> · {assertion.got}</span> : null}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      {failing ? <p className="text-sm text-pretty text-muted-foreground">{t("down")}</p> : null}
    </div>
  );

  return (
    <figure aria-label={t("label")} className="grid gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-2">
      {check(false)}
      {check(true)}
    </figure>
  );
}

async function KeywordArtifact() {
  const t = await getTranslations("marketing.productPages.keyword.artifact");
  const keyword = "All systems go";

  const response = (passes: boolean) => (
    <div className={panel}>
      <p className="flex items-center justify-between gap-3 text-sm font-medium">
        <span className="flex items-center gap-2">
          <Dot tone={passes ? "up" : "down"} />
          {passes ? t("passes") : t("fails")}
        </span>
        <span className={cn(mono, "font-normal text-muted-foreground")}>200 OK</span>
      </p>
      <pre className={cn(mono, "overflow-x-auto rounded-md bg-muted/60 p-4")}>
        {passes ? (
          <>
            {"<main>\n  <h1>Acme status</h1>\n  <p>"}
            <mark className="rounded-[3px] bg-up/20 px-0.5 text-foreground">{keyword}</mark>
            {"</p>\n</main>"}
          </>
        ) : (
          "<main>\n  <h1>We'll be right back</h1>\n  <p>Scheduled maintenance</p>\n</main>"
        )}
      </pre>
      {passes ? null : <p className={cn(mono, "text-down")}>{t("error")}</p>}
    </div>
  );

  return (
    <figure aria-label={t("label")} className="grid overflow-hidden rounded-lg border bg-border">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 bg-background px-5 py-3.5 text-sm sm:px-6">
        <span className="text-muted-foreground">{t("keyword")}</span>
        <span className={mono}>{keyword}</span>
      </p>
      <div className="grid gap-px border-t md:grid-cols-2">
        {response(true)}
        {response(false)}
      </div>
    </figure>
  );
}

const PINGS = [
  { day: "mon", time: "03:00" },
  { day: "tue", time: "03:01" },
  { day: "wed", time: "03:00" },
  { day: "thu", time: "03:03" },
  { day: "fri", time: "03:00" },
  { day: "sat", time: "03:02" },
  { day: "sun", time: null },
] as const;

async function HeartbeatArtifact() {
  const t = await getTranslations("marketing.productPages.heartbeat.artifact");

  return (
    <figure aria-label={t("label")} className="grid gap-5">
      <ol className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border">
        {PINGS.map((ping) => (
          <li key={ping.day} className="grid content-start justify-items-center gap-3 bg-background px-1 py-5 sm:py-7">
            <span className="text-xs text-muted-foreground">{t(`days.${ping.day}`)}</span>
            {ping.time ? (
              <>
                <Dot tone="up" />
                {/* Seven columns leave no room for the times on a phone; the dots carry the week there. */}
                <span className={cn(mono, "max-sm:hidden")}>{ping.time}</span>
              </>
            ) : (
              <>
                <Dot tone="down" />
                <span className="h-1.5 w-3/4 max-w-16 rounded-full bg-paused/70" aria-hidden="true" />
              </>
            )}
          </li>
        ))}
      </ol>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
        <li className="flex items-center gap-2">
          <Dot tone="up" />
          {t("received")}
        </li>
        <li className="flex items-center gap-2">
          <span className="h-1.5 w-4 rounded-full bg-paused/70" aria-hidden="true" />
          {t("grace")}
        </li>
        <li className="flex items-center gap-2">
          <Dot tone="down" />
          {t("missed")}
        </li>
      </ul>
    </figure>
  );
}

const CHANNELS = {
  everyPlan: ["email", "slack", "discord", "teams", "googleChat", "telegram"],
  pro: ["pagerduty", "opsgenie", "sms", "voice", "webhooks"],
} as const;

async function AlertsArtifact() {
  const t = await getTranslations("marketing.productPages.alerts.artifact");

  const sender = (time: string) => (
    <span className="flex items-center gap-2 text-sm">
      <BrandMark className="size-5" />
      <span className="font-medium">Kule</span>
      <span className={cn(mono, "text-muted-foreground")}>{time}</span>
    </span>
  );

  return (
    <figure
      aria-label={t("label")}
      className="grid gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
    >
      <div className={cn(panel, "gap-6")}>
        <div className="grid gap-3">
          {sender("14:02")}
          <div className="grid gap-2.5 sm:pl-7">
            <p className="flex items-center gap-2 font-medium">
              <Dot tone="down" />
              {t("down")}
            </p>
            <p className="text-sm text-muted-foreground">{t("since")}</p>
            <p className={cn(mono, "rounded-md bg-muted/60 px-3 py-2")}>{t("error")}</p>
            {/* Drawn, not live: the real buttons are in the alert itself. */}
            <div className="pointer-events-none flex flex-wrap gap-2 pt-1 select-none" aria-hidden="true">
              <span className="rounded-md bg-foreground px-3 py-1.5 text-[0.8125rem] font-medium text-background">
                {t("acknowledge")}
              </span>
              <span className="rounded-md border px-3 py-1.5 text-[0.8125rem] font-medium">{t("open")}</span>
            </div>
          </div>
        </div>
        <div className="grid gap-3 border-t pt-5">
          {sender("14:26")}
          <p className="flex items-center gap-2 font-medium sm:pl-7">
            <Dot tone="up" />
            {t("up")}
          </p>
        </div>
      </div>
      <div className={cn(panel, "grid-cols-2 gap-x-6 md:grid-cols-1")}>
        {(["everyPlan", "pro"] as const).map((group) => (
          <div key={group} className="grid content-start gap-2.5">
            <p className="text-xs text-muted-foreground">{t(group)}</p>
            <ul className="grid gap-1.5 text-sm">
              {CHANNELS[group].map((channel) => (
                <li key={channel}>{t(`channels.${channel}`)}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </figure>
  );
}

const TIMELINE = [
  { time: "14:02", tone: "down", event: "down" },
  { time: "14:04", tone: "muted", event: "acknowledged" },
  { time: "14:09", tone: "muted", event: "investigating", status: "investigating" },
  { time: "14:17", tone: "muted", event: "identified", status: "identified" },
  { time: "14:21", tone: "muted", event: "monitoring", status: "monitoring" },
  { time: "14:26", tone: "up", event: "up", status: "resolved" },
] as const;

async function IncidentsArtifact() {
  const t = await getTranslations("marketing.productPages.incidents.artifact");

  return (
    <figure aria-label={t("label")} className="grid overflow-hidden rounded-lg border bg-background">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b px-5 py-4 sm:px-6">
        <p className="font-medium">{t("title")}</p>
        <p className="text-sm text-muted-foreground">{t("duration")}</p>
      </div>
      <ol className="grid divide-y">
        {TIMELINE.map((row) => (
          <li
            key={row.time}
            className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 gap-y-1 px-5 py-3.5 sm:grid-cols-[3.5rem_9rem_minmax(0,1fr)] sm:px-6"
          >
            <span className={cn(mono, "text-muted-foreground")}>{row.time}</span>
            {/* On a phone the status sits above its message, and a row without one keeps its dot inline. */}
            <span
              className={cn(
                "flex items-center gap-2 text-sm font-medium",
                "status" in row ? "max-sm:col-start-2" : "max-sm:hidden",
              )}
            >
              <Dot tone={row.tone} />
              {"status" in row ? t(`statuses.${row.status}`) : null}
            </span>
            <span className="flex items-start gap-2 text-sm text-pretty max-sm:col-start-2">
              {"status" in row ? null : (
                <span className="flex h-5 items-center sm:hidden">
                  <Dot tone={row.tone} />
                </span>
              )}
              {t(`events.${row.event}`)}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export async function ProductArtifact({ page }: { page: ProductPageKey }) {
  switch (page) {
    case "http":
      return <HttpArtifact />;
    case "keyword":
      return <KeywordArtifact />;
    case "heartbeat":
      return <HeartbeatArtifact />;
    case "alerts":
      return <AlertsArtifact />;
    case "incidents":
      return <IncidentsArtifact />;
    case "statusPages":
      return <StatusPagePreview />;
  }
}
