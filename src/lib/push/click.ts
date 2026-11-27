import { ACKNOWLEDGEMENT_TOKEN } from "@/lib/acknowledgement";

import type { PushPayload } from "./payload";

/** Where a notification click takes the user. */
export interface NotificationClick {
  /** The address to open (or the window to focus) for the user. */
  open: string;
  /**
   * The endpoint to POST first, when the Acknowledge action was chosen. The
   * signed link lets whoever holds the notification acknowledge the
   * incident without signing in.
   */
  acknowledge: string | null;
}

/**
 * Routes a notification click: open the incident the alert is about, and
 * acknowledge it first when the action was chosen. An address outside the
 * app is refused, so a tampered payload cannot phish the user.
 */
export function onNotificationClick(
  payload: PushPayload | null,
  action: string | null | undefined,
  origin: string,
): NotificationClick {
  const open = sameOrigin(payload?.url, origin) ?? "/dashboard";
  const acknowledge = action === "ack" ? acknowledgementRequest(payload?.acknowledge_url) : null;

  return { open, acknowledge };
}

/**
 * The public acknowledgement endpoint of the alert's link, or null when the
 * link is missing or malformed.
 */
function acknowledgementRequest(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  const token = url.split("/").pop() ?? "";

  return ACKNOWLEDGEMENT_TOKEN.test(token) ? `/api/incident-acknowledgements/${token}` : null;
}

/** An address inside the app, or null when it points elsewhere. */
function sameOrigin(url: string | null | undefined, origin: string): string | null {
  if (!url) {
    return null;
  }

  try {
    const target = new URL(url, origin);

    return target.origin === origin ? `${target.pathname}${target.search}${target.hash}` : null;
  } catch {
    return null;
  }
}
