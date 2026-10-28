"use client";

import Script from "next/script";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { PaddleEnvironment } from "@/lib/paddle";

interface PaddleEvent {
  name?: string;
}

interface PaddleJs {
  Environment: { set: (environment: "sandbox") => void };
  Initialize: (options: {
    token: string;
    checkout?: { settings?: { successUrl?: string } };
    eventCallback?: (event: PaddleEvent) => void;
  }) => void;
}

declare global {
  interface Window {
    Paddle?: PaddleJs;
  }
}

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

    const successUrl = new URL("/subscriptions/success", window.location.origin);
    successUrl.searchParams.set("session_id", transactionId);
    const cancelUrl = new URL("/subscriptions/cancel", window.location.origin).toString();

    if (environment === "sandbox") {
      paddle.Environment.set("sandbox");
    }

    paddle.Initialize({
      token,
      checkout: { settings: { successUrl: successUrl.toString() } },
      eventCallback: (event) => {
        if (event.name === "checkout.closed") {
          window.location.assign(cancelUrl);
        }
      },
    });
  };

  return (
    <>
      <Script
        src="https://cdn.paddle.com/paddle/v2/paddle.js"
        strategy="afterInteractive"
        onReady={open}
        onError={() => setFailed(true)}
      />
      {failed ? (
        <p role="alert" className="text-sm text-down">
          {t("loadFailed")}
        </p>
      ) : null}
    </>
  );
}
