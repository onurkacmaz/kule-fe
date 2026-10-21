import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CheckoutResult } from "@/components/billing/checkout-result";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.checkout");
  return { title: t("successTitle") };
}

export default function CheckoutSuccessPage() {
  return <CheckoutResult outcome="success" />;
}
