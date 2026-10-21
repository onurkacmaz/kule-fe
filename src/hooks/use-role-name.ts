"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import type { Role } from "@/lib/api/types";

const SYSTEM_ROLES = ["owner", "admin", "member"] as const;

/** A role's display name: built-in roles are translated, custom roles keep the name they were given. */
export function useRoleName() {
  const t = useTranslations("common.roles");

  return useCallback(
    (role: Pick<Role, "name" | "slug"> & { organization_id?: string | null }) => {
      const system = role.organization_id === null || role.organization_id === undefined;
      const slug = SYSTEM_ROLES.find((candidate) => candidate === role.slug);
      return system && slug ? t(slug) : role.name;
    },
    [t],
  );
}
