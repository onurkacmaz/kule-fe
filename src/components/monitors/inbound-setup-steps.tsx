"use client";

import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

const PROVIDERS = ["sentry", "grafana", "datadog", "generic"] as const;
export type InboundProvider = (typeof PROVIDERS)[number];

/** Short, plain-text setup steps for the selected alert source. */
export function InboundSetupSteps({
  provider,
  className,
}: {
  provider: string | null | undefined;
  className?: string;
}) {
  const t = useTranslations("monitors.detail.inbound");
  const tf = useTranslations("monitors.form");
  const current: InboundProvider = PROVIDERS.includes(provider as InboundProvider)
    ? (provider as InboundProvider)
    : "generic";
  const steps: Record<InboundProvider, string[]> = {
    sentry: [t("steps.sentry.1"), t("steps.sentry.2"), t("steps.sentry.3")],
    grafana: [t("steps.grafana.1"), t("steps.grafana.2"), t("steps.grafana.3")],
    datadog: [t("steps.datadog.1"), t("steps.datadog.2"), t("steps.datadog.3")],
    generic: [t("steps.generic.1"), t("steps.generic.2"), t("steps.generic.3")],
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <p className="text-sm font-medium">{t("stepsTitle", { provider: tf(`providerOptions.${current}`) })}</p>
      <ol className="grid list-inside list-decimal gap-1 text-sm text-muted-foreground">
        {steps[current].map((step, index) => (
          <li key={index}>{step}</li>
        ))}
      </ol>
    </div>
  );
}
