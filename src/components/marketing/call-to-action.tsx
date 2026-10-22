import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";

export async function CallToAction({ signedIn }: { signedIn: boolean }) {
  const t = await getTranslations("marketing");

  return (
    <section aria-labelledby="cta" className="px-4 pb-20 sm:px-6 sm:pb-24">
      <div className="relative mx-auto grid max-w-6xl justify-items-center gap-6 overflow-hidden rounded-3xl border bg-muted/40 px-6 py-16 text-center sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--color-up)_0%,transparent_60%)] opacity-[0.08]"
        />
        <BrandMark className="size-10" />
        <div className="grid max-w-xl gap-3">
          <h2 id="cta" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {t("cta.title")}
          </h2>
          <p className="text-base text-pretty text-muted-foreground sm:text-lg">{t("cta.description")}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button size="lg" asChild>
            <Link href={signedIn ? "/dashboard" : "/register"}>
              {signedIn ? t("nav.dashboard") : t("cta.primary")}
              <ArrowRightIcon />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/features">{t("cta.secondary")}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
