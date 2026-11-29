"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Envelope, Organization } from "@/lib/api/types";
import { switchOrganization } from "@/lib/session-client";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

/**
 * Creates an organization and opens its dashboard. `framed` puts it in a card
 * whose footer holds the note and the buttons, for pages inside the app.
 */
export function CreateOrganizationForm({
  actions,
  footerNote,
  framed = false,
  className,
}: {
  actions?: React.ReactNode;
  footerNote?: React.ReactNode;
  framed?: boolean;
  className?: string;
}) {
  const t = useTranslations("organizations.form");
  const tc = useTranslations("common");

  const schema = z.object({
    name: z.string().trim().min(1, t("nameRequired")).max(255),
    description: z.string().trim().max(1000),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: "", description: "" } });

  const create = useMutation({
    mutationFn: async (values: Values) => {
      const result = await api<Envelope<Organization>>("/organizations", {
        method: "POST",
        organizationId: null,
        body: { name: values.name, description: values.description === "" ? null : values.description },
      });
      await switchOrganization(result.data.id);
    },
    onSuccess: () => {
      // A full load starts the new organization with a fresh session and no cached data.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
      window.location.assign("/dashboard");
    },
    onError: (error) => toastError(error, tc),
  });

  const fields = (
    <>
      <Field label={t("name")} description={t("nameHelp")} error={form.formState.errors.name?.message}>
        <Input autoComplete="organization" autoFocus placeholder={t("namePlaceholder")} {...form.register("name")} />
      </Field>
      <Field label={t("about")} description={t("aboutHelp")} error={form.formState.errors.description?.message}>
        <Textarea rows={3} placeholder={t("aboutPlaceholder")} {...form.register("description")} />
      </Field>
    </>
  );
  // In a card the action sits at the end of the footer; on its own (first sign-in) it spans the form like the sign-in button.
  const buttons = (
    <div className={cn("flex flex-wrap items-center gap-2", framed ? "ml-auto justify-end" : "w-full")}>
      {actions}
      <Button type="submit" disabled={create.isPending || create.isSuccess} className={framed ? undefined : "w-full"}>
        {t("submit")}
      </Button>
    </div>
  );
  const submit = form.handleSubmit((values) => create.mutate(values));

  if (framed) {
    return (
      <form onSubmit={submit} noValidate className={className}>
        <Card className="gap-0 overflow-hidden py-0">
          <CardContent className="grid gap-5 py-6">{fields}</CardContent>
          <CardFooter className="flex-wrap justify-between gap-3 border-t py-3 [.border-t]:pt-3">
            {footerNote ? <p className="text-sm text-muted-foreground">{footerNote}</p> : null}
            {buttons}
          </CardFooter>
        </Card>
      </form>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={cn("grid gap-5", className)}>
      {fields}
      {buttons}
    </form>
  );
}
