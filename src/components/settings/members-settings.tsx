"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MailIcon, UserPlusIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field, FormError } from "@/components/form/field";
import { QueryError } from "@/components/query-error";
import { SettingsCard } from "@/components/settings/settings-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Invitation, OrganizationMember, Role } from "@/lib/api/types";
import { useRoleName } from "@/hooks/use-role-name";
import { initials } from "@/lib/format";
import { keys, useInvitations, useOrganization, useRoles } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

const ADMIN_ROLES = ["owner", "admin"];

/** Roles a member can be given: every role but owner, which only moves with ownership. */
function assignable(roles: Role[]) {
  return roles.filter((role) => role.slug !== "owner");
}

export function MembersSettings() {
  const { isAdmin } = useSession();

  return (
    <div className="grid gap-6">
      <MembersCard />
      {isAdmin ? <InvitationsCard /> : null}
    </div>
  );
}

function MembersCard() {
  const t = useTranslations("members");
  const tc = useTranslations("common");
  const format = useFormatter();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();
  const organization = useOrganization();
  const roles = useRoles();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving] = useState<OrganizationMember | null>(null);
  const roleName = useRoleName();

  const roleOf = (member: OrganizationMember) => roles.data?.find((role) => role.id === member.role_id);
  const isOwnerRow = (member: OrganizationMember) => member.id === organization.data?.owner_id;

  /** Owners manage everyone but themselves; admins manage members who are not admins. */
  const canManage = (member: OrganizationMember) => {
    if (!session.isAdmin || member.id === session.user.id || isOwnerRow(member)) return false;
    if (session.isOwner) return true;
    return !ADMIN_ROLES.includes(roleOf(member)?.slug ?? "");
  };

  const changeRole = useMutation({
    mutationFn: ({ member, roleId }: { member: OrganizationMember; roleId: string }) =>
      api(`/organizations/${session.organization.id}/users/${member.id}/role`, {
        method: "PUT",
        body: { role_id: roleId },
      }),
    onSuccess: (_, { member, roleId }) => {
      queryClient.invalidateQueries({ queryKey: keys.organization(session.organization.id) });
      toast.success(
        t("roleChanged", { name: member.name, role: roles.data?.find((role) => role.id === roleId)?.name ?? "" }),
      );
    },
    onError: (error) => toastError(error, tc),
  });

  const members = [...(organization.data?.users ?? [])].sort((a, b) => {
    if (isOwnerRow(a) !== isOwnerRow(b)) return isOwnerRow(a) ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <SettingsCard
      title={t("title")}
      description={t("description")}
      action={
        session.isAdmin ? (
          <Button size="sm" onClick={() => setInviteOpen(true)}>
            <UserPlusIcon />
            {t("invite.action")}
          </Button>
        ) : undefined
      }
      className="pb-2"
      contentClassName="px-0"
    >
      {organization.isError || roles.isError ? (
        <div className="px-6">
          <QueryError
            error={organization.error ?? roles.error}
            onRetry={() => {
              organization.refetch();
              roles.refetch();
            }}
          />
        </div>
      ) : organization.isPending || roles.isPending ? (
        <div className="grid gap-3 px-6">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-12" />
          ))}
        </div>
      ) : (
        <ul className="divide-y border-t">
          {members.map((member) => {
            const role = roleOf(member);
            const manageable = canManage(member);

            return (
              <li key={member.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-6 py-3">
                <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                  <Avatar className="size-8">
                    <AvatarFallback className="text-xs">{initials(member.name)}</AvatarFallback>
                  </Avatar>
                  <div className="grid min-w-0">
                    <span className="flex items-center gap-2 truncate text-sm font-medium">
                      <span className="truncate">{member.name}</span>
                      {member.id === session.user.id ? <Badge variant="secondary">{t("you")}</Badge> : null}
                    </span>
                    <span className="truncate text-sm text-muted-foreground">{member.email}</span>
                  </div>
                </div>
                <span className="hidden w-40 text-sm whitespace-nowrap text-muted-foreground md:block">
                  {member.joined_at
                    ? t("joined", { date: format.dateTime(new Date(member.joined_at), { dateStyle: "medium" }) })
                    : null}
                </span>
                <div className="flex items-center gap-2">
                  {manageable ? (
                    <Select
                      value={member.role_id ?? undefined}
                      onValueChange={(roleId) => changeRole.mutate({ member, roleId })}
                      disabled={changeRole.isPending}
                    >
                      <SelectTrigger size="sm" className="w-36" aria-label={t("roleOf", { name: member.name })}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end">
                        {assignable(roles.data)
                          .filter((candidate) => session.isOwner || candidate.slug !== "admin")
                          .map((candidate) => (
                            <SelectItem key={candidate.id} value={candidate.id}>
                              {roleName(candidate)}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="flex h-8 w-36 items-center px-3 text-sm text-muted-foreground">
                      {role ? roleName(role) : "—"}
                    </span>
                  )}
                  {session.isAdmin ? (
                    manageable ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setRemoving(member)}
                            aria-label={t("remove.action", { name: member.name })}
                          >
                            <XIcon />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("remove.tooltip")}</TooltipContent>
                      </Tooltip>
                    ) : (
                      <span className="size-8" aria-hidden="true" />
                    )
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {roles.data ? <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} roles={roles.data} /> : null}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={t("remove.title", { name: removing?.name ?? "" })}
        description={t("remove.description")}
        confirmLabel={t("remove.confirm")}
        onConfirm={async () => {
          if (!removing) return;
          try {
            await api(`/organizations/${session.organization.id}/users/${removing.id}`, { method: "DELETE" });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          toast.success(t("remove.done", { name: removing.name }));
          await queryClient.invalidateQueries({ queryKey: keys.organization(session.organization.id) });
          router.refresh();
        }}
      />
    </SettingsCard>
  );
}

function InviteDialog({
  open,
  onOpenChange,
  roles,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: Role[];
}) {
  const t = useTranslations("members.invite");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const session = useSession();
  const [formError, setFormError] = useState<string | null>(null);
  const roleName = useRoleName();
  const options = assignable(roles).filter((role) => session.isOwner || role.slug !== "admin");
  const defaultRole = options.find((role) => role.is_default) ?? options.find((role) => role.slug === "member");

  const schema = z.object({
    email: z.email(t("emailInvalid")),
    role_id: z.string().min(1, t("roleRequired")),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", role_id: defaultRole?.id ?? "" },
  });

  const invite = useMutation({
    mutationFn: (values: Values) => api("/invitations", { method: "POST", body: values }),
    onSuccess: (_, values) => {
      queryClient.invalidateQueries({ queryKey: keys.invitations(session.organization.id) });
      toast.success(t("sent", { email: values.email }));
      onOpenChange(false);
      form.reset({ email: "", role_id: values.role_id });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422) {
        const message = error.message.toLowerCase();
        if (message.includes("already a member")) return form.setError("email", { message: t("alreadyMember") });
        if (message.includes("already pending")) return form.setError("email", { message: t("alreadyInvited") });
        if (message.includes("yourself")) return form.setError("email", { message: t("yourself") });
        return setFormError(error.message);
      }
      toastError(error, tc);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setFormError(null);
      }}
    >
      <DialogContent closeLabel={tc("actions.close")}>
        <form
          onSubmit={form.handleSubmit((values) => {
            setFormError(null);
            invite.mutate(values);
          })}
          noValidate
          className="grid gap-5"
        >
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>
          <FormError message={formError} />
          <Field label={t("email")} error={form.formState.errors.email?.message}>
            <Input type="email" autoComplete="off" placeholder="name@company.com" {...form.register("email")} />
          </Field>
          <Controller
            control={form.control}
            name="role_id"
            render={({ field }) => (
              <Field label={t("role")} error={form.formState.errors.role_id?.message}>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {options.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {roleName(role)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={invite.isPending}>
              {t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function InvitationsCard() {
  const t = useTranslations("members.invitations");
  const tc = useTranslations("common");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const queryClient = useQueryClient();
  const session = useSession();
  const invitations = useInvitations();
  const roles = useRoles();
  const organization = useOrganization();
  const [canceling, setCanceling] = useState<Invitation | null>(null);
  const roleName = useRoleName();

  const pending = (invitations.data?.data ?? []).filter(
    (invitation) => invitation.is_pending && !invitation.is_expired,
  );
  const nameOf = (id: string | null) => organization.data?.users?.find((member) => member.id === id)?.name;

  return (
    <SettingsCard title={t("title")} description={t("description")} contentClassName="px-0">
      {invitations.isError ? (
        <div className="px-6">
          <QueryError error={invitations.error} onRetry={() => invitations.refetch()} />
        </div>
      ) : invitations.isPending ? (
        <div className="px-6">
          <Skeleton className="h-12" />
        </div>
      ) : pending.length === 0 ? (
        <p className="border-t px-6 pt-5 text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y border-t">
          {pending.map((invitation) => {
            const inviter = nameOf(invitation.invited_by);

            return (
              <li key={invitation.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
                <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed">
                    <MailIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                  </span>
                  <div className="grid min-w-0">
                    <span className="truncate text-sm font-medium">{invitation.email}</span>
                    <span className="text-sm text-pretty text-muted-foreground">
                      {[
                        (() => {
                          const role = roles.data?.find((candidate) => candidate.id === invitation.role_id);
                          return role ? roleName(role) : null;
                        })(),
                        inviter ? t("invitedBy", { name: inviter }) : null,
                        invitation.expires_at
                          ? t("expires", { time: format.relativeTime(new Date(invitation.expires_at), now) })
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => setCanceling(invitation)}>
                  {t("cancel")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={canceling !== null}
        onOpenChange={(open) => !open && setCanceling(null)}
        title={t("cancelTitle", { email: canceling?.email ?? "" })}
        description={t("cancelDescription")}
        confirmLabel={t("cancel")}
        onConfirm={async () => {
          if (!canceling) return;
          try {
            await api(`/invitations/${canceling.id}`, { method: "DELETE" });
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
          toast.success(t("canceled", { email: canceling.email }));
          await queryClient.invalidateQueries({ queryKey: keys.invitations(session.organization.id) });
        }}
      />
    </SettingsCard>
  );
}
