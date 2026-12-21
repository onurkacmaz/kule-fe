/**
 * Whether this is a self-hosted instance: billing and the marketing site are
 * hidden. Read at runtime on the server, so one image serves both; pass it to
 * client components through the session.
 */
export function isSelfHosted(): boolean {
  return process.env.KULE_SELF_HOSTED === "true";
}
