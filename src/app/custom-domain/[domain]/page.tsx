import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";

import { PasswordGate } from "@/components/public-status/password-gate";
import { PublicStatusView } from "@/components/public-status/public-status-view";
import { getPublicStatusPageByDomain } from "@/lib/public-status";

/**
 * The status page of a customer's domain. The proxy rewrites "/" on such a
 * domain here; the path is not reachable from the app's own hosts.
 */
export async function generateMetadata({ params }: PageProps<"/custom-domain/[domain]">): Promise<Metadata> {
  const { domain } = await params;
  const result = await getPublicStatusPageByDomain(decodeURIComponent(domain), await getLocale());

  if (!result) {
    return {};
  }

  if (result.kind === "locked") {
    return { title: { absolute: result.title }, robots: { index: false } };
  }

  const page = result.page;

  return {
    title: { absolute: page.title },
    description: page.description ?? undefined,
    alternates: { canonical: `https://${page.custom_domain ?? decodeURIComponent(domain)}` },
  };
}

export default async function CustomDomainStatusPage({ params }: PageProps<"/custom-domain/[domain]">) {
  const { domain } = await params;
  const result = await getPublicStatusPageByDomain(decodeURIComponent(domain), await getLocale());

  if (!result) {
    notFound();
  }

  if (result.kind === "locked") {
    return <PasswordGate slug={result.slug} title={result.title} />;
  }

  return <PublicStatusView page={result.page} historyHref="/history" />;
}
