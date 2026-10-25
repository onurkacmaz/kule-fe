import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AcknowledgeByLink } from "@/components/incidents/acknowledge-by-link";
import { SubscriptionResult } from "@/components/public-status/subscription-result";
import { ACKNOWLEDGEMENT_TOKEN, type AcknowledgementSummary } from "@/lib/acknowledgement";
import { backend } from "@/lib/api/server";
import type { Envelope } from "@/lib/api/types";

export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };

/** The page behind the Acknowledge button of outage alerts. Opening it changes nothing. */
export default async function AcknowledgePage({ params }: PageProps<"/acknowledge/[token]">) {
  const { token } = await params;
  const t = await getTranslations("acknowledgeLink");
  const incident = ACKNOWLEDGEMENT_TOKEN.test(token)
    ? await backend<Envelope<AcknowledgementSummary>>(`/public/incident-acknowledgements/${token}`, {
        token: null,
        organizationId: null,
        forwardClient: false,
      })
        .then((result) => result.data)
        .catch(() => null)
    : null;

  if (!incident) {
    return (
      <SubscriptionResult
        ok={false}
        title={t("invalid.title")}
        description={t("invalid.description")}
        href="/"
        linkLabel={t("home")}
      />
    );
  }

  return <AcknowledgeByLink token={token} incident={incident} />;
}
