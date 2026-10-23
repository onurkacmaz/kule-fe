import type { EvalContext, TogulClient } from "@togul/js/server";

export type FlagValue = boolean | string | number;

/**
 * Every feature flag the app reads, keyed as in Togul, with the value used when
 * Togul cannot be reached, the flag is off or missing, or it serves a value of
 * another type. Add a flag here before reading it with useFlag() or getFlags().
 */
export const FLAG_DEFAULTS = {} satisfies Record<string, FlagValue>;

export type FlagKey = keyof typeof FLAG_DEFAULTS;

export type Flags = typeof FLAG_DEFAULTS;

type Evaluated = Pick<Awaited<ReturnType<TogulClient["evaluate"]>>, "enabled" | "value">;

/** The flag's value, or the fallback when it is off or of another type. */
export function flagValue<T extends FlagValue>(result: Evaluated | null, fallback: T): T {
  if (!result?.enabled || typeof result.value !== typeof fallback) {
    return fallback;
  }

  return result.value as T;
}

/**
 * Evaluates every flag at once. A flag that fails keeps its default: flags must
 * never take a page down with them.
 */
export async function evaluateFlags<T extends Record<string, FlagValue>>(
  client: Pick<TogulClient, "evaluate"> | null,
  defaults: T,
  context: EvalContext,
): Promise<T> {
  const keys = Object.keys(defaults) as (keyof T & string)[];

  if (!client || keys.length === 0) {
    return { ...defaults };
  }

  const values = await Promise.all(
    keys.map((key) =>
      client.evaluate(key, context).then(
        (result) => flagValue(result, defaults[key]),
        (error: unknown) => {
          console.error(`Could not evaluate the "${key}" feature flag.`, error);
          return defaults[key];
        },
      ),
    ),
  );

  return Object.fromEntries(keys.map((key, index) => [key, values[index]])) as unknown as T;
}
