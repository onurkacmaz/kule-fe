import { describe, expect, it } from "vitest";

import type { SignInMethods } from "@/lib/api/types";

import { defaultPasskeyName, isLastMethod, methodCount } from "./sign-in-methods";

function methods(overrides: Partial<SignInMethods> = {}): SignInMethods {
  return {
    has_password: false,
    email_verified: true,
    two_factor_enabled: false,
    passkeys: [],
    providers: [],
    available_providers: ["google", "github"],
    ...overrides,
  };
}

const passkey = (id: string) => ({ id, name: id, created_at: "2026-12-01T00:00:00Z", last_used_at: null });
const google = { provider: "google" as const, email: "a@example.com", connected_at: "2026-12-01T00:00:00Z" };
const github = { provider: "github" as const, email: "a@example.com", connected_at: "2026-12-01T00:00:00Z" };

describe("methodCount", () => {
  it("counts the password, each passkey and each provider", () => {
    expect(
      methodCount(methods({ has_password: true, passkeys: [passkey("a"), passkey("b")], providers: [google] })),
    ).toBe(4);
    expect(methodCount(methods())).toBe(0);
  });
});

describe("isLastMethod", () => {
  it("is true for the only provider of a password-less account", () => {
    expect(isLastMethod(methods({ providers: [google] }))).toBe(true);
  });

  it("is true for the only passkey of a password-less account", () => {
    expect(isLastMethod(methods({ passkeys: [passkey("a")] }))).toBe(true);
  });

  it("is false once there is a second way in", () => {
    expect(isLastMethod(methods({ providers: [google, github] }))).toBe(false);
    expect(isLastMethod(methods({ has_password: true, providers: [google] }))).toBe(false);
    expect(isLastMethod(methods({ passkeys: [passkey("a")], providers: [google] }))).toBe(false);
  });
});

describe("defaultPasskeyName", () => {
  it.each([
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Chrome on macOS",
    ],
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      "Safari on iPhone",
    ],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0", "Firefox on Windows"],
    [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
      "Edge on Windows",
    ],
    [
      "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
      "Chrome on Android",
    ],
  ])("names %s as %s", (userAgent, name) => {
    expect(defaultPasskeyName(userAgent)).toBe(name);
  });

  it("falls back to a plain name", () => {
    expect(defaultPasskeyName("curl/8.0")).toBe("Passkey");
  });
});
