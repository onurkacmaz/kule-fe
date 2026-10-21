/** Cookie holding the API token. httpOnly: never readable from the browser. */
export const SESSION_COOKIE = "um_session";

/** Cookie holding the pending two-factor challenge between both login steps. */
export const CHALLENGE_COOKIE = "um_2fa";

/** Cookie remembering the organization the user works in. */
export const ORGANIZATION_COOKIE = "um_org";

export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
