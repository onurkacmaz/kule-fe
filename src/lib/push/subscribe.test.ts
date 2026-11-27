// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/client", () => ({ api }));

import { subscribeToPush, unsubscribeFromPush } from "./subscribe";

const VAPID_KEY = "BHEPhd6-sNHs_lDo_Q4rpYfs_RhhsLk6579vPyY1hDfqT-Sj4CoSzRMklwmo0B_K0XDfi_g0_hckHecYZLIhgG8";
const P256DH = "BQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const AUTH = "c2VydmVy";
const SUBSCRIPTION_ID = "018ef4a1-2b3c-4d5e-8f90-123456789abc";

function buffer(base64url: string): ArrayBuffer {
  const binary = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));

  return Uint8Array.from(binary, (character) => character.charCodeAt(0)).buffer;
}

interface BrowserOptions {
  permission?: "granted" | "denied" | "default";
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  standalone?: boolean;
  serviceWorker?: boolean;
  /** A subscription the browser already holds: an empty object means one with the default endpoint. */
  existing?: { endpoint?: string } | null;
}

/** A browser with the given service worker, push manager and notification permission. */
function fakeBrowser({
  permission = "granted",
  userAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36",
  platform = "MacIntel",
  maxTouchPoints = 0,
  standalone = false,
  serviceWorker = true,
  existing = null,
}: BrowserOptions = {}) {
  const subscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/0:kule-test-device",
    getKey: vi.fn((name: string) => (name === "p256dh" ? buffer(P256DH) : buffer(AUTH))),
    unsubscribe: vi.fn(async () => true),
  };

  // The last options pushManager.subscribe was given, for assertions.
  let subscribeOptions: PushSubscriptionOptionsInit | undefined;

  const pushManager = {
    // An existing subscription the browser already holds, if any.
    getSubscription: vi.fn(async () => (existing === null ? null : { ...subscription, ...existing })),
    subscribe: vi.fn(async (options: PushSubscriptionOptionsInit) => {
      subscribeOptions = options;

      return subscription;
    }),
  };

  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: serviceWorker
      ? { register: vi.fn(async () => ({ pushManager })), getRegistration: vi.fn(async () => ({ pushManager })) }
      : undefined,
  });

  Object.defineProperty(window, "PushManager", {
    configurable: true,
    value: serviceWorker ? class PushManager {} : undefined,
  });
  if (!serviceWorker) {
    delete (window as { PushManager?: unknown }).PushManager;
  }

  Object.defineProperty(navigator, "userAgent", { configurable: true, get: () => userAgent });
  Object.defineProperty(navigator, "platform", { configurable: true, get: () => platform });
  Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, get: () => maxTouchPoints });
  Object.defineProperty(navigator, "standalone", { configurable: true, value: standalone });

  window.matchMedia = vi.fn().mockReturnValue({ matches: standalone });

  Object.defineProperty(globalThis, "Notification", {
    configurable: true,
    value: { permission, requestPermission: vi.fn(async () => permission) },
  });

  return { subscription, pushManager, subscribeOptions: () => subscribeOptions };
}

beforeEach(() => {
  localStorage.clear();
  api.mockReset();
  api.mockImplementation(async (path: string) => {
    if (path === "/push/config") {
      return { data: { enabled: true, public_key: VAPID_KEY } };
    }

    if (path === "/push-subscriptions") {
      return { data: { id: SUBSCRIPTION_ID } };
    }

    return { data: null };
  });
});

describe("subscribeToPush", () => {
  it("stores this device and remembers the subscription", async () => {
    const { pushManager, subscribeOptions } = fakeBrowser();

    await expect(subscribeToPush()).resolves.toBe("subscribed");

    expect(pushManager.subscribe).toHaveBeenCalledTimes(1);

    const options = subscribeOptions()!;

    expect(options.userVisibleOnly).toBe(true);
    expect(new Uint8Array(options.applicationServerKey as ArrayBufferLike)).toHaveLength(65);

    expect(api).toHaveBeenCalledWith("/push-subscriptions", {
      method: "POST",
      body: {
        endpoint: "https://fcm.googleapis.com/fcm/send/0:kule-test-device",
        keys: { p256dh: P256DH, auth: AUTH },
      },
    });
    expect(localStorage.getItem("um_push_subscription")).toBe(SUBSCRIPTION_ID);
  });

  it("reuses the subscription the browser already holds", async () => {
    const { pushManager } = fakeBrowser({ existing: { endpoint: "https://fcm.googleapis.com/fcm/send/0:kept" } });

    await expect(subscribeToPush()).resolves.toBe("subscribed");

    expect(pushManager.subscribe).not.toHaveBeenCalled();
    expect(api).toHaveBeenCalledWith(
      "/push-subscriptions",
      expect.objectContaining({
        method: "POST",
        body: expect.objectContaining({ endpoint: "https://fcm.googleapis.com/fcm/send/0:kept" }),
      }),
    );
  });

  it("returns denied when the user does not allow notifications", async () => {
    fakeBrowser({ permission: "denied" });

    await expect(subscribeToPush()).resolves.toBe("denied");
    expect(api).not.toHaveBeenCalledWith("/push-subscriptions", expect.anything());
    expect(localStorage.getItem("um_push_subscription")).toBeNull();
  });

  it("returns unsupported on a browser without a service worker", async () => {
    fakeBrowser({ serviceWorker: false });

    await expect(subscribeToPush()).resolves.toBe("unsupported");
    expect(api).not.toHaveBeenCalled();
  });

  it("returns unsupported, without a permission prompt, when the server cannot push", async () => {
    fakeBrowser();
    api.mockImplementation(async (path: string) =>
      path === "/push/config" ? { data: { enabled: false, public_key: null } } : { data: null },
    );

    await expect(subscribeToPush()).resolves.toBe("unsupported");

    expect(globalThis.Notification.requestPermission).not.toHaveBeenCalled();
    expect(api).not.toHaveBeenCalledWith("/push-subscriptions", expect.anything());
  });

  it("tells an iPhone that is not installed to add the app to the home screen first", async () => {
    fakeBrowser({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
      platform: "iPhone",
      standalone: false,
    });

    await expect(subscribeToPush()).resolves.toBe("needs-install");
    expect(globalThis.Notification.requestPermission).not.toHaveBeenCalled();
    expect(api).not.toHaveBeenCalled();
  });
});

describe("unsubscribeFromPush", () => {
  it("removes the stored subscription and tells the browser to stop", async () => {
    fakeBrowser({ existing: {} });
    localStorage.setItem("um_push_subscription", SUBSCRIPTION_ID);

    await expect(unsubscribeFromPush()).resolves.toBeUndefined();

    expect(api).toHaveBeenCalledWith(`/push-subscriptions/${SUBSCRIPTION_ID}`, { method: "DELETE" });
    expect(localStorage.getItem("um_push_subscription")).toBeNull();
  });

  it("still unsubscribes the browser when the stored id is gone", async () => {
    const { subscription } = fakeBrowser({ existing: {} });

    await expect(unsubscribeFromPush()).resolves.toBeUndefined();

    expect(api).not.toHaveBeenCalled();
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });
});
