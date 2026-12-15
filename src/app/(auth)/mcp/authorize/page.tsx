import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth/auth-card";
import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope } from "@/lib/api/types";
import { SESSION_COOKIE } from "@/lib/config";
import { isMcpId, mcpConsentPath, type McpConsentTransaction } from "@/lib/mcp-consent";

import { ConsentForm } from "./consent-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("mcp.consent");

  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function McpConsentPage({ searchParams }: PageProps<"/mcp/authorize">) {
  const { transaction } = await searchParams;
  const t = await getTranslations("mcp.consent");

  if (!isMcpId(transaction)) return <AuthCard title={t("title")} description={t("errors.expired")} />;

  const next = encodeURIComponent(mcpConsentPath(transaction));
  if (!(await cookies()).has(SESSION_COOKIE)) redirect(`/login?next=${next}`);

  let details: McpConsentTransaction;

  try {
    ({ data: details } = await backend<Envelope<McpConsentTransaction>>(`/mcp/oauth/transactions/${transaction}`, {
      organizationId: null,
    }));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(`/api/auth/logout?reason=expired&next=${next}`);
    }

    const message = error instanceof ApiError && [404, 409, 410].includes(error.status) ? "expired" : "unavailable";
    return <AuthCard title={t("title")} description={t(`errors.${message}`)} />;
  }

  return (
    <AuthCard title={t("title")} description={t("description", { client: details.client_name })}>
      <ConsentForm key={transaction} transaction={transaction} details={details} />
    </AuthCard>
  );
}
