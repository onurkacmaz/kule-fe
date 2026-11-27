/**
 * The message the Kule API signs and encrypts into every Web Push
 * notification: short, in the language of the organization, with the links
 * the service worker acts on (see `public/sw.js`).
 */
export interface PushPayload {
  title: string;
  body: string | null;
  /** The incident or monitor the alert is about. */
  url: string | null;
  /** Acknowledges the incident without signing in (outages and escalations). */
  acknowledge_url: string | null;
  acknowledge_label: string | null;
  /** Replaces the notification of the same incident, so recovery covers outage. */
  tag: string | null;
}

/** What the service worker hands `showNotification` for an alert. */
export interface PushNotificationOptions {
  body: string | undefined;
  tag: string | undefined;
  /** The payload itself, so `notificationclick` can act on it. */
  data: PushPayload | null;
  actions: { action: string; title: string }[];
}

/**
 * Parses the JSON the backend sends as the push message data. Returns null
 * when there is nothing worth showing: the worker then keeps a plain
 * notification instead.
 */
export function parsePushPayload(raw: unknown): PushPayload | null {
  if (typeof raw !== "string" || raw.length === 0) {
    return null;
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null) {
    return null;
  }

  const candidate = parsed as Record<string, unknown>;

  if (typeof candidate.title !== "string" || candidate.title.trim() === "") {
    return null;
  }

  return {
    title: candidate.title,
    body: text(candidate.body),
    url: text(candidate.url),
    acknowledge_url: text(candidate.acknowledge_url),
    acknowledge_label: text(candidate.acknowledge_label),
    tag: text(candidate.tag),
  };
}

/**
 * The notification the user sees: the cause as the body, the incident's tag
 * to replace an older notification, and an Acknowledge action whenever the
 * alert carries the link for it.
 */
export function notificationOptions(payload: PushPayload | null): PushNotificationOptions {
  return {
    body: payload?.body ?? undefined,
    tag: payload?.tag ?? undefined,
    data: payload,
    actions:
      payload?.acknowledge_url !== null && payload?.acknowledge_url !== undefined
        ? [{ action: "ack", title: payload.acknowledge_label ?? "Acknowledge" }]
        : [],
  };
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}
