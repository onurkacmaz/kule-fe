/**
 * The product name, set with NEXT_PUBLIC_APP_NAME at build time. Keep it the
 * same as the API's APP_NAME, which the e-mails use.
 */
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Kule";

/** Cookie holding the API token. httpOnly: never readable from the browser. */
export const SESSION_COOKIE = "um_session";

/** Cookie holding the pending two-factor challenge between both login steps. */
export const CHALLENGE_COOKIE = "um_2fa";

/** Cookie holding the OAuth state, provider, intent and next path during a Google/GitHub round trip. */
export const OAUTH_COOKIE = "um_oauth";

/** Cookie holding the ticket that links a Google/GitHub sign-in to an existing account. */
export const LINK_COOKIE = "um_link";

/** Cookie holding the passkey challenge id between the options and the sign-in request. */
export const PASSKEY_COOKIE = "um_pk";
/** The e-mail field's passkey autofill waits in the background: its own slot, so the passkey button cannot overwrite it. */
export const PASSKEY_AUTOFILL_COOKIE = "um_pk_auto";

/** Cookie remembering the organization the user works in. */
export const ORGANIZATION_COOKIE = "um_org";

export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

/** Kule's own account on X, linked from the marketing footer and named in share cards. */
export const X_HANDLE = "@kulewatch";
export const X_URL = "https://x.com/kulewatch";

/** Kule's source: the API, workers and browser runner, and this web app. Linked from the marketing site. */
export const GITHUB_URL = "https://github.com/onurkacmaz/kule";
export const GITHUB_WEB_URL = "https://github.com/onurkacmaz/kule-fe";
