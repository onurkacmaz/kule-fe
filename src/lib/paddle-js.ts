import type { PaddleEnvironment } from "@/lib/paddle";

export interface PaddleEvent {
  name?: string;
}

interface CheckoutSettings {
  successUrl?: string;
}

/** The part of Paddle.js (https://cdn.paddle.com/paddle/v2/paddle.js) the app uses. */
export interface PaddleJs {
  Initialized?: boolean;
  Environment: { set: (environment: "sandbox") => void };
  Initialize: (options: {
    token: string;
    checkout?: { settings?: CheckoutSettings };
    eventCallback?: (event: PaddleEvent) => void;
  }) => void;
  Checkout: { open: (options: { transactionId: string; settings?: CheckoutSettings }) => void };
}

declare global {
  interface Window {
    Paddle?: PaddleJs;
  }
}

export const PADDLE_JS_URL = "https://cdn.paddle.com/paddle/v2/paddle.js";

let listener: ((event: PaddleEvent) => void) | null = null;

/**
 * What the current page does with Paddle's events. Paddle.js is initialized
 * once per page load, so its callback hands every event to this listener.
 */
export function onPaddleEvent(next: ((event: PaddleEvent) => void) | null): void {
  listener = next;
}

/**
 * Initialize Paddle.js unless it already is, and tell whether this call did.
 * On a fresh initialization Paddle opens the checkout of ?_ptxn= by itself.
 */
export function initializePaddle(
  paddle: PaddleJs,
  { token, environment, successUrl }: { token: string; environment: PaddleEnvironment; successUrl?: string },
): boolean {
  if (paddle.Initialized) {
    return false;
  }

  if (environment === "sandbox") {
    paddle.Environment.set("sandbox");
  }

  paddle.Initialize({
    token,
    ...(successUrl ? { checkout: { settings: { successUrl } } } : {}),
    eventCallback: (event) => listener?.(event),
  });

  return true;
}

/** Where a completed checkout of the transaction returns to. */
export function checkoutSuccessUrl(transactionId: string, origin: string): string {
  const url = new URL("/subscriptions/success", origin);
  url.searchParams.set("session_id", transactionId);
  return url.toString();
}
