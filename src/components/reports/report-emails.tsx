"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api/client";
import type { Envelope, MonitoringSettings } from "@/lib/api/types";
import { keys, useMonitoringSettings } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

type Report = "weekly" | "monthly";

/** The weekly summary and the monthly report: e-mails only admins can switch. */
export function ReportEmails() {
  const t = useTranslations("reports");
  const tc = useTranslations("common");
  const { organization, isAdmin } = useSession();
  const queryClient = useQueryClient();
  const settings = useMonitoringSettings();

  const update = useMutation({
    mutationFn: (body: Partial<MonitoringSettings>) =>
      api<Envelope<MonitoringSettings>>("/monitoring/settings", { method: "PUT", body }),
    onSuccess: (result, body) => {
      queryClient.setQueryData(keys.monitoringSettings(organization.id), result.data);
      const report: Report = "monthly_report" in body ? "monthly" : "weekly";
      toast.success(t(`${report}.${result.data[`${report}_report`] ? "on" : "off"}`));
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <Card className="gap-4 print:hidden">
      <CardHeader>
        <CardTitle>{t("emails.title")}</CardTitle>
        <CardDescription>{t("emails.description")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 sm:grid-cols-2 sm:gap-8">
        {(["weekly", "monthly"] as const).map((report) => (
          <EmailToggle
            key={report}
            label={t(`${report}.label`)}
            help={t(`${report}.help`)}
            checked={settings.data?.[`${report}_report`] ?? false}
            disabled={!isAdmin || settings.isPending || update.isPending}
            onChange={(checked) => update.mutate({ [`${report}_report`]: checked })}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function EmailToggle({
  label,
  help,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  help: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();

  return (
    <div className="flex items-start justify-between gap-6">
      <label htmlFor={id} className="grid gap-1">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm text-muted-foreground">{help}</span>
      </label>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
}
