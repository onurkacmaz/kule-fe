"use client";

import { CircleAlertIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

export function QueryError({
  error,
  onRetry,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  className?: string;
}) {
  const t = useTranslations("common");
  const message =
    error instanceof ApiError && error.status === 403
      ? t("errors.forbidden")
      : error instanceof ApiError && error.status === 404
        ? t("errors.notFound")
        : error instanceof ApiError && error.status === 429
          ? t("errors.rateLimited")
          : t("errors.loadFailed");

  return (
    <div
      className={cn("flex flex-col items-center gap-3 rounded-lg border px-6 py-10 text-center", className)}
      role="alert"
    >
      <CircleAlertIcon className="size-5 text-destructive" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">{message}</p>
      {onRetry && !(error instanceof ApiError && [403, 404].includes(error.status)) ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("actions.retry")}
        </Button>
      ) : null}
    </div>
  );
}
