"use client";

import { toast } from "sonner";

import { ApiError } from "@/lib/api/errors";

type Translate = (
  key: "errors.generic" | "errors.forbidden" | "errors.notFound" | "errors.upgradeRequired" | "errors.rateLimited",
) => string;

/** Shows a failed request as a toast with a message the user can act on. */
export function toastError(error: unknown, t: Translate) {
  if (error instanceof ApiError) {
    if (error.status === 403) return toast.error(t("errors.forbidden"));
    if (error.status === 404) return toast.error(t("errors.notFound"));
    if (error.status === 402 || error.upgradeRequired) return toast.error(error.message || t("errors.upgradeRequired"));
    if (error.status === 429) return toast.error(t("errors.rateLimited"));
    if (error.status === 422) return toast.error(error.message);
  }

  return toast.error(t("errors.generic"));
}
