import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * A hand-rolled fake rather than vi.fn(): on Vitest 5, a vi.fn() whose async
 * implementation throws fails the test even when the route catches the error.
 */
const api = vi.hoisted(() => ({
  calls: [] as [string, Record<string, unknown>][],
  answers: [] as (() => Promise<unknown>)[],
  last: undefined as (() => Promise<unknown>) | undefined,
}));
vi.mock("@/lib/api/server", () => ({
  backend: (path: string, init: Record<string, unknown>) => {
    api.calls.push([path, init]);
    const answer = api.answers.shift() ?? api.last;
    api.last = answer;
    return answer ? answer() : Promise.reject(new Error(`unexpected call to ${path}`));
  },
}));

/** The API answers the next call with this body; the last answer repeats. */
function respondWith(body: unknown) {
  api.answers.push(async () => body);
}

import { ApiError } from "@/lib/api/errors";

import { GET as callback } from "./[provider]/callback/route";
import { GET as start, POST as startConnect } from "./[provider]/route";

const ORIGIN = "https://kule.watch";

function request(path: string, init: { cookies?: Record<string, string>; method?: string } = {}) {
  const req = new NextRequest(`http://localhost:3000${path}`, {
    method: init.method ?? "GET",
    headers: { host: "kule.watch", "x-forwarded-proto": "https" },
  });
  for (const [name, value] of Object.entries(init.cookies ?? {})) {
    req.cookies.set(name, value);
  }
  return req;
}

const params = (provider: string) => ({ params: Promise.resolve({ provider }) });

function target(response: Response) {
  const url = new URL(response.headers.get("location") ?? "");
  return { origin: url.origin, path: url.pathname, params: url.searchParams };
}

function oauthCookie(value: Record<string, unknown>) {
  return { um_oauth: JSON.stringify(value) };
}

/** True when the response deletes the cookie (an expired Set-Cookie). */
function clears(response: Response, name: string) {
  return (response.headers.getSetCookie?.() ?? []).some(
    (line) => line.startsWith(`${name}=`) && /Expires=Thu, 01 Jan 1970|Max-Age=0/i.test(line),
  );
}

/** The API fails the next call with this error. */
function rejectWith(error: Error) {
  api.answers.push(async () => {
    throw error;
  });
}

beforeEach(() => {
  api.calls = [];
  api.answers = [];
  api.last = undefined;
});

describe("GET /api/auth/oauth/[provider]", () => {
  it("asks the API for the provider URL and remembers the state", async () => {
    respondWith({ data: { url: "https://accounts.google.com/o/oauth2/auth?x=1", state: "st" } });

    const response = await start(request("/api/auth/oauth/google?next=%2Finvitations%2Fabc"), params("google"));

    expect(api.calls[0]).toEqual([
      "/auth/oauth/google/redirect",
      expect.objectContaining({
        method: "POST",
        token: null,
        body: { redirect_uri: `${ORIGIN}/api/auth/oauth/google/callback`, intent: "login" },
      }),
    ]);
    expect(response.headers.get("location")).toBe("https://accounts.google.com/o/oauth2/auth?x=1");
    expect(JSON.parse(response.cookies.get("um_oauth")?.value ?? "{}")).toEqual({
      state: "st",
      provider: "google",
      intent: "login",
      next: "/invitations/abc",
    });
  });

  it("is 404 for an unknown provider", async () => {
    const response = await start(request("/api/auth/oauth/gitlab"), params("gitlab"));

    expect(response.status).toBe(404);
    expect(api.calls).toHaveLength(0);
  });

  it("goes back to the login page when the provider is off", async () => {
    rejectWith(new ApiError(404, "Not Found", null));

    const response = await start(request("/api/auth/oauth/github"), params("github"));

    expect(target(response)).toMatchObject({ path: "/login" });
    expect(target(response).params.get("oauth_error")).toBe("failed");
  });
});

describe("POST /api/auth/oauth/[provider] (connect)", () => {
  it("returns the provider URL with the session token forwarded", async () => {
    respondWith({ data: { url: "https://github.com/login/oauth/authorize?x=1", state: "st" } });

    const response = await startConnect(request("/api/auth/oauth/github", { method: "POST" }), params("github"));

    const [, init] = api.calls[0];
    expect(init.token).toBeUndefined();
    expect(init.body).toEqual({ redirect_uri: `${ORIGIN}/api/auth/oauth/github/callback`, intent: "connect" });
    expect(await response.json()).toEqual({ url: "https://github.com/login/oauth/authorize?x=1" });
    expect(JSON.parse(response.cookies.get("um_oauth")?.value ?? "{}")).toMatchObject({
      intent: "connect",
      next: "/settings/security",
    });
  });

  it("passes a 423 on so the caller can confirm the identity", async () => {
    rejectWith(new ApiError(423, "Confirm your identity to continue.", { data: { confirmation_required: true } }));

    const response = await startConnect(request("/api/auth/oauth/github", { method: "POST" }), params("github"));

    expect(response.status).toBe(423);
    expect(await response.json()).toEqual({ data: { confirmation_required: true } });
  });
});

describe("GET /api/auth/oauth/[provider]/callback", () => {
  const cookie = oauthCookie({ state: "st", provider: "google", intent: "login", next: "/monitors" });

  it("exchanges the code and signs the person in", async () => {
    respondWith({ data: { result: "authenticated", token: "tok", locale: "en" } });

    const response = await callback(
      request("/api/auth/oauth/google/callback?code=c0de&state=st", { cookies: cookie }),
      params("google"),
    );

    expect(api.calls[0]).toEqual([
      "/auth/oauth/google/callback",
      expect.objectContaining({
        method: "POST",
        token: null,
        body: { code: "c0de", state: "st", redirect_uri: `${ORIGIN}/api/auth/oauth/google/callback` },
      }),
    ]);
    expect(target(response)).toMatchObject({ origin: ORIGIN, path: "/monitors" });
    expect(response.cookies.get("um_session")?.value).toBe("tok");
    expect(clears(response, "um_oauth")).toBe(true);
  });

  it("forwards the session token for a connect", async () => {
    respondWith({ data: { result: "connected", provider: "google" } });

    const response = await callback(
      request("/api/auth/oauth/google/callback?code=c&state=st", {
        cookies: oauthCookie({ state: "st", provider: "google", intent: "connect", next: "/settings/security" }),
      }),
      params("google"),
    );

    expect(api.calls[0][1].token).toBeUndefined();
    expect(target(response).path).toBe("/settings/security");
    expect(target(response).params.get("connected")).toBe("google");
  });

  it("is interrupted without the oauth cookie, and the API is not called", async () => {
    const response = await callback(request("/api/auth/oauth/google/callback?code=c&state=st"), params("google"));

    expect(api.calls).toHaveLength(0);
    expect(target(response).path).toBe("/login");
    expect(target(response).params.get("oauth_error")).toBe("interrupted");
  });

  it("sends a signed-in person back to the settings, where connecting starts, when the cookie is gone", async () => {
    const response = await callback(
      request("/api/auth/oauth/google/callback?code=c&state=st", { cookies: { um_session: "tok" } }),
      params("google"),
    );

    expect(api.calls).toHaveLength(0);
    expect(target(response).path).toBe("/settings/security");
    expect(target(response).params.get("oauth_error")).toBe("interrupted");
  });

  it("is interrupted when the state does not match", async () => {
    const response = await callback(
      request("/api/auth/oauth/google/callback?code=c&state=other", { cookies: cookie }),
      params("google"),
    );

    expect(api.calls).toHaveLength(0);
    expect(target(response).params.get("oauth_error")).toBe("interrupted");
    expect(clears(response, "um_oauth")).toBe(true);
  });

  it("is interrupted when the cookie was for another provider", async () => {
    const response = await callback(
      request("/api/auth/oauth/github/callback?code=c&state=st", { cookies: cookie }),
      params("github"),
    );

    expect(api.calls).toHaveLength(0);
    expect(target(response).params.get("oauth_error")).toBe("interrupted");
  });

  it("is cancelled when the person declined at the provider", async () => {
    const response = await callback(
      request("/api/auth/oauth/google/callback?error=access_denied&state=st", { cookies: cookie }),
      params("google"),
    );

    expect(api.calls).toHaveLength(0);
    expect(target(response).path).toBe("/login");
    expect(target(response).params.get("oauth_error")).toBe("cancelled");
    expect(target(response).params.get("next")).toBe("/monitors");
    expect(clears(response, "um_oauth")).toBe(true);
  });

  it.each([
    [{ email: ["not verified"] }, "unverified_email"],
    [{ provider: ["already linked"] }, "already_linked"],
    [{ state: ["expired"] }, "interrupted"],
    [{ code: ["rejected"] }, "failed"],
  ])("maps a 422 with %o to %s", async (errors, code) => {
    rejectWith(new ApiError(422, "invalid", { errors }));

    const response = await callback(
      request("/api/auth/oauth/google/callback?code=c&state=st", { cookies: cookie }),
      params("google"),
    );

    expect(target(response).params.get("oauth_error")).toBe(code);
    expect(clears(response, "um_oauth")).toBe(true);
  });

  it("sends connect errors to the security settings", async () => {
    rejectWith(new ApiError(422, "invalid", { errors: { provider: ["already linked"] } }));

    const response = await callback(
      request("/api/auth/oauth/google/callback?code=c&state=st", {
        cookies: oauthCookie({ state: "st", provider: "google", intent: "connect", next: "/settings/security" }),
      }),
      params("google"),
    );

    expect(target(response).path).toBe("/settings/security");
    expect(target(response).params.get("oauth_error")).toBe("already_linked");
  });

  it("keeps an invitation through a Google sign-up", async () => {
    respondWith({ data: { url: "https://accounts.google.com/x", state: "st" } });
    const started = await start(request("/api/auth/oauth/google?next=%2Finvitations%2Fabc"), params("google"));
    const stored = started.cookies.get("um_oauth")?.value ?? "";

    respondWith({ data: { result: "authenticated", token: "tok", new_user: true } });
    const response = await callback(
      request("/api/auth/oauth/google/callback?code=c&state=st", { cookies: { um_oauth: stored } }),
      params("google"),
    );

    expect(response.headers.get("location")).toBe("https://kule.watch/invitations/abc");
  });

  it("goes to the linking page when an account already has the address", async () => {
    respondWith({
      data: {
        result: "link_required",
        ticket: "tkt",
        email: "a@example.com",
        provider: "google",
        methods: ["password"],
      },
    });

    const response = await callback(
      request("/api/auth/oauth/google/callback?code=c&state=st", { cookies: cookie }),
      params("google"),
    );

    expect(target(response).path).toBe("/link-account");
    expect(response.cookies.get("um_link")?.value).toBe("tkt");
    // The redirect to /link-account ends a chain that started at Google/GitHub:
    // browsers only send a Lax (not Strict) cookie on it, and the page reads it.
    expect(response.cookies.get("um_link")?.sameSite).toBe("lax");
  });
});
