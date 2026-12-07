import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Brand } from "@/components/brand";
import { pillButton } from "@/components/frame";
import { ArrowUpRight, Chevron, NavIcon, type NavIconName } from "@/components/marketing/nav-icons";
import { SampleBars, sampleDays } from "@/components/marketing/sample-bars";
import { SiteHeaderBar } from "@/components/marketing/site-header-bar";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Item = { key: NavIconName; href: string };

const MONITOR: Item[] = [
  { key: "http", href: "/features#feature-monitoring" },
  { key: "keyword", href: "/features#feature-monitoring" },
  { key: "heartbeat", href: "/features#feature-monitoring" },
];
const RESPOND: Item[] = [
  { key: "alerts", href: "/features#feature-alerting" },
  { key: "incidents", href: "/features#feature-alerting" },
  { key: "statusPages", href: "/features#feature-status" },
];
const COMPANY: Item[] = [
  { key: "brand", href: "/brand" },
  { key: "contact", href: "/contact" },
  { key: "legal", href: "/terms" },
];

const focusRing = "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";
const quietLink = cn(
  "rounded-[10px] px-3 py-1.5 text-[0.8125rem] font-medium transition-colors hover:bg-accent",
  focusRing,
);
const moreLink = cn(
  "group/more inline-flex items-center gap-1.5 rounded-md text-[0.8125rem] font-medium text-foreground",
  focusRing,
);
const moreArrow =
  "transition-transform duration-300 group-hover/more:translate-x-0.5 group-hover/more:-translate-y-0.5";

export async function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const t = await getTranslations("marketing.nav");
  const mock = await getTranslations("marketing.statusPage.mock");

  const item = ({ key, href }: Item) => (
    <Link
      key={key}
      href={href}
      className={cn("group/item flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-accent", focusRing)}
    >
      <NavIcon
        name={key}
        className="mt-px transition-transform duration-300 ease-[cubic-bezier(.19,1,.22,1)] group-hover/item:translate-x-0.5"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{t(`menu.items.${key}.title`)}</span>
        <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground">
          {t(`menu.items.${key}.description`)}
        </span>
      </span>
    </Link>
  );

  const groups = [
    { key: "monitor", items: MONITOR },
    { key: "respond", items: RESPOND },
  ] as const;

  const product = (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
      {groups.map((group) => (
        <div key={group.key} className="border-r px-5 pt-6 pb-5">
          <p className="truncate px-3 pb-1.5 text-[0.8125rem] text-muted-foreground">
            <span className="mr-1.5 font-medium text-foreground">{t(`menu.groups.${group.key}.title`)}</span>
            {t(`menu.groups.${group.key}.hint`)}
          </p>
          <div className="grid gap-0.5">{group.items.map(item)}</div>
        </div>
      ))}
      <div className="flex flex-col gap-3 px-7 pt-7 pb-6">
        <p className="text-[0.8125rem] text-muted-foreground">{t("menu.statusExample")}</p>
        <figure aria-label={mock("label")} className="grid gap-2.5 rounded-lg border bg-background p-3.5">
          <div>
            <p className="text-sm font-medium">{mock("company")}</p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-1.5 shrink-0 rounded-full bg-up" aria-hidden="true" />
              {mock("operational")}
            </p>
          </div>
          <SampleBars days={sampleDays([31], [], 45)} className="h-[22px] gap-[2px]" />
          <div className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
            <span>{mock("past")}</span>
            <span>{mock("today")}</span>
          </div>
        </figure>
        <Link href="/features#feature-status" className={cn(moreLink, "mt-auto self-start")}>
          {t("menu.exploreStatusPages")}
          <ArrowUpRight className={moreArrow} />
        </Link>
      </div>
      <div className="col-span-full flex items-center justify-between gap-4 border-t px-8 py-3.5 text-[0.8125rem] text-muted-foreground">
        <span>{t("menu.freeNote")}</span>
        <Link href="/features" className={moreLink}>
          {t("menu.allFeatures")}
          <ArrowUpRight className={moreArrow} />
        </Link>
      </div>
    </div>
  );

  const company = <div className="grid grid-cols-3 gap-2 px-5 py-6">{COMPANY.map(item)}</div>;

  const mobileGroup = (label: string, items: Item[]) => (
    <details className="group/details border-b">
      <summary
        className={cn(
          "flex min-h-12 list-none items-center justify-between rounded-md font-medium [&::-webkit-details-marker]:hidden",
          focusRing,
        )}
      >
        {label}
        <Chevron className="transition-transform duration-300 group-open/details:rotate-180" />
      </summary>
      <div className="-mx-3 pb-3">{items.map(item)}</div>
    </details>
  );

  const mobile = (
    <>
      {mobileGroup(t("product"), [...MONITOR, ...RESPOND])}
      {mobileGroup(t("company"), COMPANY)}
      <Link href="/pricing" className={cn("flex min-h-12 items-center border-b font-medium", focusRing)}>
        {t("pricing")}
      </Link>
      <div className="grid gap-2 pt-5">
        {signedIn ? (
          <Button asChild className={pillButton}>
            <Link href="/dashboard">{t("dashboard")}</Link>
          </Button>
        ) : (
          <>
            <Button asChild className={pillButton}>
              <Link href="/register">{t("getStarted")}</Link>
            </Button>
            <Link
              href="/login"
              className={cn(
                "rounded-md py-2 text-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                focusRing,
              )}
            >
              {t("signIn")}
            </Link>
          </>
        )}
      </div>
      <div className="flex items-center justify-between pt-3 sm:hidden">
        <LocaleSwitcher />
        <ThemeSwitcher />
      </div>
    </>
  );

  // Over the top of the page the call to action is a quiet tint; once the page scrolls it turns solid ink.
  const cta = cn(
    pillButton,
    "h-8 bg-foreground/[0.07] px-4 text-foreground hover:bg-foreground/[0.12] has-[>svg]:px-4",
    "group-data-scrolled/header:bg-foreground group-data-scrolled/header:text-background group-data-scrolled/header:hover:bg-foreground/80",
  );

  const actions = (
    <>
      <div className="hidden items-center gap-1 sm:flex">
        <LocaleSwitcher />
        <ThemeSwitcher />
      </div>
      {signedIn ? (
        <Button size="sm" asChild className={cn(cta, "ml-2 hidden sm:inline-flex")}>
          <Link href="/dashboard">{t("dashboard")}</Link>
        </Button>
      ) : (
        <div className="ml-2 hidden items-center gap-1.5 sm:flex">
          <Link href="/login" className={quietLink}>
            {t("signIn")}
          </Link>
          <Button size="sm" asChild className={cta}>
            <Link href="/register">{t("getStarted")}</Link>
          </Button>
        </div>
      )}
    </>
  );

  return (
    <SiteHeaderBar
      brand={
        <Link href="/" aria-label={t("home")} className={cn("flex shrink-0 items-center rounded-md", focusRing)}>
          <Brand />
        </Link>
      }
      brandMenu={{ label: t("brandMenu.label"), download: t("brandMenu.download"), kit: t("brandMenu.kit") }}
      navLabel={t("label")}
      menus={[
        { key: "product", label: t("product"), panel: product },
        { key: "company", label: t("company"), panel: company },
      ]}
      links={[{ href: "/pricing", label: t("pricing") }]}
      actions={actions}
      mobile={mobile}
      openMenuLabel={t("openMenu")}
      closeMenuLabel={t("closeMenu")}
    />
  );
}
