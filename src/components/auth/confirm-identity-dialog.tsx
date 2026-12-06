"use client";

import { useQuery } from "@tanstack/react-query";
import { KeyRoundIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useRef, useState } from "react";

import { usePasskeysSupported } from "@/components/auth/alternative-sign-in";
import { Field, FormError } from "@/components/form/field";
import { PasswordInput } from "@/components/form/password-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { ConfirmIdentityContext } from "@/hooks/use-confirmed-mutation";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { ConfirmMethod, Envelope } from "@/lib/api/types";
import { getPasskeyAssertion } from "@/lib/passkeys";

type TypedMethod = "password" | "totp" | "email_code";
const ORDER: ConfirmMethod[] = ["password", "passkey", "totp", "email_code"];

type Pending = { resolve: () => void; reject: (reason: Error) => void; promise: Promise<void> };

/**
 * Holds the one confirmation dialog of the app. Any `useConfirmedMutation`
 * below it opens the dialog on a 423 and waits for it; two requests at once
 * share the same dialog.
 */
export function ConfirmIdentityProvider({ children }: { children: React.ReactNode }) {
  const pending = useRef<Pending | null>(null);
  const [open, setOpen] = useState(false);

  const request = useCallback(() => {
    if (pending.current) return pending.current.promise;

    let settle!: Pick<Pending, "resolve" | "reject">;
    const promise = new Promise<void>((resolve, reject) => {
      settle = { resolve, reject };
    });
    pending.current = { ...settle, promise };
    setOpen(true);
    return promise;
  }, []);

  const finish = useCallback((confirmed: boolean) => {
    const current = pending.current;
    pending.current = null;
    setOpen(false);
    if (confirmed) current?.resolve();
    else current?.reject(new Error("Confirmation cancelled"));
  }, []);

  return (
    <ConfirmIdentityContext.Provider value={request}>
      {children}
      <ConfirmIdentityDialog open={open} onConfirmed={() => finish(true)} onCancel={() => finish(false)} />
    </ConfirmIdentityContext.Provider>
  );
}

export function ConfirmIdentityDialog({
  open,
  onConfirmed,
  onCancel,
}: {
  open: boolean;
  onConfirmed: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("auth.confirmIdentity");
  const tc = useTranslations("common");

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onCancel())}>
      <DialogContent closeLabel={tc("actions.close")} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so every confirmation starts clean. */}
        {open ? <ConfirmIdentityForm onConfirmed={onConfirmed} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ConfirmIdentityForm({ onConfirmed }: { onConfirmed: () => void }) {
  const t = useTranslations("auth.confirmIdentity");
  const tc = useTranslations("common");
  const tv = useTranslations("auth.validation");
  const passkeysHere = usePasskeysSupported();
  const query = useQuery({
    queryKey: ["auth", "confirm-methods"],
    queryFn: () => api<Envelope<{ methods: ConfirmMethod[] }>>("/auth/confirm/methods"),
    select: ({ data }) => ORDER.filter((method) => data.methods.includes(method)),
    staleTime: 0,
  });
  const [chosen, setChosen] = useState<TypedMethod | null>(null);
  const [value, setValue] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = query.data ?? [];
  const typed = methods.filter((method): method is TypedMethod => method !== "passkey");
  const passkey = passkeysHere && methods.includes("passkey");
  // The first typed method, password first, until the person picks another.
  const mode = chosen ?? typed[0] ?? null;

  function explain(failure: unknown) {
    if (failure instanceof ApiError && failure.status === 422) setError(t("notConfirmed"));
    else if (failure instanceof ApiError && failure.status === 429) setError(t("throttled"));
    else setError(tc("errors.generic"));
  }

  async function confirm(proof: Record<string, unknown>) {
    setError(null);
    setBusy(true);
    try {
      await api("/auth/confirm", { method: "POST", body: proof });
      onConfirmed();
    } catch (failure) {
      explain(failure);
      setBusy(false);
    }
  }

  async function sendCode() {
    setError(null);
    setBusy(true);
    try {
      await api("/auth/confirm/email-code", { method: "POST" });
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
      const assertion = await getPasskeyAssertion("/api/backend/auth/passkeys/assertion-options");
      if (assertion?.challenge_id) {
        await confirm({ passkey: { challenge_id: assertion.challenge_id, credential: assertion.credential } });
      }
    } catch (failure) {
      explain(failure);
    }
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const empty = value.trim() === "";
    if (mode === "password" && empty) return setError(tv("passwordRequired"));
    if ((mode === "totp" || (mode === "email_code" && codeSent)) && empty) return setError(tv("codeInvalid"));
    if (mode === "password") void confirm({ password: value });
    else if (mode === "totp") void confirm({ code: value });
    else if (mode === "email_code" && codeSent) void confirm({ email_code: value });
    else if (mode === "email_code") void sendCode();
  };

  if (query.isPending) {
    return <p className="text-sm text-muted-foreground">{t("loading")}</p>;
  }
  if (query.isError) {
    return <FormError message={tc("errors.generic")} />;
  }

  const code = (id: string, label: string, hint?: string) => (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <InputOTP
        id={id}
        maxLength={6}
        value={value}
        onChange={setValue}
        onComplete={(completed) => void confirm(mode === "totp" ? { code: completed } : { email_code: completed })}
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
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <FormError message={error} />

      {mode === "password" ? (
        <Field label={t("password")}>
          <PasswordInput
            autoComplete="current-password"
            autoFocus
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </Field>
      ) : null}
      {mode === "totp" ? code("confirm-totp", t("totp")) : null}
      {mode === "email_code" && codeSent ? code("confirm-email-code", t("emailCode"), t("codeSent")) : null}

      {mode ? (
        <Button type="submit" disabled={busy} className="w-full">
          {mode === "email_code" && !codeSent ? t("sendCode") : busy ? t("submitting") : t("submit")}
        </Button>
      ) : null}

      {passkey || typed.length > 1 ? (
        <div className="grid justify-items-start gap-1">
          {passkey ? (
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
          {typed
            .filter((other) => other !== mode)
            .map((other) => (
              <Button
                key={other}
                type="button"
                variant="link"
                className="h-auto p-0 text-muted-foreground"
                onClick={() => {
                  setChosen(other);
                  setValue("");
                  setError(null);
                  // Coming back to the e-mail code starts at "send": a code
                  // field with no fresh code behind it is a dead end.
                  setCodeSent(false);
                }}
              >
                {t(`use.${other}`)}
              </Button>
            ))}
        </div>
      ) : null}
    </form>
  );
}
