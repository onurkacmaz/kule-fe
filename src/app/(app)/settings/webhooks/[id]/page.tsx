import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminOnly } from "@/components/settings/admin-only";
import { WebhookDetail } from "@/components/webhooks/webhook-detail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("webhooks") };
}

export default async function WebhookPage({ params }: PageProps<"/settings/webhooks/[id]">) {
  const { id } = await params;

  return (
    <AdminOnly>
      <WebhookDetail id={id} />
    </AdminOnly>
  );
}
