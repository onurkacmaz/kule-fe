"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

export function ResendVerificationButton({
  variant = "default",
  className = "w-full",
}: {
  variant?: "default" | "outline";
  className?: string;
}) {
  const t = useTranslations("auth.verifyEmail");
  const tc = useTranslations("common");

  const resend = useMutation({
    mutationFn: () => api("/auth/email/verification-notification", { method: "POST", organizationId: null }),
    onSuccess: () => toast.success(t("resent")),
    onError: (error) =>
      toast.error(error instanceof ApiError && error.status === 429 ? tc("errors.rateLimited") : tc("errors.generic")),
  });

  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      disabled={resend.isPending}
      onClick={() => resend.mutate()}
    >
      {t("resend")}
    </Button>
  );
}
