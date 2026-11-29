"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { useOpenIncidentCount } from "@/lib/queries";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  /** Open incidents, shown beside the tab and read out with it. */
  count?: number;
}

function NavTab({ item }: { item: NavItem }) {
  const t = useTranslations("shell.nav");
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  const ref = useRef<HTMLAnchorElement>(null);

  // On narrow screens the tabs scroll sideways: bring the current one into view.
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [active]);

  return (
    <Link
      ref={ref}
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-11 shrink-0 items-center px-1 text-sm text-muted-foreground outline-none",
        "transition-colors hover:text-foreground aria-[current=page]:text-foreground",
      )}
    >
      <span className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-colors group-hover:bg-accent group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50">
        {item.label}
        {item.count ? (
          // A solid counter, not a footnote. The fill is the light theme's deeper red in both themes, so the
          // white figure clears 4.5:1 (the dark theme's brighter red only reaches 3.7:1).
          <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-down px-1 text-[11px] leading-none font-semibold text-white tabular-nums dark:bg-[oklch(0.577_0.215_27.3)]">
            <span aria-hidden="true">{item.count}</span>
            <span className="sr-only">{t("openIncidents", { count: item.count })}</span>
          </span>
        ) : null}
      </span>
      {/* The active tab's indicator sits just above the bar's bottom rule, inside the nav so it is never clipped. */}
      {active ? <span className="absolute inset-x-3.5 bottom-0 h-0.5 rounded-full bg-foreground" /> : null}
    </Link>
  );
}

/** The app's sections as tabs under the top bar; they scroll sideways on narrow screens. */
export function AppNav() {
  const t = useTranslations("shell.nav");
  const openIncidents = useOpenIncidentCount();

  const items: NavItem[] = [
    { href: "/dashboard", label: t("dashboard") },
    { href: "/monitors", label: t("monitors") },
    { href: "/incidents", label: t("incidents"), count: openIncidents.data || undefined },
    { href: "/status-pages", label: t("statusPages") },
    { href: "/maintenance", label: t("maintenance") },
    { href: "/reports", label: t("reports") },
    { href: "/settings", label: t("settings") },
  ];

  return (
    <nav
      aria-label={t("main")}
      // Each tab pads its label by 14px, so this lines the first label up with the top bar's 20px / 40px gutter.
      className="flex [scrollbar-width:none] overflow-x-auto overflow-y-hidden px-1.5 sm:px-[26px] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item) => (
        <NavTab key={item.href} item={item} />
      ))}
    </nav>
  );
}
