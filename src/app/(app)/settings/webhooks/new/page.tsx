import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminOnly } from "@/components/settings/admin-only";
import { WebhookForm } from "@/components/webhooks/webhook-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("webhooks.form");
  return { title: t("createTitle") };
}

export default function NewWebhookPage() {
  return (
    <AdminOnly>
      <WebhookForm />
    </AdminOnly>
  );
}
