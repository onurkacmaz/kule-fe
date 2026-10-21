import { SearchXIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { BrandMark } from "@/components/brand";

export default async function StatusPageNotFound() {
  const t = await getTranslations("publicStatus");
  const tc = await getTranslations("common");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-muted/30 px-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl border bg-background shadow-xs">
        <SearchXIcon className="size-5 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="grid max-w-sm gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{t("notFoundTitle")}</h1>
        <p className="text-sm text-pretty text-muted-foreground">{t("notFoundDescription")}</p>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <BrandMark className="size-3.5" />
        {t("poweredBy", { app: tc("appName") })}
      </p>
    </main>
  );
}
