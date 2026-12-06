import {
  browserSupportsWebAuthn,
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  WebAuthnAbortService,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";

import { ApiError, messageOf } from "@/lib/api/errors";

/** Whether this browser can use passkeys at all. */
export function passkeysSupported(): boolean {
  return browserSupportsWebAuthn();
}

/** Whether the browser can offer passkeys in a field's autofill list. */
export async function passkeyAutofillSupported(): Promise<boolean> {
  return passkeysSupported() && (await browserSupportsWebAuthnAutofill());
}

/** Withdraws a pending passkey prompt or autofill offer, e.g. when the password form is sent. */
export function cancelPasskeyRequest(): void {
  WebAuthnAbortService.cancelCeremony();
}

export interface PasskeyAssertion {
  /** Only from the signed-in options route; the sign-in route keeps it in a cookie. */
  challenge_id?: string;
  credential: unknown;
}

type OptionsBody =
  | { options: PublicKeyCredentialRequestOptionsJSON; challenge_id?: string }
  | { data: { options: PublicKeyCredentialRequestOptionsJSON; challenge_id?: string } };

/** The person dismissed the prompt, or it was aborted: not an error worth showing. */
function isCancel(error: unknown): boolean {
  return error instanceof Error && (error.name === "NotAllowedError" || error.name === "AbortError");
}

/**
 * Fetches assertion options from `optionsPath` and asks the browser for a
 * passkey. Null when the person cancels or the signal aborts; any other
 * failure throws. `conditional` offers passkeys in the e-mail field's
 * autofill instead of opening a dialog.
 */
export async function getPasskeyAssertion(
  optionsPath: string,
  init: { conditional?: boolean; signal?: AbortSignal } = {},
): Promise<PasskeyAssertion | null> {
  if (init.signal?.aborted) {
    return null;
  }

  const response = await fetch(optionsPath, {
    method: "POST",
    headers: { Accept: "application/json" },
    signal: init.signal,
  }).catch((error: unknown) => {
    if (isCancel(error)) return null;
    throw error;
  });

  if (response === null || init.signal?.aborted) {
    return null;
  }

  const body = (await response.json().catch(() => null)) as OptionsBody | null;
  if (!response.ok || body === null) {
    throw new ApiError(response.status, messageOf(body, response.statusText), body);
  }

  const payload = "data" in body ? body.data : body;
  const abort = () => WebAuthnAbortService.cancelCeremony();
  init.signal?.addEventListener("abort", abort, { once: true });

  try {
    const credential = await startAuthentication({
      optionsJSON: payload.options,
      useBrowserAutofill: init.conditional ?? false,
    });

    return payload.challenge_id ? { challenge_id: payload.challenge_id, credential } : { credential };
  } catch (error) {
    if (isCancel(error)) {
      return null;
    }
    throw error;
  } finally {
    init.signal?.removeEventListener("abort", abort);
  }
}

/**
 * Exchanges a passkey for a session through the BFF. Returns where to go next;
 * throws the BFF's error (419 when the challenge expired, 422 when rejected).
 */
export async function finishPasskeySignIn(
  credential: unknown,
  next?: string,
  init: { autofill?: boolean } = {},
): Promise<string> {
  const response = await fetch("/api/auth/passkeys/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(init.autofill ? { credential, next, autofill: true } : { credential, next }),
  });
  const data = (await response.json().catch(() => null)) as { redirect?: string } | null;

  if (!response.ok) {
    throw new ApiError(response.status, messageOf(data, response.statusText), data);
  }

  return data?.redirect ?? "/dashboard";
}
