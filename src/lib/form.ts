import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import { ApiError } from "@/lib/api/errors";

/**
 * Shows the backend's validation errors (`422`) on the matching fields.
 * Returns the message to show above the form when an error is not tied to a
 * known field, or null when every error was placed.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
  fallback: string,
): string | null {
  if (!(error instanceof ApiError)) {
    return fallback;
  }

  const entries = Object.entries(error.fieldErrors);
  let unplaced = false;

  for (const [field, messages] of entries) {
    const target = fields.find((name) => name === field || field.startsWith(`${name}.`));

    if (target && messages[0]) {
      setError(target, { type: "server", message: messages[0] }, { shouldFocus: true });
    } else {
      unplaced = true;
    }
  }

  if (entries.length === 0 || unplaced) {
    return error.status === 422 ? error.message : fallback;
  }

  return null;
}
