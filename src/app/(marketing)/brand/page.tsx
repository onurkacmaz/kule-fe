import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { Wordmark } from "@/components/brand";
import { CopyButton } from "@/components/copy-button";
import { FrameSection } from "@/components/frame";
import { MarkConstruction } from "@/components/marketing/mark-construction";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.brandPage");

  return { title: t("title"), description: t("description", { app: APP_NAME }) };
}

/** Files under public/brand. Each asset is shown on the ground it is made for, whatever the site's theme. */
const LOGOS = [
  { key: "lockupInk", file: "lockup-ink", ground: "light", wide: true },
  { key: "lockupWhite", file: "lockup-white", ground: "dark", wide: true },
  { key: "markInk", file: "mark-ink", ground: "light", wide: false },
  { key: "markWhite", file: "mark-white", ground: "dark", wide: false },
  { key: "tileDark", file: "mark-tile-dark-on-light", ground: "light", wide: false },
  { key: "tileLight", file: "mark-tile-light-on-dark", ground: "dark", wide: false },
] as const;

/** The same values as the theme tokens (--primary, --up, ...), converted to sRGB. */
const COLORS = [
  { key: "ink", hex: "#171717" },
  { key: "paper", hex: "#FFFFFF" },
  { key: "night", hex: "#0A0A0A" },
  { key: "up", hex: "#16A34A" },
  { key: "upDark", hex: "#39B95F" },
] as const;

const RULES = ["space", "green", "effects", "contrast"] as const;

const BANNERS = [
  { key: "og", file: "banner-og-1200x630.png" },
  { key: "x", file: "banner-x-1500x500@2x.png" },
  { key: "github", file: "banner-github-1280x640.png" },
] as const;

const GROUNDS = { light: "bg-white", dark: "bg-[#0a0a0a]" } as const;

const sectionHeading = "text-2xl font-semibold tracking-[-0.03em]";
const fileLink = "text-muted-foreground transition-colors hover:text-foreground";

export default async function BrandPage() {
  const t = await getTranslations("marketing.brandPage");

  return (
    <>
      <FrameSection marks={false} className="border-t-0">
        <div className="grid gap-5 px-5 pt-16 pb-14 sm:px-10 sm:pt-24 sm:pb-20">
          <h1 className="text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.045em] sm:text-6xl">{t("title")}</h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">{t("description", { app: APP_NAME })}</p>
        </div>
      </FrameSection>

      <FrameSection aria-labelledby="brand-construction">
        <div className="grid items-end gap-10 px-5 py-12 sm:px-10 sm:py-16 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
          <MarkConstruction
            labels={{ boxCentre: t("construction.boxCentre"), opticalCentre: t("construction.opticalCentre") }}
            className="mx-auto max-w-xl"
          />
          <div className="grid gap-3">
            <h2 id="brand-construction" className={sectionHeading}>
              {t("construction.label")}
            </h2>
            <p className="max-w-md text-pretty text-muted-foreground">{t("construction.caption")}</p>
          </div>
        </div>
      </FrameSection>

      <FrameSection aria-labelledby="brand-logos">
        <h2 id="brand-logos" className={cn(sectionHeading, "px-5 pt-12 pb-8 sm:px-10 sm:pt-16")}>
          {t("logos.title")}
        </h2>
        <ul className="grid gap-px border-t bg-border sm:grid-cols-2 lg:grid-cols-4">
          {LOGOS.map((logo) => (
            <li key={logo.key} className={cn("grid bg-background", logo.wide && "sm:col-span-1 lg:col-span-2")}>
              <div
                className={cn(
                  "flex items-center justify-center",
                  logo.wide ? "aspect-[2/1] px-[12%]" : "aspect-square p-[18%]",
                  GROUNDS[logo.ground],
                )}
              >
                <Image
                  src={`/brand/${logo.file}.svg`}
                  alt={t(`logos.${logo.key}`)}
                  width={logo.wide ? 1354 : 1024}
                  height={logo.wide ? 650 : 1024}
                  unoptimized
                  className="h-auto w-full"
                />
              </div>
              <div className="flex items-baseline justify-between gap-4 px-5 py-4 text-sm">
                <span>{t(`logos.${logo.key}`)}</span>
                <span className="flex shrink-0 gap-3">
                  <a href={`/brand/${logo.file}.svg`} download className={fileLink}>
                    {t("logos.svg")}
                  </a>
                  <a href={`/brand/${logo.file}.png`} download className={fileLink}>
                    {t("logos.png")}
                  </a>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </FrameSection>

      <FrameSection aria-labelledby="brand-colors">
        <h2 id="brand-colors" className={cn(sectionHeading, "px-5 pt-12 pb-8 sm:px-10 sm:pt-16")}>
          {t("colors.title")}
        </h2>
        <ul className="grid grid-cols-2 gap-px border-t bg-border lg:grid-cols-5">
          {COLORS.map((color) => (
            <li key={color.key} className="grid bg-background last:col-span-2 lg:last:col-span-1">
              {/* An inset edge in the theme's border color, so Paper keeps an edge on light and Night on dark. */}
              <div
                className="h-28 shadow-[inset_0_0_0_1px_var(--border)] sm:h-36"
                style={{ backgroundColor: color.hex }}
              />
              <div className="flex items-center justify-between gap-2 py-2.5 pr-2 pl-5">
                <div className="grid min-w-0">
                  <span className="truncate text-sm">{t(`colors.${color.key}`)}</span>
                  <code className="font-mono text-xs text-muted-foreground">{color.hex}</code>
                </div>
                <CopyButton value={color.hex} label={t("colors.copy", { hex: color.hex })} />
              </div>
            </li>
          ))}
        </ul>
      </FrameSection>

      <FrameSection>
        <div className="grid gap-px bg-border lg:grid-cols-2">
          <div className="grid content-start gap-6 bg-background px-5 py-12 sm:px-10 sm:py-16">
            <h2 className={sectionHeading}>{t("type.title")}</h2>
            <Wordmark className="text-7xl sm:text-8xl" />
            <p className="max-w-md text-pretty text-muted-foreground">{t("type.body")}</p>
          </div>
          <div className="grid content-start gap-6 bg-background px-5 py-12 sm:px-10 sm:py-16">
            <h2 className={sectionHeading}>{t("rules.title")}</h2>
            <ol className="grid divide-y border-y">
              {RULES.map((rule, i) => (
                <li key={rule} className="flex gap-4 py-3.5 text-sm sm:text-base">
                  <span className="w-4 shrink-0 font-mono text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="text-pretty">{t(`rules.${rule}`)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </FrameSection>

      <FrameSection aria-labelledby="brand-banners">
        <h2 id="brand-banners" className={cn(sectionHeading, "px-5 pt-12 pb-8 sm:px-10 sm:pt-16")}>
          {t("banners.title")}
        </h2>
        <ul className="grid gap-px border-t bg-border lg:grid-cols-3">
          {BANNERS.map((banner) => (
            <li key={banner.key} className="grid content-start bg-background">
              {/* One frame for all three ratios, so the captions stay on one line; #151515 is the banners' own grained ground. */}
              <div className="relative aspect-[2/1] bg-[#151515]">
                <Image
                  src={`/brand/${banner.file}`}
                  alt={t(`banners.${banner.key}`)}
                  fill
                  sizes="(min-width: 1024px) 384px, 100vw"
                  className="object-contain"
                />
              </div>
              <div className="flex items-baseline justify-between gap-4 px-5 py-4 text-sm">
                <span>{t(`banners.${banner.key}`)}</span>
                <a href={`/brand/${banner.file}`} download className={cn(fileLink, "shrink-0")}>
                  {t("banners.download")}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </FrameSection>
    </>
  );
}
