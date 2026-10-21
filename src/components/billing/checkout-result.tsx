"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleCheckIcon, CircleXIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/lib/queries";

/** Where checkout sends people back: the plan changed, or they left checkout. */
export function CheckoutResult({ outcome }: { outcome: "success" | "cancel" }) {
  const t = useTranslations("billing.checkout");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const subscription = useSubscription();

  useEffect(() => {
    if (outcome !== "success") return;
    // The new plan changes limits everywhere, including the session's sidebar card.
    queryClient.invalidateQueries({ queryKey: ["org", organization.id] });
    router.refresh();
  }, [outcome, organization.id, queryClient, router]);

  const success = outcome === "success";
  const Icon = success ? CircleCheckIcon : CircleXIcon;
  const plan = subscription.data?.plan?.name;

  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-5 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border bg-card shadow-xs">
        <Icon className={success ? "size-6 text-up" : "size-6 text-muted-foreground"} aria-hidden="true" />
      </span>
      <div className="grid gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{success ? t("successTitle") : t("cancelTitle")}</h1>
        <p className="text-sm text-pretty text-muted-foreground">
          {success ? (plan ? t("successDescription", { plan }) : t("successPending")) : t("cancelDescription")}
        </p>
        {success ? <p className="text-sm text-pretty text-muted-foreground">{t("successNote")}</p> : null}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {success ? (
          <>
            <Button asChild variant="outline">
              <Link href="/settings/billing">{t("billing")}</Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard">{t("dashboard")}</Link>
            </Button>
          </>
        ) : (
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard">{t("dashboard")}</Link>
            </Button>
            <Button asChild>
              <Link href="/plans">{t("plans")}</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
