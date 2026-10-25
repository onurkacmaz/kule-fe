"use client";

import { MailIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** E-mail subscription to a status page; the API sends a confirmation first. */
export function SubscribeForm({ slug }: { slug: string }) {
  const t = useTranslations("publicStatus.subscribe");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "pending" | "sent" | "error">("idle");

  if (state === "sent") {
    return <p className="rounded-xl border bg-card px-5 py-4 text-sm shadow-xs">{t("sent")}</p>;
  }

  return (
    <form
      className="grid gap-3 rounded-xl border bg-card px-5 py-4 shadow-xs sm:flex sm:items-center"
      onSubmit={async (event) => {
        event.preventDefault();
        setState("pending");
        const response = await fetch("/api/status-pages/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, email }),
        }).catch(() => null);
        setState(response?.ok ? "sent" : "error");
      }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <MailIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <label htmlFor="subscribe-email" className="text-sm font-medium whitespace-nowrap">
          {t("label")}
        </label>
        <Input
          id="subscribe-email"
          type="email"
          required
          placeholder={t("placeholder")}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="min-w-0"
        />
      </div>
      <Button type="submit" size="sm" disabled={state === "pending" || email === ""}>
        {t("submit")}
      </Button>
      {state === "error" ? <p className="text-sm text-destructive sm:basis-full">{t("failed")}</p> : null}
    </form>
  );
}
