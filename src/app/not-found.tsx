import { SearchXIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("common.notFound");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-muted/30 px-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl border bg-background shadow-xs">
        <SearchXIcon className="size-5 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="grid max-w-sm gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-pretty text-muted-foreground">{t("description")}</p>
      </div>
      <Button asChild>
        <Link href="/dashboard">{t("home")}</Link>
      </Button>
      <BrandMark className="mt-6 size-5 opacity-60" />
    </main>
  );
}
