import { LEGAL } from "@/lib/config";

/**
 * A mailto link asking for a paid plan by e-mail, while paid plans cannot be
 * bought yet and are granted by hand (`php artisan subscriptions:grant-plan`).
 * Null without a contact address (NEXT_PUBLIC_CONTACT_EMAIL): the plan then
 * stays "coming soon".
 */
export function planRequestHref(
  { subject, body }: { subject: string; body: string },
  email: string = LEGAL.email,
): string | null {
  if (!email) {
    return null;
  }

  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
