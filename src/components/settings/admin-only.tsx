"use client";

import { LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { useSession } from "@/components/app/session-provider";
import { EmptyState } from "@/components/empty-state";

/** Settings the API only opens to owners and admins; members see why instead of failing requests. */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const t = useTranslations("settings.adminOnly");
  const { isAdmin } = useSession();

  if (!isAdmin) {
    return <EmptyState icon={LockIcon} title={t("title")} description={t("description")} />;
  }

  return children;
}
