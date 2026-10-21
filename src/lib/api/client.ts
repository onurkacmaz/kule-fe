import { ApiError, messageOf } from "./errors";

type Query = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  /** Organization to act on; defaults to the one remembered in the session cookie. */
  organizationId?: string | null;
  signal?: AbortSignal;
}

let currentOrganizationId: string | null = null;

/** Set by the session provider so every request targets the organization on screen. */
export function setCurrentOrganization(organizationId: string | null) {
  currentOrganizationId = organizationId;
}

export function buildQuery(query?: Query): string {
  if (!query) {
    return "";
  }

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }

  const search = params.toString();

  return search ? `?${search}` : "";
}

/**
 * Calls the backend through the BFF route (`/api/backend/...`), which adds the
 * API token from the httpOnly session cookie. `path` is relative to `/api/v1`.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, signal } = options;
  const organizationId = options.organizationId === undefined ? currentOrganizationId : options.organizationId;

  const headers: Record<string, string> = { Accept: "application/json" };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (organizationId) {
    headers["X-Organization-Id"] = organizationId;
  }

  const response = await fetch(`/api/backend${path}${buildQuery(query)}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
    cache: "no-store",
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
    if (response.status === 401 && typeof window !== "undefined") {
      // A full reload on purpose: it drops every cached query of the ended session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }

    throw new ApiError(response.status, messageOf(data, response.statusText || "Request failed"), data);
  }

  return data as T;
}
