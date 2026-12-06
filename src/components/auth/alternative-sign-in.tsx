"use client";

import { KeyRoundIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";

import { ProviderMark } from "@/components/auth/provider-marks";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { finishPasskeySignIn, getPasskeyAssertion, passkeysSupported } from "@/lib/passkeys";
import { cn } from "@/lib/utils";

export type SocialProvider = "google" | "github";

const noop = () => () => {};

/** Whether passkeys work here; false while rendering on the server. */
export function usePasskeysSupported(): boolean {
  return useSyncExternalStore(noop, passkeysSupported, () => false);
}

/** The sign-in route for a provider, carrying `next` when there is one. */
export function providerHref(provider: SocialProvider, next?: string): string {
  return next ? `/api/auth/oauth/${provider}?${new URLSearchParams({ next })}` : `/api/auth/oauth/${provider}`;
}

/**
 * The other ways in, above the e-mail form: Google, GitHub and a passkey.
 * Providers the API has turned off get no button; the passkey button shows only
 * where the browser can use one.
 */
export function AlternativeSignIn({
  providers,
  next,
  passkey = true,
}: {
  providers: SocialProvider[];
  next?: string;
  passkey?: boolean;
}) {
  const t = useTranslations("auth.alternatives");
  const tc = useTranslations("common");
  const router = useRouter();
  const supported = usePasskeysSupported();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const showPasskey = passkey && supported;

  if (providers.length === 0 && !showPasskey) {
    return null;
  }

  async function signInWithPasskey() {
    setError(null);
    setPending(true);

    try {
      const assertion = await getPasskeyAssertion("/api/auth/passkeys/options");
      if (!assertion) return;

      router.replace(await finishPasskeySignIn(assertion.credential, next));
      router.refresh();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 429) {
        setError(t("throttled"));
      } else if (failure instanceof ApiError && (failure.status === 422 || failure.status === 419)) {
        setError(t("passkeyRejected"));
      } else {
        setError(tc("errors.generic"));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-2">
      {providers.length > 0 ? (
        <div className={cn("grid gap-2", providers.length > 1 && "sm:grid-cols-2")}>
          {providers.map((provider) => (
            <a
              key={provider}
              href={providerHref(provider, next)}
              className={buttonVariants({ variant: "secondary", size: "lg", className: "w-full" })}
            >
              <ProviderMark provider={provider} className="size-[18px]" />
              {t(provider)}
            </a>
          ))}
        </div>
      ) : null}
      {showPasskey ? (
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          disabled={pending}
          onClick={signInWithPasskey}
        >
          <KeyRoundIcon className="size-[18px]" aria-hidden="true" />
          {pending ? t("passkeyWaiting") : t("passkey")}
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <p className="pt-4 text-sm text-muted-foreground">{t("withEmail")}</p>
    </div>
  );
}
