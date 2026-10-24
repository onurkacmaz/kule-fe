"use client";

import {
  ActivityIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  PanelsTopLeftIcon,
  SettingsIcon,
  SirenIcon,
  WrenchIcon,
  ChartColumnIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { OrgSwitcher } from "@/components/app/org-switcher";
import { PlanCard } from "@/components/app/plan-card";
import { UserMenu } from "@/components/app/user-menu";
import { BrandMark, Wordmark } from "@/components/brand";
import { useOpenIncidentCount } from "@/lib/queries";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-8 items-center gap-2.5 rounded-md px-2 text-sm text-sidebar-foreground/80 outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50",
        active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
      )}
    >
      <item.icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge ? (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-down px-1.5 text-[11px] font-semibold text-white tabular-nums">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("shell");
  const openIncidents = useOpenIncidentCount();

  const main: NavItem[] = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboardIcon },
    { href: "/monitors", label: t("nav.monitors"), icon: ActivityIcon },
    { href: "/incidents", label: t("nav.incidents"), icon: SirenIcon, badge: openIncidents.data || undefined },
    { href: "/status-pages", label: t("nav.statusPages"), icon: PanelsTopLeftIcon },
    { href: "/maintenance", label: t("nav.maintenance"), icon: WrenchIcon },
    { href: "/reports", label: t("nav.reports"), icon: ChartColumnIcon },
  ];

  return (
    <div className="flex h-full flex-col gap-2 bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center gap-2 px-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50"
        >
          <BrandMark className="size-6" />
          <Wordmark className="text-lg" />
        </Link>
      </div>
      <div className="px-2">
        <OrgSwitcher />
      </div>
      <nav aria-label={t("nav.main")} className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-2 py-2">
        {main.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onNavigate} />
        ))}
        <div className="mt-auto pt-4">
          <NavLink item={{ href: "/settings", label: t("nav.settings"), icon: SettingsIcon }} onNavigate={onNavigate} />
        </div>
      </nav>
      <div className="grid gap-2 border-t border-sidebar-border p-2">
        <PlanCard onNavigate={onNavigate} />
        <UserMenu />
      </div>
    </div>
  );
}
