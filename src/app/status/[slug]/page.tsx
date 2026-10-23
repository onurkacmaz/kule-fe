import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";

import { PublicStatusView } from "@/components/public-status/public-status-view";
import { getPublicStatusPage } from "@/lib/public-status";

export async function generateMetadata({ params }: PageProps<"/status/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublicStatusPage(slug, await getLocale());

  if (!page) {
    return {};
  }

  return {
    title: { absolute: page.title },
    description: page.description ?? undefined,
    // Search engines list the page under the customer's own domain.
    alternates: page.custom_domain ? { canonical: `https://${page.custom_domain}` } : undefined,
  };
}

export default async function PublicStatusPage({ params }: PageProps<"/status/[slug]">) {
  const { slug } = await params;
  const page = await getPublicStatusPage(slug, await getLocale());

  if (!page) {
    notFound();
  }

  return <PublicStatusView page={page} />;
}
