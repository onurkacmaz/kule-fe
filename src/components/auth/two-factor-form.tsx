"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { Field, FormError } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/errors";
import { authRequest } from "@/lib/auth-client";
import { safeNext } from "@/lib/navigation";

export function TwoFactorForm({ next }: { next?: string }) {
  const t = useTranslations("auth.twoFactor");
  const tv = useTranslations("auth.validation");
  const tc = useTranslations("common");
  const router = useRouter();
  const [mode, setMode] = useState<"code" | "recovery">("code");
  const [code, setCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event?: React.FormEvent) {
    event?.preventDefault();
    setError(null);

    if (mode === "code" && !/^\d{6}$/.test(code)) {
      setError(tv("codeInvalid"));
      return;
    }
    if (mode === "recovery" && recoveryCode.trim() === "") {
      setError(tv("recoveryCodeRequired"));
      return;
    }

    setSubmitting(true);

    try {
      await authRequest("two-factor", mode === "code" ? { code } : { recovery_code: recoveryCode.trim() });
      router.replace(safeNext(next));
      router.refresh();
    } catch (failure) {
      setSubmitting(false);

      if (failure instanceof ApiError && failure.status === 419) {
        setExpired(true);
      } else if (failure instanceof ApiError && (failure.status === 422 || failure.status === 401)) {
        setError(t("invalid"));
        setCode("");
      } else if (failure instanceof ApiError && failure.status === 429) {
        setError(tc("errors.rateLimited"));
      } else {
        setError(tc("errors.generic"));
      }
    }
  }

  if (expired) {
    return (
      <AuthCard title={t("title")} description={t("expired")}>
        <Button asChild className="w-full">
          <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>{t("backToLogin")}</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t("title")}
      description={mode === "code" ? t("description") : t("recoveryDescription")}
      footer={
        <Link href="/login" className="underline-offset-4 hover:text-foreground hover:underline">
          {t("backToLogin")}
        </Link>
      }
    >
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormError message={error} />
        {mode === "code" ? (
          <div className="grid gap-2">
            <Label htmlFor="otp">{t("code")}</Label>
            <InputOTP
              id="otp"
              maxLength={6}
              value={code}
              onChange={(value) => {
                setCode(value);
                if (value.length === 6) setError(null);
              }}
              onComplete={() => void submit()}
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
          </div>
        ) : (
          <Field label={t("recoveryCode")}>
            <Input
              value={recoveryCode}
              onChange={(event) => setRecoveryCode(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              autoFocus
              className="font-mono"
            />
          </Field>
        )}
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? t("submitting") : t("submit")}
        </Button>
        <Button
          type="button"
          variant="link"
          className="h-auto p-0 text-muted-foreground"
          onClick={() => {
            setMode(mode === "code" ? "recovery" : "code");
            setError(null);
          }}
        >
          {mode === "code" ? t("useRecoveryCode") : t("useCode")}
        </Button>
      </form>
    </AuthCard>
  );
}
