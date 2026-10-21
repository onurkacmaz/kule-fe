/**
 * An error answered by the backend (or the BFF in front of it).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  /** Validation errors by field (`422`), e.g. `{ email: ["The email has already been taken."] }`. */
  get fieldErrors(): Record<string, string[]> {
    const errors = (this.body as { errors?: unknown } | null)?.errors;

    return errors && typeof errors === "object" ? (errors as Record<string, string[]>) : {};
  }

  /** The plan does not allow the action (`402`, or `429` from a plan limit). */
  get upgradeRequired(): boolean {
    return Boolean((this.body as { upgrade_required?: unknown } | null)?.upgrade_required);
  }

  get isUnauthenticated(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

export function messageOf(body: unknown, fallback: string): string {
  const message = (body as { message?: unknown } | null)?.message;

  return typeof message === "string" && message.trim() !== "" ? message : fallback;
}
