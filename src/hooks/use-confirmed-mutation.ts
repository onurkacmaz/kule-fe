"use client";

import { type UseMutationOptions, useMutation } from "@tanstack/react-query";
import { createContext, useContext } from "react";

import { ApiError } from "@/lib/api/errors";

/** A sensitive change the API refused until the person confirms who they are. */
export function isConfirmationRequired(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.status !== 423) {
    return false;
  }

  const data = (error.body as { data?: { confirmation_required?: unknown } } | null)?.data;
  return data?.confirmation_required === true;
}

/** The person closed the confirmation dialog: nothing went wrong, so nothing to report. */
class ConfirmationCancelled extends Error {
  constructor(original: unknown) {
    super("Confirmation cancelled", { cause: original });
    this.name = "ConfirmationCancelled";
  }
}

export function toCancellation(original: unknown): Error {
  return new ConfirmationCancelled(original);
}

export function isConfirmationCancelled(error: unknown): boolean {
  return error instanceof ConfirmationCancelled;
}

/** Wraps a mutation's onError so a cancelled confirmation shows no error. */
export function quietOnCancel<E, R extends unknown[], T>(
  onError: ((error: E, ...rest: R) => T) | undefined,
): ((error: E, ...rest: R) => T | undefined) | undefined {
  if (!onError) return undefined;
  return (error, ...rest) => (isConfirmationCancelled(error) ? undefined : onError(error, ...rest));
}

/**
 * Wraps a mutation function: on a 423 (or an error `alsoWhen` matches) it asks
 * for confirmation, then runs the mutation once more. A cancelled
 * confirmation rejects with a ConfirmationCancelled (the original error as its
 * cause); a second refusal is not asked about again.
 */
export function retryAfterConfirmation<TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  requestConfirmation: () => Promise<void>,
  alsoWhen: (error: unknown) => boolean = () => false,
): (variables: TVariables) => Promise<TData> {
  return async (variables) => {
    try {
      return await mutationFn(variables);
    } catch (error) {
      if (!isConfirmationRequired(error) && !alsoWhen(error)) throw error;

      try {
        await requestConfirmation();
      } catch {
        throw toCancellation(error);
      }

      return mutationFn(variables);
    }
  };
}

/** Opens the confirmation dialog; resolves once confirmed, rejects when cancelled. */
export const ConfirmIdentityContext = createContext<(() => Promise<void>) | null>(null);

export function useRequestConfirmation(): () => Promise<void> {
  const request = useContext(ConfirmIdentityContext);
  if (!request) {
    throw new Error("useRequestConfirmation needs a ConfirmIdentityProvider above it.");
  }
  return request;
}

/**
 * `useMutation`, but a 423 opens the confirmation dialog and retries once.
 * `confirmWhen` adds errors that mean the same, e.g. a password-less account
 * told its missing current password is required.
 */
export function useConfirmedMutation<TData = unknown, TError = Error, TVariables = void, TContext = unknown>({
  confirmWhen,
  ...options
}: UseMutationOptions<TData, TError, TVariables, TContext> & {
  mutationFn: (variables: TVariables) => Promise<TData>;
  confirmWhen?: (error: unknown) => boolean;
}) {
  const requestConfirmation = useRequestConfirmation();

  return useMutation({
    ...options,
    onError: quietOnCancel(options.onError),
    mutationFn: retryAfterConfirmation(options.mutationFn, requestConfirmation, confirmWhen),
  });
}

/** A 422 naming one of these fields: the API wanted a password the account does not have. */
export function missingPassword(...fields: string[]): (error: unknown) => boolean {
  return (error) =>
    error instanceof ApiError && error.status === 422 && fields.some((field) => field in error.fieldErrors);
}
