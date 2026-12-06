"use client";

import { startRegistration } from "@simplewebauthn/browser";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { KeyRoundIcon, RectangleEllipsisIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { usePasskeysSupported } from "@/components/auth/alternative-sign-in";
import { ProviderMark } from "@/components/auth/provider-marks";
import { ResendVerificationButton } from "@/components/auth/resend-verification-button";
import { SettingsCard } from "@/components/settings/settings-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirmedMutation } from "@/hooks/use-confirmed-mutation";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, Passkey, SignInMethods } from "@/lib/api/types";
import { authRequest } from "@/lib/auth-client";
import { defaultPasskeyName, isLastMethod } from "@/lib/sign-in-methods";
import { toastError } from "@/lib/toast-error";

export const SIGN_IN_METHODS_KEY = ["auth", "sign-in-methods"] as const;

const PROVIDERS = ["google", "github"] as const;
const PROVIDER_NAMES = { google: "Google", github: "GitHub" } as const;

/** One mark per row, all the same size, so every row's text starts on the same line. */
const MARK = "size-[18px] shrink-0";

function isCancel(error: unknown) {
  return error instanceof Error && (error.name === "NotAllowedError" || error.name === "AbortError");
}

/**
 * Every way into the account, one row each: the password, each passkey, and
 * Google and GitHub. The last remaining way cannot be removed; adding one
 * needs a verified e-mail address. Sensitive changes ask the person to
 * confirm who they are first (see useConfirmedMutation).
 */
export function SignInMethodsCard({ methods }: { methods: SignInMethods | undefined }) {
  const t = useTranslations("security.signInMethods");
  const tc = useTranslations("common");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const passkeysHere = usePasskeysSupported();
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: SIGN_IN_METHODS_KEY });

  const addPasskey = useConfirmedMutation({
    mutationFn: async () => {
      const { data } = await api<
        Envelope<{ challenge_id: string; options: Parameters<typeof startRegistration>[0]["optionsJSON"] }>
      >("/auth/passkeys/registration-options", { method: "POST", organizationId: null });
      const credential = await startRegistration({ optionsJSON: data.options });
      await api("/auth/passkeys", {
        method: "POST",
        organizationId: null,
        body: { challenge_id: data.challenge_id, credential, name: defaultPasskeyName(navigator.userAgent) },
      });
    },
    onSuccess: () => {
      toast.success(t("passkeyAdded"));
      void refresh();
    },
    onError: (error) => {
      if (isCancel(error)) return;
      if (error instanceof ApiError && error.status === 422) return toast.error(t("passkeyNotAdded"));
      toastError(error, tc);
    },
  });

  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api(`/auth/passkeys/${id}`, { method: "PATCH", organizationId: null, body: { name } }),
    onSuccess: () => {
      setEditing(null);
      void refresh();
    },
    onError: (error) => toastError(error, tc),
  });

  const removePasskey = useConfirmedMutation({
    mutationFn: (passkey: Passkey) => api(`/auth/passkeys/${passkey.id}`, { method: "DELETE", organizationId: null }),
    onSuccess: () => {
      toast.success(t("passkeyRemoved"));
      void refresh();
    },
    onError: (error) =>
      error instanceof ApiError && error.status === 422 ? toast.error(t("lastMethod")) : toastError(error, tc),
  });

  const connect = useConfirmedMutation({
    mutationFn: (provider: (typeof PROVIDERS)[number]) => authRequest<{ url: string }>(`oauth/${provider}`, {}),
    // Off to Google/GitHub; the callback brings the browser back here.
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (error) => toastError(error, tc),
  });

  const disconnect = useConfirmedMutation({
    mutationFn: (provider: (typeof PROVIDERS)[number]) =>
      api(`/auth/oauth/${provider}`, { method: "DELETE", organizationId: null }),
    onSuccess: (_, provider) => {
      toast.success(t("disconnected", { provider: PROVIDER_NAMES[provider] }));
      void refresh();
    },
    onError: (error) =>
      error instanceof ApiError && error.status === 422 ? toast.error(t("lastMethod")) : toastError(error, tc),
  });

  if (!methods) {
    return (
      <SettingsCard title={t("title")} description={t("description")}>
        <div className="grid gap-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-12" />
          ))}
        </div>
      </SettingsCard>
    );
  }

  const last = isLastMethod(methods);
  // The password is not removed from this card, so the note is for a lone passkey or provider.
  const lastRemovable = last && !methods.has_password;
  const verified = methods.email_verified;
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium" });

  return (
    <SettingsCard
      title={t("title")}
      description={t("description")}
      contentClassName="px-0"
      footerNote={!verified ? t("verifyFirst") : lastRemovable ? t("lastMethodNote") : undefined}
      footer={
        <>
          {!verified ? <ResendVerificationButton variant="outline" className="h-8" /> : null}
          {passkeysHere ? (
            <Button size="sm" disabled={!verified || addPasskey.isPending} onClick={() => addPasskey.mutate()}>
              {addPasskey.isPending ? t("addingPasskey") : t("addPasskey")}
            </Button>
          ) : null}
        </>
      }
    >
      <ul className="divide-y border-t">
        <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
          <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
            <RectangleEllipsisIcon className={MARK} aria-hidden="true" />
            <div className="grid min-w-0">
              <span className="text-sm font-medium">{t("password")}</span>
              <span className="text-sm text-muted-foreground">
                {methods.has_password ? t("passwordSet") : t("passwordNotSet")}
              </span>
            </div>
          </div>
        </li>

        {methods.passkeys.map((passkey) => (
          <li key={passkey.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
            <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
              <KeyRoundIcon className={MARK} aria-hidden="true" />
              <div className="grid min-w-0 flex-1">
                {editing?.id === passkey.id ? (
                  <form
                    className="flex items-center gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const name = editing.name.trim();
                      if (name && name !== passkey.name) rename.mutate({ id: passkey.id, name });
                      else setEditing(null);
                    }}
                  >
                    <Input
                      aria-label={t("passkeyName")}
                      value={editing.name}
                      maxLength={100}
                      autoFocus
                      className="h-8"
                      onChange={(event) => setEditing({ id: passkey.id, name: event.target.value })}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") setEditing(null);
                      }}
                    />
                    <Button type="submit" size="sm" variant="outline" disabled={rename.isPending}>
                      {tc("actions.save")}
                    </Button>
                  </form>
                ) : (
                  <span className="truncate text-sm font-medium">{passkey.name}</span>
                )}
                <span className="text-sm text-muted-foreground">
                  {passkey.last_used_at
                    ? t("passkeyUsed", { added: date(passkey.created_at), used: date(passkey.last_used_at) })
                    : t("passkeyNeverUsed", { added: date(passkey.created_at) })}
                </span>
              </div>
            </div>
            {editing?.id === passkey.id ? null : (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEditing({ id: passkey.id, name: passkey.name })}>
                  {t("rename")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={last || removePasskey.isPending}
                  onClick={() => removePasskey.mutate(passkey)}
                >
                  {t("remove")}
                </Button>
              </div>
            )}
          </li>
        ))}

        {PROVIDERS.map((provider) => {
          const connected = methods.providers.find((identity) => identity.provider === provider);
          const available = methods.available_providers.includes(provider);
          if (!connected && !available) return null;

          return (
            <li key={provider} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
              <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                <ProviderMark provider={provider} className={MARK} />
                <div className="grid min-w-0">
                  <span className="text-sm font-medium">{PROVIDER_NAMES[provider]}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {connected
                      ? t("connectedAs", { email: connected.email ?? "", date: date(connected.connected_at) })
                      : t("notConnected")}
                  </span>
                </div>
              </div>
              {connected ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={last || disconnect.isPending}
                  onClick={() => disconnect.mutate(provider)}
                >
                  {t("disconnect")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!verified || connect.isPending}
                  onClick={() => connect.mutate(provider)}
                >
                  {t("connect")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </SettingsCard>
  );
}
