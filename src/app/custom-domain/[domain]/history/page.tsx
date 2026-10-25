import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";

import { PasswordGate } from "@/components/public-status/password-gate";
import { PublicHistoryView } from "@/components/public-status/public-history-view";
import { getPublicStatusHistory, getPublicStatusPageByDomain } from "@/lib/public-status";

/** The incident history on a customer's domain; the proxy rewrites "/history" here. */
export default async function CustomDomainHistoryPage({
  params,
  searchParams,
}: PageProps<"/custom-domain/[domain]/history">) {
  const { domain } = await params;
  const { page } = await searchParams;
  const status = await getPublicStatusPageByDomain(decodeURIComponent(domain), await getLocale());

  if (!status) {
    notFound();
  }

  if (status.kind === "locked") {
    return <PasswordGate slug={status.slug} title={status.title} />;
  }

  const number = Math.max(1, Number.parseInt(typeof page === "string" ? page : "1", 10) || 1);
  const result = await getPublicStatusHistory(status.page.slug, number);

  if (!result || result.kind === "locked") {
    notFound();
  }

  return <PublicHistoryView history={result.history} page={result.page} lastPage={result.lastPage} base="/" />;
}
