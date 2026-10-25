"use client";

import { CircleCheckIcon, OctagonAlertIcon } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

import { Field, FormError } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AcknowledgementSummary } from "@/lib/acknowledgement";

/** Takes the incident of an alert's link: one click, with an optional name for the team to see. */
export function AcknowledgeByLink({ token, incident: initial }: { token: string; incident: AcknowledgementSummary }) {
  const t = useTranslations("acknowledgeLink");
  const format = useFormatter();
  const [incident, setIncident] = useState(initial);
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acknowledge = async () => {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/incident-acknowledgements/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || null }),
      });
      const body = (await response.json().catch(() => ({}))) as { data?: AcknowledgementSummary; message?: string };
      if (!response.ok || !body.data) throw new Error(body.message);
      setIncident(body.data);
    } catch {
      setError(t("failed"));
    } finally {
      setPending(false);
    }
  };

  const done = incident.acknowledged_at !== null || incident.status === "resolved";
  const Icon = done ? CircleCheckIcon : OctagonAlertIcon;

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/30 px-4">
      <div className="grid w-full max-w-md gap-5 rounded-xl border bg-card p-6 shadow-xs">
        <div className="grid gap-2">
          <Icon className={done ? "size-6 text-up" : "size-6 text-down"} aria-hidden="true" />
          <h1 className="text-lg font-semibold tracking-tight">{incident.title}</h1>
          <p className="text-sm text-muted-foreground">
            {t("started", {
              time: format.dateTime(new Date(incident.started_at), { dateStyle: "medium", timeStyle: "short" }),
            })}
            {incident.cause ? ` · ${incident.cause}` : ""}
          </p>
        </div>

        {incident.status === "resolved" ? (
          <p className="text-sm">{t("resolved")}</p>
        ) : incident.acknowledged_at ? (
          <p className="text-sm">
            {incident.acknowledged_by_name
              ? t("acknowledgedBy", { name: incident.acknowledged_by_name })
              : (incident.acknowledgement_note ?? t("acknowledged"))}
          </p>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void acknowledge();
            }}
          >
            <FormError message={error} />
            <p className="text-sm text-muted-foreground">{t("description")}</p>
            <Field label={t("name")} description={t("nameHelp")}>
              <Input
                value={name}
                maxLength={100}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
              />
            </Field>
            <Button type="submit" disabled={pending}>
              {t("acknowledge")}
            </Button>
          </form>
        )}

        <Link href="/incidents" className="text-sm font-medium underline-offset-4 hover:underline">
          {t("openApp")}
        </Link>
      </div>
    </div>
  );
}
