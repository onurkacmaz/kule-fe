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

/** `agreement`: ask to accept Kule's terms (the hosted service); off on a self-hosted instance. */
export function RegisterForm({ next, agreement = true }: { next?: string; agreement?: boolean }) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z
    .object({
      name: z.string().trim().min(1, t("validation.nameRequired")).max(255),
      email: z.email(t("validation.emailInvalid")).max(255),
      password: z.string().min(8, t("validation.passwordMin")).max(255),
      password_confirmation: z.string(),
    })
    .refine((values) => values.password === values.password_confirmation, {
      path: ["password_confirmation"],
      message: t("validation.passwordMismatch"),
    });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", password_confirmation: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);

    try {
      await authRequest("register", values);
      router.replace(safeNext(next));
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        const fieldErrors = error.fieldErrors;

        // Client-side validation already checked the format: what is left is a taken address.
        if (fieldErrors.email) {
          form.setError("email", { type: "server", message: t("register.emailTaken") }, { shouldFocus: true });
        }
        if (fieldErrors.password) {
          form.setError("password", { type: "server", message: fieldErrors.password[0] });
        }
        if (!fieldErrors.email && !fieldErrors.password) {
          setFormError(error.message);
        }
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(t("login.throttled"));
      } else {
        setFormError(tc("errors.generic"));
      }
    }
  });

  const { errors, isSubmitting } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <FormError message={formError} />
      <Field label={t("fields.name")} error={errors.name?.message}>
        <Input autoComplete="name" autoFocus {...form.register("name")} />
      </Field>
      <Field label={t("fields.email")} error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...form.register("email")} />
      </Field>
      <Field label={t("fields.password")} error={errors.password?.message} description={t("register.passwordHint")}>
        <PasswordInput autoComplete="new-password" {...form.register("password")} />
      </Field>
      <Field label={t("fields.passwordConfirmation")} error={errors.password_confirmation?.message}>
        <PasswordInput autoComplete="new-password" {...form.register("password_confirmation")} />
      </Field>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? t("register.submitting") : t("register.submit")}
      </Button>
      {agreement ? (
        <p className="text-xs text-pretty text-muted-foreground">
          {t.rich("register.agreement", {
            terms: (chunks) => (
              <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
                {chunks}
              </Link>
            ),
            privacy: (chunks) => (
              <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
                {chunks}
              </Link>
            ),
            kvkk: (chunks) => (
              <Link href="/kvkk" className="underline underline-offset-4 hover:text-foreground">
                {chunks}
              </Link>
            ),
          })}
        </p>
      ) : null}
    </form>
  );
}
