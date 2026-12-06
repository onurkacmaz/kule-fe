import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/errors";

import {
  isConfirmationCancelled,
  isConfirmationRequired,
  quietOnCancel,
  retryAfterConfirmation,
  toCancellation,
} from "./use-confirmed-mutation";

const locked = () => new ApiError(423, "Confirm your identity to continue.", { data: { confirmation_required: true } });

/** A mutation function that answers from a script, one answer per call. */
function scripted(...answers: (unknown | Error)[]) {
  const calls: unknown[] = [];
  const fn = async (variables: unknown) => {
    calls.push(variables);
    const answer = answers.shift();
    if (answer instanceof Error) throw answer;
    return answer;
  };
  return { fn, calls };
}

describe("isConfirmationRequired", () => {
  it("is true only for a 423 asking for confirmation", () => {
    expect(isConfirmationRequired(locked())).toBe(true);
    expect(isConfirmationRequired(new ApiError(423, "Locked", null))).toBe(false);
    expect(isConfirmationRequired(new ApiError(422, "invalid", { data: { confirmation_required: true } }))).toBe(false);
    expect(isConfirmationRequired(new Error("boom"))).toBe(false);
  });
});

describe("retryAfterConfirmation", () => {
  it("asks for confirmation on a 423 and calls the mutation exactly twice", async () => {
    const mutation = scripted(locked(), { ok: true });
    let asked = 0;

    const run = retryAfterConfirmation(mutation.fn, async () => {
      asked += 1;
    });

    await expect(run({ id: 1 })).resolves.toEqual({ ok: true });
    expect(asked).toBe(1);
    expect(mutation.calls).toEqual([{ id: 1 }, { id: 1 }]);
  });

  it("rejects with a cancellation carrying the original error when the person cancels", async () => {
    const original = locked();
    const mutation = scripted(original);

    const run = retryAfterConfirmation(mutation.fn, async () => {
      throw new Error("cancelled");
    });

    const failure = await run(undefined).catch((error: unknown) => error);
    expect(isConfirmationCancelled(failure)).toBe(true);
    expect((failure as Error).cause).toBe(original);
    expect(mutation.calls).toHaveLength(1);
  });

  it("does not call a cancellation anything else", () => {
    expect(isConfirmationCancelled(locked())).toBe(false);
    expect(isConfirmationCancelled(new Error("cancelled"))).toBe(false);
  });

  it("leaves a cancelled confirmation out of the caller's error handler", () => {
    const seen: unknown[] = [];
    const onError = quietOnCancel((error: unknown) => {
      seen.push(error);
    });
    const other = new ApiError(500, "boom", null);

    onError?.(toCancellation(locked()));
    onError?.(other);

    expect(seen).toEqual([other]);
  });

  it("passes any other error through without asking", async () => {
    const failure = new ApiError(422, "invalid", { errors: { name: ["required"] } });
    const mutation = scripted(failure);
    let asked = 0;

    const run = retryAfterConfirmation(mutation.fn, async () => {
      asked += 1;
    });

    await expect(run(undefined)).rejects.toBe(failure);
    expect(asked).toBe(0);
  });

  it("does not loop when the retry is refused again", async () => {
    const second = locked();
    const mutation = scripted(locked(), second);
    let asked = 0;

    const run = retryAfterConfirmation(mutation.fn, async () => {
      asked += 1;
    });

    await expect(run(undefined)).rejects.toBe(second);
    expect(asked).toBe(1);
    expect(mutation.calls).toHaveLength(2);
  });
});

describe("retryAfterConfirmation with an extra condition", () => {
  const missingPassword = () => new ApiError(422, "invalid", { errors: { current_password: ["required"] } });

  it("also asks when the condition matches, e.g. a password-less account", async () => {
    const mutation = scripted(missingPassword(), { ok: true });
    let asked = 0;

    const run = retryAfterConfirmation(
      mutation.fn,
      async () => {
        asked += 1;
      },
      (error) => error instanceof ApiError && "current_password" in error.fieldErrors,
    );

    await expect(run(undefined)).resolves.toEqual({ ok: true });
    expect(asked).toBe(1);
  });

  it("still asks on a 423", async () => {
    const mutation = scripted(locked(), { ok: true });
    let asked = 0;

    const run = retryAfterConfirmation(
      mutation.fn,
      async () => {
        asked += 1;
      },
      () => false,
    );

    await expect(run(undefined)).resolves.toEqual({ ok: true });
    expect(asked).toBe(1);
  });
});
