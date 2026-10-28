"use client";

import Script from "next/script";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { PaddleEnvironment } from "@/lib/paddle";
import { checkoutSuccessUrl, initializePaddle, onPaddleEvent, PADDLE_JS_URL } from "@/lib/paddle-js";

/**
 * Paddle Checkout over this page. Paddle sends the customer here with the
 * transaction in ?_ptxn= (the default payment link); once initialized,
 * Paddle.js opens the checkout for it.
 */
export function PaddleCheckout({
  token,
  environment,
  transactionId,
}: {
  token: string;
  environment: PaddleEnvironment;
  transactionId: string;
}) {
  const t = useTranslations("marketing.checkout");
  const [failed, setFailed] = useState(false);

  const open = () => {
    const paddle = window.Paddle;

    if (!paddle) {
      setFailed(true);
      return;
    }

    const successUrl = checkoutSuccessUrl(transactionId, window.location.origin);
    const cancelUrl = new URL("/subscriptions/cancel", window.location.origin).toString();

    onPaddleEvent((event) => {
      if (event.name === "checkout.closed") {
        window.location.assign(cancelUrl);
      }
    });

    // Initialized on an earlier page (the plans page) Paddle does not look at
    // ?_ptxn= again: open the checkout by hand.
    if (!initializePaddle(paddle, { token, environment, successUrl })) {
      paddle.Checkout.open({ transactionId, settings: { successUrl } });
    }
  };

  return (
    <>
      <Script src={PADDLE_JS_URL} strategy="afterInteractive" onReady={open} onError={() => setFailed(true)} />
      {failed ? (
        <p role="alert" className="text-sm text-down">
          {t("loadFailed")}
        </p>
      ) : null}
    </>
  );
}
