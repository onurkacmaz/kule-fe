import type { SignInMethods } from "@/lib/api/types";

/** Every way the account can sign in: the password, each passkey, each provider. */
export function methodCount(methods: SignInMethods): number {
  return (methods.has_password ? 1 : 0) + methods.passkeys.length + methods.providers.length;
}

/** Removing any one method would lock the person out; the API refuses it too. */
export function isLastMethod(methods: SignInMethods): boolean {
  return methodCount(methods) <= 1;
}

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\//, "Firefox"],
  [/Chrome\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/Windows/, "Windows"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

/**
 * A name for a new passkey from the browser it was made in, such as
 * "Chrome on macOS", so a list of several can be told apart. Renamable.
 */
export function defaultPasskeyName(userAgent: string): string {
  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1];
  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];

  if (browser && system) return `${browser} on ${system}`;
  return browser ?? system ?? "Passkey";
}
