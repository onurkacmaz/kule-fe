import { describe, expect, it } from "vitest";

import { onNotificationClick } from "./click";
import type { PushPayload } from "./payload";

const origin = "https://app.kule.watch";
const incident = `${origin}/incidents/018ef4a1-2b3c-4d5e-8f90-123456789abc`;
const token = "018ef4a1-2b3c-4d5e-8f90-123456789abc.0123456789abcdef0123456789abcdef01234567";
const acknowledgeUrl = `${origin}/acknowledge/${token}`;

function alert(overrides: Partial<PushPayload> = {}): PushPayload {
  return {
    title: "Checkout is down.",
    body: "Unexpected HTTP status 503.",
    url: incident,
    acknowledge_url: acknowledgeUrl,
    acknowledge_label: "Acknowledge",
    tag: "incident:018ef4a1-2b3c-4d5e-8f90-123456789abc",
    ...overrides,
  };
}

describe("onNotificationClick", () => {
  it("opens the incident the alert is about", () => {
    expect(onNotificationClick(alert(), null, origin)).toEqual({
      open: "/incidents/018ef4a1-2b3c-4d5e-8f90-123456789abc",
      acknowledge: null,
    });
    expect(onNotificationClick(alert(), undefined, origin)).toEqual({
      open: "/incidents/018ef4a1-2b3c-4d5e-8f90-123456789abc",
      acknowledge: null,
    });
  });

  it("acknowledges without signing in when the action was chosen", () => {
    expect(onNotificationClick(alert(), "ack", origin)).toEqual({
      open: "/incidents/018ef4a1-2b3c-4d5e-8f90-123456789abc",
      acknowledge: `/api/incident-acknowledgements/${token}`,
    });
  });

  it("just opens the incident when the link is missing or not a link", () => {
    expect(onNotificationClick({ ...alert(), acknowledge_url: null }, "ack", origin).acknowledge).toBeNull();
    expect(
      onNotificationClick({ ...alert(), acknowledge_url: "https://evil.example/acknowledge/nope" }, "ack", origin),
    ).toEqual({ open: "/incidents/018ef4a1-2b3c-4d5e-8f90-123456789abc", acknowledge: null });
  });

  it("opens the dashboard when the alert carries no address", () => {
    expect(onNotificationClick({ ...alert(), url: null }, "ack", origin)).toEqual({
      open: "/dashboard",
      acknowledge: `/api/incident-acknowledgements/${token}`,
    });
    expect(onNotificationClick(null, null, origin)).toEqual({ open: "/dashboard", acknowledge: null });
  });

  it("refuses to open an address outside the app", () => {
    expect(onNotificationClick({ ...alert(), url: "https://evil.example/phishing" }, null, origin)).toEqual({
      open: "/dashboard",
      acknowledge: null,
    });
  });
});
