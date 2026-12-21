import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { BillingSettings } from "@/components/billing/billing-settings";
import { AdminOnly } from "@/components/settings/admin-only";
import { isSelfHosted } from "@/lib/self-hosted";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("billing") };
}

export default function BillingSettingsPage() {
  if (isSelfHosted()) notFound();

  return (
    <AdminOnly>
      <BillingSettings />
    </AdminOnly>
  );
}
