"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { useSession } from "@/components/app/session-provider";
import { cn } from "@/lib/utils";

interface Item {
  href: string;
  label: string;
}

export function SettingsNav() {
  const t = useTranslations("settings.nav");
  const pathname = usePathname();
  const session = useSession();

  const groups: { label: string; items: Item[] }[] = [
    {
      label: t("organization"),
      items: [
        { href: "/settings", label: t("general") },
        { href: "/settings/members", label: t("members") },
        { href: "/settings/notifications", label: t("notifications") },
        { href: "/settings/on-call", label: t("onCall") },
        // A self-hosted instance does not serve the MCP host.
        ...(session.selfHosted ? [] : [{ href: "/settings/mcp", label: t("mcp") }]),
        ...(session.isAdmin
          ? [
              { href: "/settings/roles", label: t("roles") },
              ...(session.selfHosted ? [] : [{ href: "/settings/billing", label: t("billing") }]),
              { href: "/settings/webhooks", label: t("webhooks") },
              { href: "/settings/audit-log", label: t("auditLog") },
            ]
          : []),
      ],
    },
    {
      label: t("account"),
      items: [
        { href: "/settings/security", label: t("security") },
        { href: "/settings/privacy", label: t("privacy") },
      ],
    },
  ];

  const isActive = (href: string) =>
    href === "/settings" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label={t("label")}
      className="-mx-4 overflow-x-auto overflow-y-hidden px-4 lg:mx-0 lg:overflow-visible lg:px-0"
    >
      <div className="flex gap-1 border-b lg:grid lg:gap-6 lg:border-b-0">
        {groups.map((group) => (
          <div key={group.label} className="flex shrink-0 gap-1 lg:grid lg:gap-0.5">
            <p className="hidden px-2 pb-1 text-xs font-medium text-muted-foreground lg:block">{group.label}</p>
            {group.items.map((item) => {
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-9 shrink-0 items-center rounded-md px-2 text-sm whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 lg:h-8 lg:hover:bg-accent",
                    active &&
                      "font-medium text-foreground after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-foreground lg:bg-accent lg:after:hidden",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
