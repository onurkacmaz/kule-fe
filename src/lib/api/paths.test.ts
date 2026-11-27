import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The api client builds `/api/backend${path}`, so a path without its leading slash
 * ("push/config") silently becomes `/api/backendpush/config` and answers 404. The
 * tests that mock `api()` cannot see it, so this reads the source instead.
 */

const SOURCE = join(process.cwd(), "src");

function files(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);

    if (statSync(path).isDirectory()) {
      return files(path);
    }

    return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

// api("path"), api<Type>("path"), download("path"): a quoted literal as the first argument.
const CALL = /\b(?:api|download)(?:<[^()]*?>)?\(\s*(["'`])([^"'`]*)/g;

describe("backend paths", () => {
  it("every literal path given to api() or download() starts with a slash", () => {
    const missing: string[] = [];

    for (const file of files(SOURCE)) {
      for (const match of readFileSync(file, "utf8").matchAll(CALL)) {
        const path = match[2] ?? "";

        // A template that starts with an expression (`${path}/accept`) is checked where it is built.
        if (path !== "" && !path.startsWith("/") && !path.startsWith("${")) {
          missing.push(`${relative(process.cwd(), file)}: ${match[0].trim()}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it("catches a path without the slash", () => {
    const sample = 'const x = await api<Envelope<Config>>("push/config");';

    expect([...sample.matchAll(CALL)].map((match) => match[2])).toEqual(["push/config"]);
  });
});
