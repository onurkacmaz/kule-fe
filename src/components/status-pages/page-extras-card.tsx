"use client";

import { useTranslations } from "next-intl";

import { CopyField } from "@/components/copy-button";
import { SettingsCard } from "@/components/settings/settings-card";
import { useOrigin } from "@/hooks/use-origin";
import type { StatusPage } from "@/lib/api/types";
import { useMonitoringUsage } from "@/lib/queries";
import { statusPageWidgetSnippet } from "@/lib/status-page-widget";

/** Badges and the widget to embed, the feed, the history and the subscribers of a status page. */
export function PageExtrasCard({ page }: { page: StatusPage }) {
  const t = useTranslations("statusPages.extras");
  const origin = useOrigin();
  const usage = useMonitoringUsage();
  const subscribersAllowed = usage.data?.features.status_page_subscribers ?? false;
  const badge = `${origin}/api/status-badges/${page.slug}`;

  return (
    <SettingsCard title={t("title")} description={t("description")}>
      <div className="grid gap-5">
        {page.is_private ? (
          <p className="text-sm text-muted-foreground">{t("privateNoBadge")}</p>
        ) : (
          <div className="grid gap-2">
            <p className="text-sm font-medium">{t("badge")}</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- an SVG from the API, as others will embed it. */}
            <img src={badge} alt="" className="h-5 w-fit" />
            <CopyField value={`![${page.title}](${badge})`} label={t("copyMarkdown")} />
            <p className="text-xs text-muted-foreground">{t("badgeHelp")}</p>
          </div>
        )}
        {!page.is_private ? (
          <div className="grid gap-2">
            <p className="text-sm font-medium">{t("feed")}</p>
            <CopyField value={`${origin}/api/backend/public/status-pages/${page.slug}/feed.atom`} />
            <p className="text-xs text-muted-foreground">{t("feedHelp")}</p>
          </div>
        ) : null}
        {!page.is_private ? (
          <div className="grid gap-2">
            <p className="text-sm font-medium">{t("widget")}</p>
            <CopyField value={statusPageWidgetSnippet(origin, page.slug)} label={t("copyCode")} />
            <p className="text-xs text-muted-foreground">{t("widgetHelp")}</p>
          </div>
        ) : null}
        <div className="grid gap-2">
          <p className="text-sm font-medium">{t("history")}</p>
          <CopyField value={`${origin}/status/${page.slug}/history`} />
        </div>
        <div className="grid gap-1">
          <p className="text-sm font-medium">{t("subscribers")}</p>
          <p className="text-sm text-muted-foreground">
            {subscribersAllowed
              ? t("subscribersCount", { count: page.subscribers_count ?? 0 })
              : t("subscribersNeedPro")}
          </p>
        </div>
      </div>
    </SettingsCard>
  );
}
