import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PasswordGate } from "@/components/public-status/password-gate";
import { PublicHistoryView } from "@/components/public-status/public-history-view";
import { getPublicStatusHistory } from "@/lib/public-status";

export async function generateMetadata({ params }: PageProps<"/status/[slug]/history">): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicStatusHistory(slug, 1);

  return result?.kind === "history" ? { title: { absolute: result.history.title } } : {};
}

export default async function PublicStatusHistoryPage({ params, searchParams }: PageProps<"/status/[slug]/history">) {
  const { slug } = await params;
  const { page } = await searchParams;
  const number = Math.max(1, Number.parseInt(typeof page === "string" ? page : "1", 10) || 1);
  const result = await getPublicStatusHistory(slug, number);

  if (!result) {
    notFound();
  }

  if (result.kind === "locked") {
    return <PasswordGate slug={result.slug} title={result.title} />;
  }

  return (
    <PublicHistoryView
      history={result.history}
      page={result.page}
      lastPage={result.lastPage}
      base={`/status/${slug}`}
    />
  );
}
