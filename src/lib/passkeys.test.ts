import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const webauthn = vi.hoisted(() => ({
  supported: true,
  started: [] as unknown[],
  answer: (async () => ({ id: "cred" })) as () => Promise<unknown>,
  cancelled: 0,
}));

vi.mock("@simplewebauthn/browser", () => ({
  browserSupportsWebAuthn: () => webauthn.supported,
  startAuthentication: (args: unknown) => {
    webauthn.started.push(args);
    return webauthn.answer();
  },
  WebAuthnAbortService: { cancelCeremony: () => (webauthn.cancelled += 1) },
}));

import { finishPasskeySignIn, getPasskeyAssertion, passkeysSupported } from "./passkeys";

const fetches: [string, RequestInit | undefined][] = [];

function serve(body: unknown, status = 200) {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    fetches.push([url, init]);
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  });
}

function named(name: string) {
  return Object.assign(new Error(name), { name });
}

beforeEach(() => {
  fetches.length = 0;
  webauthn.started = [];
  webauthn.supported = true;
  webauthn.cancelled = 0;
  webauthn.answer = async () => ({ id: "cred" });
});

afterEach(() => vi.unstubAllGlobals());

describe("passkeysSupported", () => {
  it("follows the browser", () => {
    webauthn.supported = false;
    expect(passkeysSupported()).toBe(false);
    webauthn.supported = true;
    expect(passkeysSupported()).toBe(true);
  });
});

describe("getPasskeyAssertion", () => {
  it("asks the browser with the BFF's options and returns the credential", async () => {
    serve({ options: { challenge: "abc" } });

    const result = await getPasskeyAssertion("/api/auth/passkeys/options");

    expect(fetches[0][0]).toBe("/api/auth/passkeys/options");
    expect(fetches[0][1]?.method).toBe("POST");
    expect(webauthn.started[0]).toEqual({ optionsJSON: { challenge: "abc" }, useBrowserAutofill: false });
    expect(result).toEqual({ credential: { id: "cred" } });
  });

  it("unwraps the API envelope and keeps the challenge id", async () => {
    serve({ status: "success", data: { challenge_id: "ch1", options: { challenge: "abc" } } });

    const result = await getPasskeyAssertion("/api/backend/auth/passkeys/assertion-options");

    expect(result).toEqual({ challenge_id: "ch1", credential: { id: "cred" } });
  });

  it("uses autofill for a conditional request", async () => {
    serve({ options: { challenge: "abc" } });

    await getPasskeyAssertion("/api/auth/passkeys/options", { conditional: true });

    expect(webauthn.started[0]).toMatchObject({ useBrowserAutofill: true });
  });

  it.each(["NotAllowedError", "AbortError"])("is null when the person cancels (%s)", async (name) => {
    serve({ options: {} });
    webauthn.answer = async () => {
      throw named(name);
    };

    await expect(getPasskeyAssertion("/api/auth/passkeys/options")).resolves.toBeNull();
  });

  it("throws other browser errors", async () => {
    serve({ options: {} });
    webauthn.answer = async () => {
      throw named("SecurityError");
    };

    await expect(getPasskeyAssertion("/api/auth/passkeys/options")).rejects.toThrow("SecurityError");
  });

  it("throws when the options request fails", async () => {
    serve({ message: "Too Many Attempts." }, 429);

    await expect(getPasskeyAssertion("/api/auth/passkeys/options")).rejects.toMatchObject({ status: 429 });
    expect(webauthn.started).toHaveLength(0);
  });

  it("cancels the browser prompt when the signal aborts", async () => {
    serve({ options: {} });
    const controller = new AbortController();
    webauthn.answer = () =>
      new Promise((_, reject) => {
        controller.signal.addEventListener("abort", () => reject(named("AbortError")));
      });

    const pending = getPasskeyAssertion("/api/auth/passkeys/options", { conditional: true, signal: controller.signal });
    await vi.waitFor(() => expect(webauthn.started).toHaveLength(1));
    controller.abort();

    await expect(pending).resolves.toBeNull();
    expect(webauthn.cancelled).toBe(1);
  });

  it("does not ask the browser when already aborted", async () => {
    serve({ options: {} });
    const controller = new AbortController();
    controller.abort();

    await expect(getPasskeyAssertion("/api/auth/passkeys/options", { signal: controller.signal })).resolves.toBeNull();
    expect(webauthn.started).toHaveLength(0);
  });
});

describe("finishPasskeySignIn", () => {
  it("tells the sign-in route which challenge slot an autofill pick belongs to", async () => {
    serve({ redirect: "/monitors" });

    expect(await finishPasskeySignIn({ id: "cred" }, "/monitors", { autofill: true })).toBe("/monitors");
    expect(JSON.parse(String(fetches[0][1]?.body))).toEqual({
      credential: { id: "cred" },
      next: "/monitors",
      autofill: true,
    });
  });

  it("leaves the slot alone for the passkey button", async () => {
    serve({ redirect: "/dashboard" });

    await finishPasskeySignIn({ id: "cred" });
    expect(JSON.parse(String(fetches[0][1]?.body))).not.toHaveProperty("autofill");
  });
});
