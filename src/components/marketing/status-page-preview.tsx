import { CircleCheckIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { SampleBars, sampleDays } from "@/components/marketing/product-preview";

const COMPONENTS = [
  { key: "website", days: sampleDays([47], [], 90) },
  { key: "api", days: sampleDays([], [17], 90) },
  { key: "dashboard", days: sampleDays([63, 64], [], 90) },
] as const;

/** A static picture of a public status page; none of it is live data. */
export async function StatusPagePreview() {
  const t = await getTranslations("marketing.statusPage.mock");

  return (
    <figure aria-label={t("label")} className="overflow-hidden rounded-xl border bg-card shadow-xl shadow-foreground/5">
      <div className="grid gap-5 p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-xs font-bold text-background">
            A
          </span>
          <p className="font-semibold tracking-tight">{t("company")}</p>
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-up/10 px-4 py-3 text-up">
          <CircleCheckIcon className="size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{t("operational")}</p>
            <p className="text-xs opacity-80">{t("updated")}</p>
          </div>
        </div>
        <ul className="grid gap-4">
          {COMPONENTS.map((component) => (
            <li key={component.key} className="grid gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{t(`components.${component.key}`)}</span>
                <span className="size-2 rounded-full bg-up" aria-hidden="true" />
              </div>
              <SampleBars days={[...component.days]} className="h-7" />
            </li>
          ))}
        </ul>
        <div className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
          <span>{t("past")}</span>
          <span>{t("today")}</span>
        </div>
      </div>
    </figure>
  );
}
