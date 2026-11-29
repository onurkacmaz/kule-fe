"use client";

import { useMutation } from "@tanstack/react-query";
import { MonitorSmartphoneIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useSyncExternalStore } from "react";

import { SettingsCard } from "@/components/settings/settings-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  isInstalled,
  isIOS,
  storedPushSubscriptionId,
  subscribeToPush,
  unsubscribeFromPush,
} from "@/lib/push/subscribe";
import { usePushConfig } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

/** The push states the switch can be in. Null until the browser has told us. */
type DeviceState = "on" | "off" | "denied" | "needs-install";

/** Reads what this browser says about push; it only ever changes from a user action. */
function devicePushState(): DeviceState {
  if (isIOS() && !isInstalled()) {
    return "needs-install";
  }

  const permission = typeof Notification === "undefined" ? "default" : Notification.permission;

  return permission === "denied"
    ? "denied"
    : permission === "granted" && storedPushSubscriptionId() !== null
      ? "on"
      : "off";
}

// There is nothing to subscribe to: the state moves only when the user acts.
const subscribeToNothing = () => () => {};

/**
 * "Alerts on this device": the per-browser push switch, independent of the
 * channels below. iOS only delivers push to an app installed on the home
 * screen, so it says so instead of asking for a permission that cannot work.
 */
export function DevicePush() {
  const t = useTranslations("notificationChannels.device");
  const tc = useTranslations("common");
  const config = usePushConfig();

  // Null while the server renders: the switch answers once the browser has.
  const state = useSyncExternalStore(subscribeToNothing, devicePushState, () => null);

  const enable = useMutation({
    mutationFn: subscribeToPush,
    onSuccess: (result) => {
      if (result === "subscribed") {
        toast.success(t("turnedOn"));
        return;
      }

      // The denied and needs-install outcomes read back from the browser;
      // only the unsupported one has nothing to show for itself.
      if (result === "unsupported") {
        toast.error(t("unsupported"));
      }
    },
    onError: (error) => toastError(error, tc),
  });

  const disable = useMutation({
    mutationFn: unsubscribeFromPush,
    onSuccess: () => toast.success(t("turnedOff")),
    onError: (error) => toastError(error, tc),
  });

  if (config.isPending) {
    return <Skeleton className="h-32 rounded-lg" />;
  }

  // A server without the web push keys never offers the option.
  if (config.isError || !config.data.enabled) {
    return null;
  }

  const busy = enable.isPending || disable.isPending;

  return (
    <SettingsCard title={t("title")} description={t("description")}>
      <div className="grid gap-4">
        <label className="flex items-start justify-between gap-6">
          <span className="flex items-start gap-3">
            <MonitorSmartphoneIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="grid gap-1">
              <span className="text-sm font-medium">{t("toggle")}</span>
              <span className="text-sm text-muted-foreground">{t("toggleHelp")}</span>
            </span>
          </span>
          <Switch
            checked={state === "on"}
            disabled={state === null || state === "needs-install" || busy}
            onCheckedChange={(checked) => (checked ? enable.mutate() : disable.mutate())}
            aria-label={t("toggle")}
          />
        </label>

        {state === "needs-install" ? <p className="text-sm text-muted-foreground">{t("needsInstall")}</p> : null}
        {state === "denied" ? <p className="text-sm text-muted-foreground">{t("denied")}</p> : null}
      </div>
    </SettingsCard>
  );
}
