"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheckIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthCard } from "@/components/auth/auth-card";
import { Field, FormError } from "@/components/form/field";
import { PasswordInput } from "@/components/form/password-input";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const [done, setDone] = useState(false);
  const [invalidLink, setInvalidLink] = useState(token === "" || email === "");
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z
    .object({
      password: z.string().min(8, t("validation.passwordMin")).max(255),
      password_confirmation: z.string(),
    })
    .refine((values) => values.password === values.password_confirmation, {
      path: ["password_confirmation"],
      message: t("validation.passwordMismatch"),
    });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", password_confirmation: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);

    try {
      await api("/auth/reset-password", { method: "POST", body: { token, email, ...values }, organizationId: null });
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.fieldErrors.password) {
        form.setError("password", { type: "server", message: error.fieldErrors.password[0] });
      } else if (error instanceof ApiError && error.status === 422) {
        setInvalidLink(true);
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(t("login.throttled"));
      } else {
        setFormError(tc("errors.generic"));
      }
    }
  });

  if (invalidLink) {
    return (
      <AuthCard title={t("resetPassword.title")} description={t("resetPassword.invalidLink")}>
        <Button asChild className="w-full">
          <Link href="/forgot-password">{t("resetPassword.requestNew")}</Link>
        </Button>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title={t("resetPassword.title")}>
        <div className="grid gap-5">
          <div className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
            <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-up" aria-hidden="true" />
            <p>{t("resetPassword.success")}</p>
          </div>
          <Button asChild className="w-full">
            <Link href="/login">{t("login.submit")}</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t("resetPassword.title")}
      description={email ? t("resetPassword.description", { email }) : t("resetPassword.descriptionNoEmail")}
    >
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <FormError message={formError} />
        <Field label={t("fields.newPassword")} error={form.formState.errors.password?.message}>
          <PasswordInput autoComplete="new-password" autoFocus {...form.register("password")} />
        </Field>
        <Field label={t("fields.passwordConfirmation")} error={form.formState.errors.password_confirmation?.message}>
          <PasswordInput autoComplete="new-password" {...form.register("password_confirmation")} />
        </Field>
        <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
          {form.formState.isSubmitting ? t("resetPassword.submitting") : t("resetPassword.submit")}
        </Button>
      </form>
    </AuthCard>
  );
}
