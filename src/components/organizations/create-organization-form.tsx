"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Envelope, Organization } from "@/lib/api/types";
import { switchOrganization } from "@/lib/session-client";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

/** Creates an organization and opens its dashboard. */
export function CreateOrganizationForm({ actions, className }: { actions?: React.ReactNode; className?: string }) {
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

  return (
    <form
      onSubmit={form.handleSubmit((values) => create.mutate(values))}
      noValidate
      className={cn("grid gap-5", className)}
    >
      <Field label={t("name")} description={t("nameHelp")} error={form.formState.errors.name?.message}>
        <Input autoComplete="organization" autoFocus placeholder={t("namePlaceholder")} {...form.register("name")} />
      </Field>
      <Field label={t("about")} description={t("aboutHelp")} error={form.formState.errors.description?.message}>
        <Textarea rows={2} {...form.register("description")} />
      </Field>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {actions}
        <Button type="submit" disabled={create.isPending || create.isSuccess}>
          {t("submit")}
        </Button>
      </div>
    </form>
  );
}
