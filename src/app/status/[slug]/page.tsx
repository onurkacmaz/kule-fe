import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";

import { PasswordGate } from "@/components/public-status/password-gate";
import { PublicStatusView } from "@/components/public-status/public-status-view";
import { getPublicStatusPage } from "@/lib/public-status";

export async function generateMetadata({ params }: PageProps<"/status/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicStatusPage(slug, await getLocale());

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
    // Search engines list the page under the customer's own domain.
    alternates: page.custom_domain ? { canonical: `https://${page.custom_domain}` } : undefined,
  };
}

export default async function PublicStatusPage({ params }: PageProps<"/status/[slug]">) {
  const { slug } = await params;
  const result = await getPublicStatusPage(slug, await getLocale());

  if (!result) {
    notFound();
  }

  if (result.kind === "locked") {
    return <PasswordGate slug={result.slug} title={result.title} />;
  }

  return <PublicStatusView page={result.page} />;
}
