import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/** A hand-rolled fake: on Vitest 5 a vi.fn() that throws asynchronously fails the test. */
const api = vi.hoisted(() => ({
  calls: [] as [string, Record<string, unknown>][],
  answer: undefined as (() => Promise<unknown>) | undefined,
}));
vi.mock("@/lib/api/server", () => ({
  backend: (path: string, init: Record<string, unknown>) => {
    api.calls.push([path, init]);
    return api.answer ? api.answer() : Promise.reject(new Error(`unexpected call to ${path}`));
  },
}));

import { ApiError } from "@/lib/api/errors";

import { POST as login } from "./login/route";
import { POST as options } from "./options/route";

function request(path: string, body: unknown = {}, cookies: Record<string, string> = {}) {
  const req = new NextRequest(`http://localhost:3000${path}`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
  for (const [name, value] of Object.entries(cookies)) {
    req.cookies.set(name, value);
  }
  return req;
}

function clears(response: Response, name: string) {
  return (response.headers.getSetCookie?.() ?? []).some(
    (line) => line.startsWith(`${name}=`) && /Expires=Thu, 01 Jan 1970|Max-Age=0/i.test(line),
  );
}

beforeEach(() => {
  api.calls = [];
  api.answer = undefined;
});

describe("POST /api/auth/passkeys/options", () => {
  it("keeps the challenge id in a cookie and returns only the options", async () => {
    api.answer = async () => ({ data: { challenge_id: "ch1", options: { challenge: "abc" } } });

    const response = await options(request("/api/auth/passkeys/options"));

    expect(api.calls[0]).toEqual([
      "/auth/passkeys/assertion-options",
      expect.objectContaining({ method: "POST", token: null }),
    ]);
    expect(await response.json()).toEqual({ options: { challenge: "abc" } });
    expect(response.cookies.get("um_pk")?.value).toBe("ch1");
  });

  it("keeps the autofill challenge apart, so the passkey button cannot overwrite it", async () => {
    api.answer = async () => ({ data: { challenge_id: "auto1", options: { challenge: "abc" } } });

    const response = await options(request("/api/auth/passkeys/options?autofill=1"));

    expect(response.cookies.get("um_pk_auto")?.value).toBe("auto1");
    expect(response.cookies.get("um_pk")).toBeUndefined();
  });

  it("passes a throttle on", async () => {
    api.answer = async () => {
      throw new ApiError(429, "Too Many Attempts.", { message: "Too Many Attempts." });
    };

    const response = await options(request("/api/auth/passkeys/options"));

    expect(response.status).toBe(429);
  });
});

describe("POST /api/auth/passkeys/login", () => {
  it("is 419 without a pending challenge, and the API is not called", async () => {
    const response = await login(request("/api/auth/passkeys/login", { credential: { id: "c" } }));

    expect(response.status).toBe(419);
    expect(api.calls).toHaveLength(0);
  });

  it("signs in, clears the challenge and says where to go", async () => {
    api.answer = async () => ({ data: { token: "tok", two_factor_required: false, locale: "tr" } });

    const response = await login(
      request("/api/auth/passkeys/login", { credential: { id: "c" }, next: "/monitors" }, { um_pk: "ch1" }),
    );

    expect(api.calls[0]).toEqual([
      "/auth/passkeys/login",
      expect.objectContaining({ token: null, body: { challenge_id: "ch1", credential: { id: "c" } } }),
    ]);
    expect(await response.json()).toEqual({ redirect: "/monitors" });
    expect(response.cookies.get("um_session")?.value).toBe("tok");
    expect(clears(response, "um_pk")).toBe(true);
  });

  it("never sends the person off site", async () => {
    api.answer = async () => ({ data: { token: "tok", two_factor_required: false } });

    const response = await login(
      request("/api/auth/passkeys/login", { credential: {}, next: "//evil.com" }, { um_pk: "ch1" }),
    );

    expect(await response.json()).toEqual({ redirect: "/dashboard" });
  });

  it("passes a rejected passkey on and clears the used challenge", async () => {
    api.answer = async () => {
      throw new ApiError(422, "invalid", { errors: { credential: ["no"] } });
    };

    const response = await login(request("/api/auth/passkeys/login", { credential: {} }, { um_pk: "ch1" }));

    expect(response.status).toBe(422);
    expect(response.cookies.get("um_session")).toBeUndefined();
    expect(clears(response, "um_pk")).toBe(true);
  });
});

describe("POST /api/auth/passkeys/login with autofill", () => {
  it("finishes the autofill challenge from its own cookie", async () => {
    api.answer = async () => ({ data: { id: "u1", token: "tok", locale: "en" } });

    const response = await login(
      request(
        "/api/auth/passkeys/login",
        { credential: { id: "c" }, autofill: true },
        { um_pk: "modal1", um_pk_auto: "auto1" },
      ),
    );

    expect(response.status).toBe(200);
    expect(api.calls[0][1]).toEqual(
      expect.objectContaining({ body: { challenge_id: "auto1", credential: { id: "c" } } }),
    );
    expect(clears(response, "um_pk_auto")).toBe(true);
    expect(clears(response, "um_pk")).toBe(false);
  });
});
