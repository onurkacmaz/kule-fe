"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, DownloadIcon, ShieldCheckIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useSession } from "@/components/app/session-provider";
import { ResendVerificationButton } from "@/components/auth/resend-verification-button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CopyField } from "@/components/copy-button";
import { Field, FormError } from "@/components/form/field";
import { PasswordInput } from "@/components/form/password-input";
import { SettingsCard } from "@/components/settings/settings-card";
import { SIGN_IN_METHODS_KEY, SignInMethodsCard } from "@/components/settings/sign-in-methods";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { missingPassword, useConfirmedMutation } from "@/hooks/use-confirmed-mutation";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, SignInMethods, TwoFactorSetup, User } from "@/lib/api/types";
import { initials } from "@/lib/format";
import { logout } from "@/lib/session-client";
import { toastError } from "@/lib/toast-error";

const OAUTH_ERRORS = ["interrupted", "cancelled", "unverified_email", "already_linked", "failed"] as const;

export function SecuritySettings() {
  const methods = useQuery({
    queryKey: SIGN_IN_METHODS_KEY,
    queryFn: () => api<Envelope<SignInMethods>>("/auth/sign-in-methods", { organizationId: null }).then((r) => r.data),
  });
  // Until it is known, assume a password: the forms then ask for it, as before.
  const hasPassword = methods.data?.has_password ?? true;

  useConnectResult();

  return (
    <div className="grid gap-6">
      <AccountCard hasPassword={hasPassword} />
      <SignInMethodsCard methods={methods.data} />
      <PasswordCard hasPassword={hasPassword} />
      <TwoFactorCard hasPassword={hasPassword} />
      <SessionsCard />
    </div>
  );
}

/** Says how a Google/GitHub connect ended (`?connected=` / `?oauth_error=`), once, then tidies the URL. */
function useConnectResult() {
  const t = useTranslations("security.signInMethods");
  const ta = useTranslations("auth.oauthErrors");
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const connected = params.get("connected");
  const error = params.get("oauth_error");

  useEffect(() => {
    if (!connected && !error) return;

    if (connected === "google" || connected === "github") {
      toast.success(t("connected", { provider: connected === "google" ? "Google" : "GitHub" }));
    } else if (OAUTH_ERRORS.includes(error as (typeof OAUTH_ERRORS)[number])) {
      toast.error(ta(error as (typeof OAUTH_ERRORS)[number]));
    }
    router.replace(pathname, { scroll: false });
  }, [connected, error, pathname, router, t, ta]);
}

function AccountCard({ hasPassword }: { hasPassword: boolean }) {
  const t = useTranslations("security.account");
  const tc = useTranslations("common");
  const format = useFormatter();
  const router = useRouter();
  const { user } = useSession();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z
    .object({
      name: z.string().trim().min(1, t("nameRequired")).max(255),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .pipe(z.email(t("emailInvalid"))),
      current_password: z.string(),
    })
    .refine((values) => !hasPassword || values.email === user.email || values.current_password !== "", {
      path: ["current_password"],
      message: t("passwordRequired"),
    });
  type Values = z.input<typeof schema>;

  const form = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, email: user.email, current_password: "" },
  });
  const changesEmail = useWatch({ control: form.control, name: "email" }).trim().toLowerCase() !== user.email;

  const save = useConfirmedMutation({
    // Without a password, an e-mail change is allowed after confirming the identity.
    confirmWhen: hasPassword ? undefined : missingPassword("current_password"),
    mutationFn: ({ current_password, ...values }: z.output<typeof schema>) =>
      api<Envelope<User> & { message: string }>("/auth/profile", {
        method: "PUT",
        organizationId: null,
        body:
          values.email === user.email
            ? { name: values.name }
            : hasPassword
              ? { ...values, current_password }
              : values,
      }),
    onSuccess: (result) => {
      form.reset({ name: result.data.name, email: result.data.email, current_password: "" });
      toast.success(result.message);
      router.refresh();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422) {
        const fields = error.fieldErrors;
        if (fields.current_password) return form.setError("current_password", { message: t("passwordWrong") });
        if (fields.email) return form.setError("email", { message: fields.email[0] });
        if (fields.name) return form.setError("name", { message: fields.name[0] });
        return setFormError(error.message);
      }
      toastError(error, tc);
    },
  });

  return (
    <form
      onSubmit={form.handleSubmit((values) => {
        setFormError(null);
        save.mutate(values);
      })}
      noValidate
    >
      <SettingsCard
        title={t("title")}
        description={t("description")}
        footerNote={user.email_verified_at ? undefined : t("unverifiedHelp")}
        footer={
          <>
            {user.email_verified_at ? null : <ResendVerificationButton variant="outline" className="h-8" />}
            <Button type="submit" size="sm" disabled={save.isPending || !form.formState.isDirty}>
              {tc("actions.save")}
            </Button>
          </>
        }
      >
        <div className="grid gap-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-12">
              <AvatarFallback>{initials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="grid min-w-0 gap-0.5">
              <span className="flex flex-wrap items-center gap-2">
                <span className="truncate font-medium">{user.name}</span>
                {user.email_verified_at ? (
                  <Badge variant="outline" className="gap-1 font-normal">
                    <ShieldCheckIcon className="text-up" />
                    {t("verified")}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-paused/40 font-normal text-paused">
                    {t("unverified")}
                  </Badge>
                )}
              </span>
              <span className="text-sm text-muted-foreground">
                {t("since", { date: format.dateTime(new Date(user.created_at), { dateStyle: "long" }) })}
              </span>
            </div>
          </div>
          <div className="grid gap-5 md:max-w-lg">
            <FormError message={formError} />
            <Field label={t("name")} error={form.formState.errors.name?.message}>
              <Input autoComplete="name" {...form.register("name")} />
            </Field>
            <Field
              label={t("email")}
              description={changesEmail ? t("emailChangeHelp") : undefined}
              error={form.formState.errors.email?.message}
            >
              <Input type="email" autoComplete="email" spellCheck={false} {...form.register("email")} />
            </Field>
            {changesEmail && hasPassword ? (
              <Field
                label={t("password")}
                description={t("passwordHelp")}
                error={form.formState.errors.current_password?.message}
              >
                <PasswordInput autoComplete="current-password" {...form.register("current_password")} />
              </Field>
            ) : null}
          </div>
        </div>
      </SettingsCard>
    </form>
  );
}

export function PasswordCard({ hasPassword }: { hasPassword: boolean }) {
  const t = useTranslations("security.password");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);

  // A password-less account (made with Google, GitHub or a passkey) sets its
  // first password: no current one to type, an identity confirmation instead.
  const schema = z
    .object({
      current_password: hasPassword ? z.string().min(1, t("currentRequired")) : z.string(),
      password: z.string().min(8, t("tooShort")).max(255),
      password_confirmation: z.string(),
    })
    .refine((values) => values.password === values.password_confirmation, {
      path: ["password_confirmation"],
      message: t("mismatch"),
    })
    .refine((values) => !hasPassword || values.password !== values.current_password, {
      path: ["password"],
      message: t("same"),
    });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { current_password: "", password: "", password_confirmation: "" },
  });

  const change = useConfirmedMutation({
    confirmWhen: hasPassword ? undefined : missingPassword("current_password"),
    mutationFn: ({ current_password, ...values }: Values) =>
      api("/auth/password", {
        method: "PUT",
        body: hasPassword ? { current_password, ...values } : values,
        organizationId: null,
      }),
    onSuccess: () => {
      form.reset();
      toast.success(hasPassword ? t("changed") : t("set"));
      void queryClient.invalidateQueries({ queryKey: SIGN_IN_METHODS_KEY });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422) {
        if (error.fieldErrors.current_password && hasPassword) {
          return form.setError("current_password", { message: t("wrong") });
        }
        if (error.fieldErrors.password) return form.setError("password", { message: error.fieldErrors.password[0] });
        return setFormError(error.message);
      }
      toastError(error, tc);
    },
  });

  return (
    <form
      onSubmit={form.handleSubmit((values) => {
        setFormError(null);
        change.mutate(values);
      })}
      noValidate
    >
      <SettingsCard
        title={hasPassword ? t("title") : t("setTitle")}
        description={hasPassword ? t("description") : t("setDescription")}
        footerNote={t("note")}
        footer={
          <Button type="submit" size="sm" disabled={change.isPending}>
            {hasPassword ? t("submit") : t("setSubmit")}
          </Button>
        }
      >
        <div className="grid gap-5 md:max-w-lg">
          <FormError message={formError} />
          {hasPassword ? (
            <Field label={t("current")} error={form.formState.errors.current_password?.message}>
              <PasswordInput autoComplete="current-password" {...form.register("current_password")} />
            </Field>
          ) : null}
          <Field label={t("new")} description={t("rules")} error={form.formState.errors.password?.message}>
            <PasswordInput autoComplete="new-password" {...form.register("password")} />
          </Field>
          <Field label={t("confirm")} error={form.formState.errors.password_confirmation?.message}>
            <PasswordInput autoComplete="new-password" {...form.register("password_confirmation")} />
          </Field>
        </div>
      </SettingsCard>
    </form>
  );
}

function TwoFactorCard({ hasPassword }: { hasPassword: boolean }) {
  const t = useTranslations("security.twoFactor");
  const tc = useTranslations("common");
  const router = useRouter();
  const { user } = useSession();
  const enabled = user.two_factor_enabled && user.two_factor_verified;
  // Turning 2FA on adds a sign-in factor, which the API allows only with a verified e-mail.
  const verified = Boolean(user.email_verified_at);
  const [setupOpen, setSetupOpen] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [disableOpen, setDisableOpen] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  const showCodes = useMutation({
    mutationFn: () =>
      api<Envelope<string[]>>("/2fa/recovery-codes", { organizationId: null }).then((result) => result.data),
    onSuccess: setCodes,
    onError: (error) => toastError(error, tc),
  });

  return (
    <>
      <SettingsCard
        title={t("title")}
        description={t("description")}
        action={
          enabled ? (
            <Badge variant="outline" className="gap-1.5">
              <span className="size-1.5 rounded-full bg-up" aria-hidden="true" />
              {t("on")}
            </Badge>
          ) : (
            <Badge variant="secondary">{t("off")}</Badge>
          )
        }
        footerNote={enabled ? t("onHelp") : verified ? t("offHelp") : t("verifyFirst")}
        footer={
          enabled ? (
            <>
              <Button variant="outline" size="sm" disabled={showCodes.isPending} onClick={() => showCodes.mutate()}>
                {t("showCodes")}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDisableOpen(true)}>
                {t("disable")}
              </Button>
            </>
          ) : (
            <Button size="sm" disabled={!verified} onClick={() => setSetupOpen(true)}>
              {t("enable")}
            </Button>
          )
        }
      />
      <SetupDialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        onDone={() => {
          setSetupOpen(false);
          router.refresh();
        }}
      />
      <RecoveryCodesDialog
        codes={codes}
        onClose={() => setCodes(null)}
        onRegenerate={() => setConfirmRegenerate(true)}
      />
      <ConfirmDialog
        open={confirmRegenerate}
        onOpenChange={setConfirmRegenerate}
        title={t("regenerateTitle")}
        description={t("regenerateDescription")}
        confirmLabel={t("regenerate")}
        onConfirm={async () => {
          try {
            const result = await api<Envelope<string[]>>("/2fa/recovery-codes", {
              method: "POST",
              organizationId: null,
            });
            setCodes(result.data);
            toast.success(t("regenerated"));
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
        }}
      />
      <DisableDialog
        hasPassword={hasPassword}
        open={disableOpen}
        onOpenChange={setDisableOpen}
        onDone={() => {
          setDisableOpen(false);
          router.refresh();
        }}
      />
    </>
  );
}

function SetupDialog({
  open,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations("security.twoFactor.setup");
  const tc = useTranslations("common");
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const codeInput = useRef<HTMLInputElement>(null);

  const start = useMutation({
    mutationFn: () =>
      api<Envelope<TwoFactorSetup>>("/2fa/enable", { method: "POST", organizationId: null }).then(
        (result) => result.data,
      ),
    onSuccess: setSetup,
    onError: (failure) => {
      toastError(failure, tc);
      onOpenChange(false);
    },
  });

  const confirm = useMutation({
    mutationFn: (value: string) =>
      api<Envelope<{ verified: boolean; recovery_codes: string[] }>>("/2fa/confirm", {
        method: "POST",
        body: { code: value },
        organizationId: null,
      }).then((result) => result.data),
    onSuccess: (result) => setCodes(result.recovery_codes),
    onError: (failure) => {
      setCode("");
      // Let the person type the next code right away.
      requestAnimationFrame(() => codeInput.current?.focus());
      if (failure instanceof ApiError && failure.status === 422) return setError(t("invalid"));
      toastError(failure, tc);
    },
  });

  const reset = () => {
    setSetup(null);
    setCode("");
    setError(null);
    setCodes(null);
  };

  const submit = (value: string) => {
    if (value.length !== 6) return setError(t("incomplete"));
    setError(null);
    confirm.mutate(value);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (codes) return onDone();
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent
        closeLabel={tc("actions.close")}
        // Opening the dialog starts the setup; the API returns the same secret until it is confirmed.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (!setup && !start.isPending) start.mutate();
        }}
      >
        {codes ? (
          <>
            <DialogHeader>
              <DialogTitle>{t("doneTitle")}</DialogTitle>
              <DialogDescription>{t("doneDescription")}</DialogDescription>
            </DialogHeader>
            <CodesList codes={codes} />
            <DialogFooter>
              <Button
                onClick={() => {
                  reset();
                  onDone();
                }}
              >
                {t("saved")}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              submit(code);
            }}
          >
            <DialogHeader>
              <DialogTitle>{t("title")}</DialogTitle>
              <DialogDescription>{t("description")}</DialogDescription>
            </DialogHeader>
            <div className="grid justify-items-center gap-4 rounded-lg border bg-muted/30 p-5">
              {setup ? (
                <div className="rounded-md bg-white p-3">
                  <QRCodeSVG value={setup.totp_uri} size={168} marginSize={0} title={t("qr")} />
                </div>
              ) : (
                <div className="size-[192px] animate-pulse rounded-md bg-muted" aria-hidden="true" />
              )}
              <div className="grid w-full gap-1.5">
                <span className="text-center text-xs text-muted-foreground">{t("manual")}</span>
                {setup ? <CopyField value={setup.secret} label={t("copyKey")} /> : null}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="two-factor-code">{t("code")}</Label>
              <InputOTP
                ref={codeInput}
                id="two-factor-code"
                maxLength={6}
                value={code}
                onChange={(value) => {
                  setCode(value);
                  if (error) setError(null);
                }}
                onComplete={submit}
                disabled={!setup || confirm.isPending}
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
              {error ? (
                <p className="text-sm text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                {tc("actions.cancel")}
              </Button>
              <Button type="submit" disabled={!setup || confirm.isPending}>
                {t("submit")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CodesList({ codes }: { codes: string[] }) {
  const t = useTranslations("security.twoFactor.codes");
  const text = codes.join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([`${text}\n`], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "kule-recovery-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-3">
      <ol className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border bg-muted/30 p-4 font-mono text-sm">
        {codes.map((recovery) => (
          <li key={recovery} className="tabular-nums">
            {recovery}
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">{t("help")}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          <CopyIcon />
          {t("copy")}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={download}>
          <DownloadIcon />
          {t("download")}
        </Button>
      </div>
    </div>
  );
}

function RecoveryCodesDialog({
  codes,
  onClose,
  onRegenerate,
}: {
  codes: string[] | null;
  onClose: () => void;
  onRegenerate: () => void;
}) {
  const t = useTranslations("security.twoFactor");
  const tc = useTranslations("common");

  return (
    <Dialog open={codes !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={tc("actions.close")}>
        <DialogHeader>
          <DialogTitle>{t("codesTitle")}</DialogTitle>
          <DialogDescription>{t("codesDescription")}</DialogDescription>
        </DialogHeader>
        {codes ? <CodesList codes={codes} /> : null}
        <DialogFooter>
          <Button variant="outline" onClick={onRegenerate}>
            {t("regenerate")}
          </Button>
          <Button onClick={onClose}>{tc("actions.close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DisableDialog({
  hasPassword,
  open,
  onOpenChange,
  onDone,
}: {
  hasPassword: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations("security.twoFactor.disableDialog");
  const tc = useTranslations("common");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const disable = useConfirmedMutation({
    confirmWhen: hasPassword ? undefined : missingPassword("password"),
    mutationFn: () =>
      api("/2fa/disable", { method: "POST", body: hasPassword ? { password } : {}, organizationId: null }),
    onSuccess: () => {
      toast.success(t("done"));
      setPassword("");
      onDone();
    },
    onError: (failure) => {
      if (failure instanceof ApiError && failure.status === 422) return setError(t("wrong"));
      toastError(failure, tc);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setPassword("");
          setError(null);
        }
      }}
    >
      <DialogContent closeLabel={tc("actions.close")}>
        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (hasPassword && !password) return setError(t("required"));
            setError(null);
            disable.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{hasPassword ? t("description") : t("descriptionNoPassword")}</DialogDescription>
          </DialogHeader>
          {hasPassword ? (
            <Field label={t("password")} error={error ?? undefined}>
              <PasswordInput
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoFocus
              />
            </Field>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" variant="destructive" disabled={disable.isPending}>
              {t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SessionsCard() {
  const t = useTranslations("security.sessions");
  const [open, setOpen] = useState(false);

  return (
    <>
      <SettingsCard
        title={t("title")}
        description={t("description")}
        footer={
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            {t("action")}
          </Button>
        }
      />
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t("confirmTitle")}
        description={t("confirmDescription")}
        confirmLabel={t("action")}
        onConfirm={async () => {
          await logout(true);
          // A full load clears every cached query of the signed-out session.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
          window.location.assign("/login");
        }}
      />
    </>
  );
}
