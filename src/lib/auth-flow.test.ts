import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { applySignInResult } from "./auth-flow";
import { readOAuthCookie, setOAuthCookie } from "./session-cookies";

function request(cookies: Record<string, string> = {}) {
  const req = new NextRequest("http://localhost:3000/api/auth/oauth/google/callback", {
    headers: { host: "kule.watch", "x-forwarded-proto": "https" },
  });
  for (const [name, value] of Object.entries(cookies)) {
    req.cookies.set(name, value);
  }
  return req;
}

function location(response: NextResponse) {
  const url = new URL(response.headers.get("location") ?? "");
  return { origin: url.origin, path: url.pathname, params: url.searchParams };
}

describe("applySignInResult", () => {
  it("sets the session cookie and goes to next when authenticated", () => {
    const response = applySignInResult(request(), { result: "authenticated", token: "tok" }, "/monitors");

    expect(response.cookies.get("um_session")?.value).toBe("tok");
    expect(location(response)).toMatchObject({ origin: "https://kule.watch", path: "/monitors" });
  });

  it("sends a new user straight to next, like a password sign-up", () => {
    const response = applySignInResult(
      request(),
      { result: "authenticated", token: "tok", new_user: true },
      "/invitations/abc",
    );

    expect(location(response).path).toBe("/invitations/abc");
    expect(response.cookies.get("um_session")?.value).toBe("tok");
  });

  it("adopts the account's language when the browser has none", () => {
    const response = applySignInResult(request(), { result: "authenticated", token: "tok", locale: "en" }, "/");

    expect(response.cookies.get("NEXT_LOCALE")?.value).toBe("en");
  });

  it("ignores an account language the interface does not offer", () => {
    const response = applySignInResult(request(), { result: "authenticated", token: "tok", locale: "tr" }, "/");

    expect(response.cookies.get("NEXT_LOCALE")).toBeUndefined();
  });

  it("sets the challenge cookie and goes to the two-factor step", () => {
    const response = applySignInResult(request(), { result: "two_factor_required", token: "jwt" }, "/monitors");

    expect(response.cookies.get("um_2fa")?.value).toBe("jwt");
    expect(response.cookies.get("um_session")).toBeUndefined();
    const target = location(response);
    expect(target.path).toBe("/two-factor");
    expect(target.params.get("next")).toBe("/monitors");
  });

  it("sets the link cookie and goes to the linking page", () => {
    const response = applySignInResult(
      request(),
      { result: "link_required", ticket: "tkt", email: "a@example.com", provider: "github", methods: ["password"] },
      "/monitors",
    );

    expect(response.cookies.get("um_link")?.value).toBe("tkt");
    const target = location(response);
    expect(target.path).toBe("/link-account");
    expect(target.params.get("provider")).toBe("github");
    expect(target.params.get("email")).toBe("a@example.com");
    expect(target.params.get("methods")).toBe("password");
    expect(target.params.get("next")).toBe("/monitors");
  });

  it("goes to the security settings once a provider is connected", () => {
    const response = applySignInResult(request(), { result: "connected", provider: "google" }, "/settings/security");

    const target = location(response);
    expect(target.path).toBe("/settings/security");
    expect(target.params.get("connected")).toBe("google");
  });

  it("never redirects off site", () => {
    const response = applySignInResult(request(), { result: "authenticated", token: "tok" }, "//evil.com");

    expect(location(response)).toMatchObject({ origin: "https://kule.watch", path: "/dashboard" });
  });
});

describe("oauth cookie", () => {
  it("round-trips its value", () => {
    const response = NextResponse.json({});
    setOAuthCookie(response, { state: "s", provider: "google", intent: "login", next: "/x" });
    const value = response.cookies.get("um_oauth")?.value ?? "";

    expect(readOAuthCookie(request({ um_oauth: value }))).toEqual({
      state: "s",
      provider: "google",
      intent: "login",
      next: "/x",
    });
  });

  it.each([
    "not json",
    "{}",
    JSON.stringify({ state: "s", provider: "gitlab", intent: "login" }),
    JSON.stringify({ state: "s", provider: "google", intent: "admin" }),
  ])("rejects a malformed value: %s", (value) => {
    expect(readOAuthCookie(request({ um_oauth: value }))).toBeNull();
  });

  it("is null without the cookie", () => {
    expect(readOAuthCookie(request())).toBeNull();
  });
});
