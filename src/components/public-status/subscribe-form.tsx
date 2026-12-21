"use client";

import { MailIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Channel = "email" | "slack" | "webhook";

/**
 * Subscription to a status page: by e-mail (the API sends a confirmation
 * first), or with a Slack or generic webhook, subscribed at once. An e-mail
 * subscription says what the address is used for, with the privacy policy.
 */
/** `privacyHref`: the policy linked from the e-mail note; none on a self-hosted instance. */
export function SubscribeForm({ slug, privacyHref }: { slug: string; privacyHref?: string }) {
  const t = useTranslations("publicStatus.subscribe");
  const [channel, setChannel] = useState<Channel>("email");
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "pending" | "sent" | "error">("idle");

  if (state === "sent") {
    return (
      <p className="rounded-xl border bg-card px-5 py-4 text-sm shadow-xs">
        {channel === "email" ? t("sent") : t("webhookSent")}
      </p>
    );
  }

  return (
    <form
      className="grid gap-3 rounded-xl border bg-card px-5 py-4 shadow-xs sm:flex sm:flex-wrap sm:items-center"
      onSubmit={async (event) => {
        event.preventDefault();
        setState("pending");
        const response = await fetch("/api/status-pages/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(channel === "email" ? { slug, email: value } : { slug, channel, webhook_url: value }),
        }).catch(() => null);
        setState(response?.ok ? "sent" : "error");
      }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <MailIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <label htmlFor="subscribe-target" className="text-sm font-medium whitespace-nowrap">
          {t("label")}
        </label>
        <Select
          value={channel}
          onValueChange={(next) => {
            setChannel(next as Channel);
            setValue("");
            setState("idle");
          }}
        >
          <SelectTrigger size="sm" className="w-28 shrink-0" aria-label={t("channel")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="email">{t("channels.email")}</SelectItem>
            <SelectItem value="slack">{t("channels.slack")}</SelectItem>
            <SelectItem value="webhook">{t("channels.webhook")}</SelectItem>
          </SelectContent>
        </Select>
        <Input
          id="subscribe-target"
          type={channel === "email" ? "email" : "url"}
          required
          placeholder={
            channel === "email"
              ? t("placeholder")
              : channel === "slack"
                ? "https://hooks.slack.com/services/…"
                : "https://"
          }
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="min-w-0"
        />
      </div>
      <Button type="submit" size="sm" disabled={state === "pending" || value === ""}>
        {t("submit")}
      </Button>
      {state === "error" ? <p className="text-sm text-destructive sm:basis-full">{t("failed")}</p> : null}
      {channel === "email" ? (
        <p className="text-xs text-pretty text-muted-foreground sm:basis-full">
          {privacyHref
            ? t.rich("notice", {
                privacy: (chunks) => (
                  <a
                    href={privacyHref}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-4 hover:text-foreground"
                  >
                    {chunks}
                  </a>
                ),
              })
            : t("noticeNoPolicy")}
        </p>
      ) : null}
    </form>
  );
}
