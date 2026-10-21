import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { BillingSettings } from "@/components/billing/billing-settings";
import { AdminOnly } from "@/components/settings/admin-only";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("billing") };
}

export default function BillingSettingsPage() {
  return (
    <AdminOnly>
      <BillingSettings />
    </AdminOnly>
  );
}
