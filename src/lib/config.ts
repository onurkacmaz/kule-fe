/**
 * The product name, set with NEXT_PUBLIC_APP_NAME at build time. Keep it the
 * same as the API's APP_NAME, which the e-mails use.
 */
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Kule";

/** Cookie holding the API token. httpOnly: never readable from the browser. */
export const SESSION_COOKIE = "um_session";

/** Cookie holding the pending two-factor challenge between both login steps. */
export const CHALLENGE_COOKIE = "um_2fa";

/** Cookie remembering the organization the user works in. */
export const ORGANIZATION_COOKIE = "um_org";

export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
