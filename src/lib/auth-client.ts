import { ApiError, messageOf } from "@/lib/api/errors";

/** Posts to one of the BFF's auth routes (`/api/auth/*`). */
export async function authRequest<T = { status: string }>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => null)) as unknown;

  if (!response.ok) {
    throw new ApiError(response.status, messageOf(data, response.statusText), data);
  }

  return data as T;
}
