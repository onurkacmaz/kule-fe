import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PlansView } from "@/components/billing/plans-view";
import { paddleEnvironment } from "@/lib/paddle";

// The Paddle settings are read on each request, so they change without a rebuild.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.plans");
  return { title: t("title") };
}

export default function PlansPage() {
  const token = process.env.PADDLE_CLIENT_TOKEN?.trim();

  return (
    <PlansView paddle={token ? { token, environment: paddleEnvironment(process.env.PADDLE_ENVIRONMENT) } : null} />
  );
}
