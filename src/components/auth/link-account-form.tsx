"use client";

import { KeyRoundIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { usePasskeysSupported } from "@/components/auth/alternative-sign-in";
import { AuthCard } from "@/components/auth/auth-card";
import { Field, FormError } from "@/components/form/field";
import { PasswordInput } from "@/components/form/password-input";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/errors";
import type { ConfirmMethod } from "@/lib/api/types";
import { authRequest } from "@/lib/auth-client";
import { getPasskeyAssertion } from "@/lib/passkeys";

type Mode = "password" | "email_code";

const PROVIDER_NAMES: Record<string, string> = { google: "Google", github: "GitHub" };

/**
 * Connects a Google/GitHub sign-in to the account that already has its e-mail
 * address, once the person proves the account is theirs: with its password,
 * a code e-mailed to it, or one of its passkeys.
 */
export function LinkAccountForm({
  provider,
  email,
  methods,
  next,
  expired: initiallyExpired = false,
}: {
  provider: string;
  email: string;
  methods: ConfirmMethod[];
  next?: string;
  expired?: boolean;
}) {
  const t = useTranslations("auth.linkAccount");
  const tc = useTranslations("common");
  const tv = useTranslations("auth.validation");
  const router = useRouter();
  const passkeys = usePasskeysSupported() && methods.includes("passkey");
  const modes = (["password", "email_code"] as const).filter((mode) => methods.includes(mode));
  const [mode, setMode] = useState<Mode | null>(modes[0] ?? null);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(initiallyExpired);
  const name = PROVIDER_NAMES[provider] ?? provider;
  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";

  function explain(failure: unknown) {
    if (failure instanceof ApiError && failure.status === 419) {
      setExpired(true);
    } else if (failure instanceof ApiError && failure.status === 422) {
      setError(t("notConfirmed"));
    } else if (failure instanceof ApiError && failure.status === 429) {
      setError(t("throttled"));
    } else {
      setError(tc("errors.generic"));
    }
  }

  async function confirm(proof: Record<string, unknown>) {
    setError(null);
    setBusy(true);
    try {
      const { redirect } = await authRequest<{ redirect: string }>("oauth/link", { ...proof, next });
      router.replace(redirect);
      router.refresh();
    } catch (failure) {
      explain(failure);
      setBusy(false);
    }
  }

  async function sendCode() {
    setError(null);
    setBusy(true);
    try {
      await authRequest("oauth/link/email-code", {});
      setCodeSent(true);
    } catch (failure) {
      explain(failure);
    } finally {
      setBusy(false);
    }
  }

  async function confirmWithPasskey() {
    setError(null);
    try {
      const assertion = await getPasskeyAssertion("/api/auth/passkeys/options");
      if (assertion) await confirm({ passkey: { credential: assertion.credential } });
    } catch (failure) {
      explain(failure);
    }
  }

  if (expired) {
    return (
      <AuthCard title={t("expiredTitle")} description={t("expired")}>
        <Button asChild className="w-full">
          <Link href={loginHref}>{t("backToLogin")}</Link>
        </Button>
      </AuthCard>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (mode === "password") {
      if (password === "") return setError(tv("passwordRequired"));
      void confirm({ password });
    } else if (mode === "email_code" && codeSent) {
      if (code.trim() === "") return setError(tv("codeInvalid"));
      void confirm({ email_code: code });
    } else if (mode === "email_code") void sendCode();
  };

  return (
    <AuthCard
      title={t("title", { provider: name })}
      description={t("description", { email, provider: name })}
      footer={
        <Link href={loginHref} className="underline-offset-4 hover:text-foreground hover:underline">
          {t("notYou")}
        </Link>
      }
    >
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormError message={error} />

        {mode === "password" ? (
          <Field label={t("password")}>
            <PasswordInput
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
        ) : null}

        {mode === "email_code" && codeSent ? (
          <div className="grid gap-2">
            <Label htmlFor="link-code">{t("code")}</Label>
            <InputOTP
              id="link-code"
              maxLength={6}
              value={code}
              onChange={setCode}
              onComplete={(value) => void confirm({ email_code: value })}
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="^[0-9]*$"
              containerClassName="justify-between"
            >
              <InputOTPGroup className="w-full [&>*]:flex-1">
                {Array.from({ length: 6 }, (_, index) => (
                  <InputOTPSlot key={index} index={index} />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <p className="text-sm text-muted-foreground">{t("codeSent", { email })}</p>
          </div>
        ) : null}

        {mode ? (
          <Button type="submit" disabled={busy} className="w-full">
            {mode === "email_code" && !codeSent
              ? t("sendCode")
              : busy
                ? t("submitting")
                : t("submit", { provider: name })}
          </Button>
        ) : null}

        <div className="grid justify-items-start gap-1">
          {passkeys ? (
            <Button
              type="button"
              variant={mode ? "link" : "default"}
              className={mode ? "h-auto p-0 text-muted-foreground" : "w-full"}
              disabled={busy}
              onClick={() => void confirmWithPasskey()}
            >
              {mode ? null : <KeyRoundIcon className="size-[18px]" aria-hidden="true" />}
              {mode ? t("usePasskeyInstead") : t("usePasskey")}
            </Button>
          ) : null}
          {modes
            .filter((other) => other !== mode)
            .map((other) => (
              <Button
                key={other}
                type="button"
                variant="link"
                className="h-auto p-0 text-muted-foreground"
                onClick={() => {
                  setMode(other);
                  setError(null);
                }}
              >
                {other === "password" ? t("usePasswordInstead") : t("useCodeInstead")}
              </Button>
            ))}
        </div>
      </form>
    </AuthCard>
  );
}
