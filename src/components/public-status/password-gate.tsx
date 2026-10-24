"use client";

import { LockIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Asks for the password of a protected status page; the token is kept in a cookie by the app's server. */
export function PasswordGate({ slug, title }: { slug: string; title: string }) {
  const t = useTranslations("publicStatus.password");
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/30 px-4">
      <form
        className="grid w-full max-w-sm gap-5 rounded-xl border bg-card p-6 shadow-xs"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setError(null);
          const response = await fetch("/api/status-pages/unlock", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug, password }),
          }).catch(() => null);
          setPending(false);

          if (response?.ok) {
            router.refresh();
            return;
          }
          setError(response?.status === 422 ? t("wrong") : t("failed"));
        }}
      >
        <div className="grid gap-2 text-center">
          <LockIcon className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <Field label={t("label")} error={error ?? undefined}>
          <Input type="password" autoFocus value={password} onChange={(event) => setPassword(event.target.value)} />
        </Field>
        <Button type="submit" disabled={pending || password === ""}>
          {t("submit")}
        </Button>
      </form>
    </div>
  );
}
