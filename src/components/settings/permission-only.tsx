"use client";

import { LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { useCan } from "@/components/app/session-provider";
import { EmptyState } from "@/components/empty-state";

/** Screens that need a permission; people without it see why instead of failing requests. */
export function PermissionOnly({ permission, children }: { permission: string; children: React.ReactNode }) {
  const t = useTranslations("settings.permissionOnly");
  const can = useCan();

  if (!can(permission)) {
    return <EmptyState icon={LockIcon} title={t("title")} description={t("description")} />;
  }

  return children;
}
