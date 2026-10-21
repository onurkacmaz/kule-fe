"use client";

import { TriangleAlertIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/** Shown when a page fails to render; offers a retry. */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("common");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-5 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border bg-card shadow-xs">
        <TriangleAlertIcon className="size-5 text-muted-foreground" aria-hidden="true" />
      </span>
      <div className="grid gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{t("error.title")}</h1>
        <p className="text-sm text-pretty text-muted-foreground">{t("error.description")}</p>
        {error.digest ? <p className="font-mono text-xs text-muted-foreground">{error.digest}</p> : null}
      </div>
      <Button onClick={reset}>{t("actions.retry")}</Button>
    </div>
  );
}
