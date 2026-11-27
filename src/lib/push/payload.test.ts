import { describe, expect, it } from "vitest";

import { notificationOptions, parsePushPayload } from "./payload";

const alert = JSON.stringify({
  title: "Checkout is down.",
  body: "Unexpected HTTP status 503.",
  url: "https://app.kule.watch/incidents/018ef4a1-2b3c-4d5e-8f90-123456789abc",
  acknowledge_url:
    "https://app.kule.watch/acknowledge/018ef4a1-2b3c-4d5e-8f90-123456789abc.0123456789abcdef0123456789abcdef01234567",
  acknowledge_label: "Acknowledge",
  tag: "incident:018ef4a1-2b3c-4d5e-8f90-123456789abc",
});

describe("parsePushPayload", () => {
  it("reads the alert the backend sends", () => {
    expect(parsePushPayload(alert)).toEqual({
      title: "Checkout is down.",
      body: "Unexpected HTTP status 503.",
      url: "https://app.kule.watch/incidents/018ef4a1-2b3c-4d5e-8f90-123456789abc",
      acknowledge_url:
        "https://app.kule.watch/acknowledge/018ef4a1-2b3c-4d5e-8f90-123456789abc.0123456789abcdef0123456789abcdef01234567",
      acknowledge_label: "Acknowledge",
      tag: "incident:018ef4a1-2b3c-4d5e-8f90-123456789abc",
    });
  });

  it("keeps an alert that only has a title", () => {
    expect(parsePushPayload('{"title":"Checkout is back up."}')).toEqual({
      title: "Checkout is back up.",
      body: null,
      url: null,
      acknowledge_url: null,
      acknowledge_label: null,
      tag: null,
    });
  });

  it.each([
    "no data",
    null,
    undefined,
    "",
    "not json",
    "[]",
    '"a string"',
    "42",
    '{"title":""}',
    '{"title":"   "}',
    '{"title":4}',
    '{"body":"no title"}',
  ])("shows nothing for %s", (raw) => {
    expect(parsePushPayload(raw)).toBeNull();
  });
});

describe("notificationOptions", () => {
  it("carries the body, the tag and the acknowledge action", () => {
    const payload = parsePushPayload(alert);

    expect(notificationOptions(payload)).toEqual({
      body: "Unexpected HTTP status 503.",
      tag: "incident:018ef4a1-2b3c-4d5e-8f90-123456789abc",
      data: payload,
      actions: [{ action: "ack", title: "Acknowledge" }],
    });
  });

  it("offers no action without an acknowledgement link", () => {
    const payload = parsePushPayload('{"title":"Checkout is back up."}');

    expect(notificationOptions(payload)).toEqual({
      body: undefined,
      tag: undefined,
      data: payload,
      actions: [],
    });
  });

  it("keeps the payload reachable for the click, even for a bare fallback", () => {
    expect(notificationOptions(null)).toEqual({ body: undefined, tag: undefined, data: null, actions: [] });
  });
});
