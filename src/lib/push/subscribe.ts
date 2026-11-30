import { api } from "@/lib/api/client";
import type { Envelope, PushConfig } from "@/lib/api/types";

/** What turning on push on this device came back with. */
export type PushSubscribeResult = "subscribed" | "denied" | "unsupported" | "needs-install";

/** The id of this device's subscription, kept to turn the alerts off again. */
export const SUBSCRIPTION_KEY = "um_push_subscription";

/**
 * Turns on native notifications for this device: registers the service
 * worker, asks for permission, subscribes to the push service and stores
 * the subscription on the server. On iOS, only an installed app (a PWA on
 * the home screen) can receive push, so it says so instead.
 */
export async function subscribeToPush(): Promise<PushSubscribeResult> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "unsupported";
  }

  if (isIOS() && !isInstalled()) {
    return "needs-install";
  }

  // Ask nothing before the server says it can push.
  const config = await api<Envelope<PushConfig>>("/push/config");

  if (!config.data.enabled) {
    return "unsupported";
  }

  const registration = await navigator.serviceWorker.register("/sw.js");

  if ((await Notification.requestPermission()) !== "granted") {
    return "denied";
  }

  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey(config.data.public_key ?? ""),
    }));

  const stored = await api<Envelope<{ id: string }>>("/push-subscriptions", {
    method: "POST",
    body: {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: toBase64Url(subscription.getKey("p256dh")),
        auth: toBase64Url(subscription.getKey("auth")),
      },
    },
  });

  localStorage.setItem(SUBSCRIPTION_KEY, stored.data.id);

  return "subscribed";
}

/**
 * Turns the alerts of this device off: the stored subscription is deleted
 * right away, and the browser's own subscription is dropped. When the
 * stored id is gone the endpoint simply expires with the next push.
 */
export async function unsubscribeFromPush(): Promise<void> {
  const id = localStorage.getItem(SUBSCRIPTION_KEY);

  if (id !== null) {
    localStorage.removeItem(SUBSCRIPTION_KEY);
    await api(`/push-subscriptions/${id}`, { method: "DELETE" }).catch(() => null);
  }

  if (!("serviceWorker" in navigator)) {
    return;
  }

  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();

  await subscription?.unsubscribe();
}

/** The id of this device's subscription, when it has one. */
export function storedPushSubscriptionId(): string | null {
  try {
    return localStorage.getItem(SUBSCRIPTION_KEY);
  } catch {
    return null;
  }
}

/** An iPhone, an iPad, or an iPadOS tab that pretends to be desktop Safari. */
export function isIOS(): boolean {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

/** Whether the app runs installed (from the home screen), not in a browser tab. */
export function isInstalled(): boolean {
  const standalone = navigator as Navigator & { standalone?: boolean };

  return window.matchMedia("(display-mode: standalone)").matches || standalone.standalone === true;
}

/** The VAPID public key in the byte form `pushManager.subscribe` expects. */
function applicationServerKey(base64url: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64url.length % 4)) % 4);
  const normalized = (base64url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized);
  const bytes = new Uint8Array(raw.length);

  for (let index = 0; index < raw.length; index++) {
    bytes[index] = raw.charCodeAt(index);
  }

  return bytes;
}

/** The byte form the server expects the subscription keys in. */
function toBase64Url(value: ArrayBuffer | null): string | null {
  if (value === null) {
    return null;
  }

  const bytes = new Uint8Array(value);
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
