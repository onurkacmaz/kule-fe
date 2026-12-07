import { getTranslations } from "next-intl/server";

import { SampleBars, sampleDays } from "@/components/marketing/sample-bars";

const COMPONENTS = [
  { key: "website", days: sampleDays([16]) },
  { key: "api", days: sampleDays([], [6]) },
  { key: "dashboard", days: sampleDays([21, 22]) },
] as const;

/** A static picture of a public status page, 30 days like the real one; none of it is live data. */
export async function StatusPagePreview() {
  const t = await getTranslations("marketing.statusPage.mock");

  return (
    <figure aria-label={t("label")} className="grid gap-6 rounded-lg border bg-background p-5 sm:p-7">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-semibold tracking-tight">{t("company")}</p>
        <p className="text-xs text-muted-foreground">{t("updated")}</p>
      </div>
      <p className="flex items-center gap-2.5 text-lg font-medium tracking-tight">
        <span className="size-2 shrink-0 rounded-full bg-up" aria-hidden="true" />
        {t("operational")}
      </p>
      <ul className="grid gap-5">
        {COMPONENTS.map((component) => (
          <li key={component.key} className="grid gap-2">
            <span className="text-sm font-medium">{t(`components.${component.key}`)}</span>
            <SampleBars days={[...component.days]} className="h-7 gap-[2px]" />
          </li>
        ))}
      </ul>
      <div className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
        <span>{t("past")}</span>
        <span>{t("today")}</span>
      </div>
    </figure>
  );
}
