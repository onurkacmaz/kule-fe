/** A Paddle transaction id, as Paddle passes it in ?_ptxn=. */
export function isTransactionId(value: unknown): value is string {
  return typeof value === "string" && /^txn_[a-z0-9]+$/.test(value);
}

export type PaddleEnvironment = "sandbox" | "production";

/** PADDLE_ENVIRONMENT: "sandbox" for Paddle's sandbox, anything else is live. */
export function paddleEnvironment(value: string | undefined): PaddleEnvironment {
  return value?.trim().toLowerCase() === "sandbox" ? "sandbox" : "production";
}
