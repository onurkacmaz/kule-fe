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

import { POST as sendCode } from "./email-code/route";
import { POST as link } from "./route";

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

function fail(status: number, body: unknown) {
  api.answer = async () => {
    throw new ApiError(status, "failed", body);
  };
}

beforeEach(() => {
  api.calls = [];
  api.answer = undefined;
});

describe("POST /api/auth/oauth/link", () => {
  it("is 419 without a ticket, and the API is not called", async () => {
    const response = await link(request("/api/auth/oauth/link", { password: "secret" }));

    expect(response.status).toBe(419);
    expect(api.calls).toHaveLength(0);
  });

  it("forwards the password with the ticket and signs in", async () => {
    api.answer = async () => ({ data: { result: "authenticated", token: "tok" } });

    const response = await link(
      request("/api/auth/oauth/link", { password: "secret", next: "/monitors" }, { um_link: "tkt" }),
    );

    expect(api.calls[0]).toEqual([
      "/auth/oauth/link",
      expect.objectContaining({ method: "POST", token: null, body: { ticket: "tkt", password: "secret" } }),
    ]);
    expect(await response.json()).toEqual({ redirect: "/monitors" });
    expect(response.cookies.get("um_session")?.value).toBe("tok");
    expect(clears(response, "um_link")).toBe(true);
  });

  it("forwards an e-mail code", async () => {
    api.answer = async () => ({ data: { result: "authenticated", token: "tok" } });

    await link(request("/api/auth/oauth/link", { email_code: "123456" }, { um_link: "tkt" }));

    expect(api.calls[0][1].body).toEqual({ ticket: "tkt", email_code: "123456" });
  });

  it("forwards a passkey with the challenge from its cookie", async () => {
    api.answer = async () => ({ data: { result: "authenticated", token: "tok" } });

    const response = await link(
      request("/api/auth/oauth/link", { passkey: { credential: { id: "c" } } }, { um_link: "tkt", um_pk: "ch1" }),
    );

    expect(api.calls[0][1].body).toEqual({
      ticket: "tkt",
      passkey: { challenge_id: "ch1", credential: { id: "c" } },
    });
    expect(clears(response, "um_pk")).toBe(true);
  });

  it("sends only one proof, the password first", async () => {
    api.answer = async () => ({ data: { result: "authenticated", token: "tok" } });

    await link(request("/api/auth/oauth/link", { password: "secret", email_code: "123456" }, { um_link: "tkt" }));

    expect(api.calls[0][1].body).toEqual({ ticket: "tkt", password: "secret" });
  });

  it("goes on to the two-factor step", async () => {
    api.answer = async () => ({ data: { result: "two_factor_required", token: "jwt" } });

    const response = await link(
      request("/api/auth/oauth/link", { password: "secret", next: "/monitors" }, { um_link: "tkt" }),
    );

    expect(await response.json()).toEqual({ redirect: "/two-factor?next=%2Fmonitors" });
    expect(response.cookies.get("um_2fa")?.value).toBe("jwt");
    expect(clears(response, "um_link")).toBe(true);
  });

  it("is 419 and drops the ticket when the API no longer knows it", async () => {
    fail(401, { message: "This link has expired." });

    const response = await link(request("/api/auth/oauth/link", { password: "secret" }, { um_link: "tkt" }));

    expect(response.status).toBe(419);
    expect(clears(response, "um_link")).toBe(true);
  });

  it("keeps the ticket after a wrong password, so the person can try again", async () => {
    fail(422, { errors: { proof: ["We could not confirm that it is you."] } });

    const response = await link(request("/api/auth/oauth/link", { password: "wrong" }, { um_link: "tkt" }));

    expect(response.status).toBe(422);
    expect(clears(response, "um_link")).toBe(false);
  });
});

describe("POST /api/auth/oauth/link/email-code", () => {
  it("is 419 without a ticket", async () => {
    const response = await sendCode(request("/api/auth/oauth/link/email-code"));

    expect(response.status).toBe(419);
    expect(api.calls).toHaveLength(0);
  });

  it("asks the API to e-mail a code", async () => {
    api.answer = async () => ({ status: "success" });

    const response = await sendCode(request("/api/auth/oauth/link/email-code", {}, { um_link: "tkt" }));

    expect(api.calls[0]).toEqual([
      "/auth/oauth/link/email-code",
      expect.objectContaining({ method: "POST", token: null, body: { ticket: "tkt" } }),
    ]);
    expect(response.status).toBe(202);
  });

  it("passes a refusal on", async () => {
    fail(422, { errors: { ticket: ["Your e-mail address is not verified."] } });

    const response = await sendCode(request("/api/auth/oauth/link/email-code", {}, { um_link: "tkt" }));

    expect(response.status).toBe(422);
  });
});
