"use client";

import { ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

/**
 * The way out of a sign-in step: home for signed-out visitors, back to the
 * dashboard from a step taken inside the app (a new organization).
 */
export function AuthBackLink({ className }: { className?: string }) {
  const pathname = usePathname();
  const marketing = useTranslations("marketing.nav");
  const shell = useTranslations("shell.nav");
  const inApp = pathname.startsWith("/organizations/");

  return (
    <Link
      href={inApp ? "/dashboard" : "/"}
      className={cn(
        "flex items-center gap-1 rounded-sm text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
    >
      <ChevronLeftIcon className="size-4" aria-hidden="true" />
      {inApp ? shell("dashboard") : marketing("home")}
    </Link>
  );
}
