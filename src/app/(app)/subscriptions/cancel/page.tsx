import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CheckoutResult } from "@/components/billing/checkout-result";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.checkout");
  return { title: t("cancelTitle") };
}

export default function CheckoutCancelPage() {
  return <CheckoutResult outcome="cancel" />;
}
