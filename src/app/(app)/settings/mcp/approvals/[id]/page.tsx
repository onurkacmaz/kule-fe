import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { McpApprovalReview } from "@/components/settings/mcp-approvals";
import { getSession } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("mcp.approvals");
  return { title: t("reviewTitle") };
}

export default async function McpApprovalPage({ params, searchParams }: PageProps<"/settings/mcp/approvals/[id]">) {
  const [{ id }, { organization }] = await Promise.all([params, searchParams]);
  if (organization === undefined) return <McpApprovalReview id={id} />;
  if (typeof organization !== "string") notFound();

  const query = new URLSearchParams({ organization });
  const session = await getSession(`/settings/mcp/approvals/${encodeURIComponent(id)}?${query}`);
  const selected = session.organizations.find(({ id }) => id === organization);
  if (!selected) notFound();

  return <McpApprovalReview id={id} organizationId={selected.id} organizationName={selected.name} />;
}
