"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Field, FormError } from "@/components/form/field";
import { PasswordInput } from "@/components/form/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/errors";
import { authRequest } from "@/lib/auth-client";
import { safeNext } from "@/lib/navigation";

export function LoginForm({ next, expired }: { next?: string; expired?: boolean }) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(expired ? t("login.sessionExpired") : null);

  const schema = z.object({
    email: z.email(t("validation.emailInvalid")),
    password: z.string().min(1, t("validation.passwordRequired")),
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);

    try {
      const result = await authRequest("login", values);
      const destination = safeNext(next);

      if (result.status === "two_factor_required") {
        router.push(`/two-factor?next=${encodeURIComponent(destination)}`);
        return;
      }

      router.replace(destination);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 422)) {
        setFormError(t("login.invalidCredentials"));
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(t("login.throttled"));
      } else {
        setFormError(error instanceof ApiError && error.status >= 500 ? tc("errors.network") : tc("errors.generic"));
      }
    }
  });

  const { errors, isSubmitting } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <FormError message={formError} />
      <Field label={t("fields.email")} error={errors.email?.message}>
        <Input type="email" autoComplete="email" autoFocus {...form.register("email")} />
      </Field>
      <Field
        label={t("fields.password")}
        error={errors.password?.message}
        labelAction={
          <Link
            href="/forgot-password"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {t("login.forgotPassword")}
          </Link>
        }
      >
        <PasswordInput autoComplete="current-password" {...form.register("password")} />
      </Field>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? t("login.submitting") : t("login.submit")}
      </Button>
    </form>
  );
}
