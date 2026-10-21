import "server-only";

import { cookies, headers as requestHeaders } from "next/headers";

import { LOCALE_COOKIE } from "@/i18n/config";
import { ORGANIZATION_COOKIE, SESSION_COOKIE } from "@/lib/config";

import { ApiError, messageOf } from "./errors";

/** Base URL of the Laravel API, without `/api/v1`. */
export function backendUrl(): string {
  return (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");
}

export interface BackendRequest {
  method?: string;
  body?: unknown;
  token?: string | null;
  organizationId?: string | null;
  locale?: string | null;
  /** Revalidation window for public, cacheable reads. */
  revalidate?: number;
  /** Pass the person's address and browser on (default). Off for shared, cached reads. */
  forwardClient?: boolean;
}

/**
 * Calls the backend from the server. Without an explicit `token`, the session
 * cookie of the current request is used.
 */
export async function backend<T>(path: string, request: BackendRequest = {}): Promise<T> {
  const store = await cookies();
  const token = request.token === undefined ? store.get(SESSION_COOKIE)?.value : request.token;
  const organizationId =
    request.organizationId === undefined ? store.get(ORGANIZATION_COOKIE)?.value : request.organizationId;
  const incoming = await requestHeaders();
  const locale =
    request.locale === undefined
      ? (store.get(LOCALE_COOKIE)?.value ?? incoming.get("accept-language"))
      : request.locale;

  const headers: Record<string, string> = { Accept: "application/json" };
  // Sign-ins and audit entries record the person's address and browser, not this server's.
  if (request.forwardClient ?? true) {
    const forwardedFor = incoming.get("x-forwarded-for");
    const userAgent = incoming.get("user-agent");

    if (forwardedFor) {
      headers["X-Forwarded-For"] = forwardedFor;
    }
    if (userAgent) {
      headers["User-Agent"] = userAgent;
    }
  }

  if (request.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (organizationId) {
    headers["X-Organization-Id"] = organizationId;
  }
  if (locale) {
    headers["Accept-Language"] = locale;
  }

  const response = await fetch(`${backendUrl()}/api/v1${path}`, {
    method: request.method ?? "GET",
    headers,
    body: request.body === undefined ? undefined : JSON.stringify(request.body),
    ...(request.revalidate === undefined
      ? { cache: "no-store" as const }
      : { next: { revalidate: request.revalidate } }),
  });

  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, messageOf(data, response.statusText || "Request failed"), data);
  }

  return data as T;
}
