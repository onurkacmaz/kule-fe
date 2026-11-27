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
  const response = await send(path, options);
  const data = await readBody(response);

  if (!response.ok) {
    fail(response, data);
  }

  return data as T;
}

/**
 * Downloads a file from the backend and hands it to the browser to save. A
 * plain `<a href download>` cannot carry the X-Organization-Id header, so the
 * backend would answer for no organization (or the wrong one).
 */
export async function download(path: string, options: Omit<RequestOptions, "body"> = {}): Promise<void> {
  const response = await send(path, options);

  if (!response.ok) {
    fail(response, await readBody(response));
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filenameOf(response.headers.get("content-disposition")) ?? path.split("/").pop() ?? "download";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** The file name a Content-Disposition header suggests, if any. */
export function filenameOf(disposition: string | null): string | null {
  if (!disposition) {
    return null;
  }

  const encoded = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(disposition);

  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim().replace(/^"|"$/g, ""));
    } catch {
      // Fall back to the plain filename below.
    }
  }

  const plain = /filename=("([^"]*)"|[^;]+)/i.exec(disposition);

  return plain ? (plain[2] ?? plain[1]).trim() || null : null;
}

/**
 * An image the backend serves (through the BFF route, so it carries the
 * session's token), as an object URL for an <img src>. Revoke it when done.
 */
export async function imageObjectUrl(path: string, options: Omit<RequestOptions, "body"> = {}): Promise<string> {
  const response = await send(path, options);

  if (!response.ok) {
    fail(response, await readBody(response));
  }

  return URL.createObjectURL(await response.blob());
}

function send(path: string, options: RequestOptions): Promise<Response> {
  const { method = "GET", body, query, signal } = options;
  const organizationId = options.organizationId === undefined ? currentOrganizationId : options.organizationId;

  const headers: Record<string, string> = { Accept: "application/json" };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (organizationId) {
    headers["X-Organization-Id"] = organizationId;
  }

  return fetch(`/api/backend${path}${buildQuery(query)}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
    cache: "no-store",
  });
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function fail(response: Response, data: unknown): never {
  if (response.status === 401 && typeof window !== "undefined") {
    // A full reload on purpose: it drops every cached query of the ended session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }

  throw new ApiError(response.status, messageOf(data, response.statusText || "Request failed"), data);
}
