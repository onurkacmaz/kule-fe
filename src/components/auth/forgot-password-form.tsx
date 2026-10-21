"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheckIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthCard } from "@/components/auth/auth-card";
import { Field, FormError } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({ email: z.email(t("validation.emailInvalid")) });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setFormError(null);

    try {
      await api("/auth/forgot-password", { method: "POST", body: { email }, organizationId: null });
      setSentTo(email);
    } catch (error) {
      setFormError(error instanceof ApiError && error.status === 429 ? t("login.throttled") : tc("errors.generic"));
    }
  });

  const backToLogin = (
    <Link href="/login" className="underline-offset-4 hover:text-foreground hover:underline">
      {t("forgotPassword.backToLogin")}
    </Link>
  );

  if (sentTo) {
    return (
      <AuthCard title={t("forgotPassword.sentTitle")} footer={backToLogin}>
        <div className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
          <MailCheckIcon className="mt-0.5 size-5 shrink-0 text-foreground" aria-hidden="true" />
          <p>{t("forgotPassword.sent", { email: sentTo })}</p>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t("forgotPassword.title")} description={t("forgotPassword.description")} footer={backToLogin}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <FormError message={formError} />
        <Field label={t("fields.email")} error={form.formState.errors.email?.message}>
          <Input type="email" autoComplete="email" autoFocus {...form.register("email")} />
        </Field>
        <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
          {form.formState.isSubmitting ? t("forgotPassword.submitting") : t("forgotPassword.submit")}
        </Button>
      </form>
    </AuthCard>
  );
}
