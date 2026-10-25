import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { SubscriptionResult } from "@/components/public-status/subscription-result";
import { backend } from "@/lib/api/server";

export const metadata: Metadata = { robots: { index: false } };

const TOKEN = /^[A-Za-z0-9]{40}$/;

export default async function SubscriptionPage({
  params,
}: PageProps<"/status/[slug]/subscriptions/[token]/unsubscribe">) {
  const { slug, token } = await params;
  const t = await getTranslations("publicStatus.subscriptions");
  const ok =
    TOKEN.test(token) &&
    (await backend(`/public/status-page-subscriptions/${token}`, {
      method: "DELETE",
      token: null,
      organizationId: null,
      forwardClient: false,
    })
      .then(() => true)
      .catch(() => false));

  return (
    <SubscriptionResult
      ok={ok}
      title={ok ? t("unsubscribe.title") : t("invalid.title")}
      description={ok ? t("unsubscribe.description") : t("invalid.description")}
      href={`/status/${slug}`}
      linkLabel={t("back")}
    />
  );
}
