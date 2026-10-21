import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminOnly } from "@/components/settings/admin-only";
import { RolesSettings } from "@/components/settings/roles-settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("roles") };
}

export default function RolesSettingsPage() {
  return (
    <AdminOnly>
      <RolesSettings />
    </AdminOnly>
  );
}
