import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PlansView } from "@/components/billing/plans-view";
import { getLegalDetails } from "@/lib/legal";
import { paddleEnvironment } from "@/lib/paddle";
import { isSelfHosted } from "@/lib/self-hosted";

// The Paddle settings and the contact e-mail are read on each request, so they change without a rebuild.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.plans");
  return { title: t("title") };
}

export default async function PlansPage() {
  if (isSelfHosted()) notFound();

  const token = process.env.PADDLE_CLIENT_TOKEN?.trim();
  const { email } = await getLegalDetails();

  return (
    <PlansView
      paddle={token ? { token, environment: paddleEnvironment(process.env.PADDLE_ENVIRONMENT) } : null}
      contactEmail={email}
    />
  );
}
