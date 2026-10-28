import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { PaddleCheckout } from "@/components/billing/paddle-checkout";
import { APP_NAME } from "@/lib/config";
import { isTransactionId, paddleEnvironment } from "@/lib/paddle";

// The Paddle settings are read on each request, so they change without a rebuild.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.checkout");

  return { title: t("title", { app: APP_NAME }), robots: { index: false } };
}

/**
 * The default payment link set in Paddle: the API answers a checkout with
 * this page's address and the transaction in ?_ptxn=, and Paddle.js opens
 * Paddle Checkout over it.
 */
export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const t = await getTranslations("marketing.checkout");
  const { _ptxn } = await searchParams;
  const transactionId = isTransactionId(_ptxn) ? _ptxn : null;
  const token = process.env.PADDLE_CLIENT_TOKEN?.trim() ?? "";
  const ready = token !== "" && transactionId !== null;

  return (
    <section className="mx-auto grid max-w-2xl gap-4 px-4 py-16 sm:px-6 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight text-balance">{t("title", { app: APP_NAME })}</h1>
      <p className="text-pretty text-muted-foreground">{t("description", { app: APP_NAME })}</p>
      <p className="text-pretty text-muted-foreground">{ready ? t("opening") : t("unavailable")}</p>
      <noscript>
        <p className="text-sm">{t("noscript")}</p>
      </noscript>
      <p>
        <Link href="/plans" className="text-sm underline underline-offset-4 hover:text-foreground">
          {t("back")}
        </Link>
      </p>
      {ready && transactionId ? (
        <PaddleCheckout
          token={token}
          environment={paddleEnvironment(process.env.PADDLE_ENVIRONMENT)}
          transactionId={transactionId}
        />
      ) : null}
    </section>
  );
}
