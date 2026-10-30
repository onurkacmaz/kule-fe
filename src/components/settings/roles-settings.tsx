"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EllipsisIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field, FormError } from "@/components/form/field";
import { QueryError } from "@/components/query-error";
import { SettingsCard } from "@/components/settings/settings-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useRoleName } from "@/hooks/use-role-name";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, Permission, Role } from "@/lib/api/types";
import { keys, useOrganization, usePermissions, useRoles } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

/** Translation keys of the permissions the product defines, by slug. */
const KNOWN_PERMISSIONS = {
  "monitors.manage": "monitorsManage",
  "incidents.manage": "incidentsManage",
  "status-pages.manage": "statusPagesManage",
  "alerting.manage": "alertingManage",
} as const;
type KnownPermission = keyof typeof KNOWN_PERMISSIONS;
const SYSTEM_ORDER = ["owner", "admin", "member"];

function isKnown(slug: string): slug is KnownPermission {
  return Object.hasOwn(KNOWN_PERMISSIONS, slug);
}

function usePermissionText() {
  const t = useTranslations("roles.permissions");

  return (permission: Pick<Permission, "slug" | "name" | "description">) =>
    isKnown(permission.slug)
      ? {
          name: t(`${KNOWN_PERMISSIONS[permission.slug]}.name`),
          description: t(`${KNOWN_PERMISSIONS[permission.slug]}.description`),
        }
      : { name: permission.name, description: permission.description ?? "" };
}

export function RolesSettings() {
  const t = useTranslations("roles");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization: current } = useSession();
  const roles = useRoles();
  const permissions = usePermissions();
  const organization = useOrganization();
  const roleName = useRoleName();
  const permissionText = usePermissionText();
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);

  const system = (roles.data ?? [])
    .filter((role) => role.organization_id === null)
    .sort((a, b) => SYSTEM_ORDER.indexOf(a.slug) - SYSTEM_ORDER.indexOf(b.slug));
  const custom = (roles.data ?? [])
    .filter((role) => role.organization_id !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
  const memberCount = (role: Role) => organization.data?.users?.filter((user) => user.role_id === role.id).length ?? 0;

  const systemDescription = (role: Role) =>
    role.slug === "owner" || role.slug === "admin" || role.slug === "member"
      ? t(`system.${role.slug}`)
      : (role.description ?? "");

  const error = roles.error ?? permissions.error;

  return (
    <div className="grid gap-6">
      <SettingsCard
        title={t("title")}
        description={t("description")}
        action={
          <Button size="sm" onClick={() => setEditing("new")} disabled={!permissions.data}>
            <PlusIcon />
            {t("create")}
          </Button>
        }
        className="pb-2"
        contentClassName="px-0"
      >
        {error ? (
          <div className="px-6">
            <QueryError
              error={error}
              onRetry={() => {
                roles.refetch();
                permissions.refetch();
              }}
            />
          </div>
        ) : roles.isPending ? (
          <div className="grid gap-3 px-6">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-14" />
            ))}
          </div>
        ) : (
          <ul className="divide-y border-t">
            {[...system, ...custom].map((role) => {
              const builtIn = role.organization_id === null;
              const count = memberCount(role);

              return (
                <li key={role.id} className="flex items-start gap-4 px-6 py-4">
                  <div className="grid min-w-0 flex-1 gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{roleName(role)}</span>
                      {builtIn ? <Badge variant="secondary">{t("builtIn")}</Badge> : null}
                      {organization.data ? (
                        <span className="text-sm text-muted-foreground">{t("memberCount", { count })}</span>
                      ) : null}
                    </div>
                    <p className="text-sm text-pretty text-muted-foreground">
                      {builtIn ? systemDescription(role) : role.description || t("noDescription")}
                    </p>
                    {!builtIn ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(role.permissions ?? []).length === 0 ? (
                          <span className="text-sm text-muted-foreground">{t("noPermissions")}</span>
                        ) : (
                          role.permissions?.map((permission) => (
                            <Badge key={permission.id} variant="outline">
                              {permissionText(permission).name}
                            </Badge>
                          ))
                        )}
                      </div>
                    ) : null}
                  </div>
                  {!builtIn ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={t("actions", { name: role.name })}>
                          <EllipsisIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditing(role)}>{tc("actions.edit")}</DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(role)}>
                          {tc("actions.delete")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </SettingsCard>

      {permissions.data ? (
        <RoleDialog
          key={editing === "new" ? "new" : (editing?.id ?? "closed")}
          role={editing === "new" ? null : editing}
          open={editing !== null}
          onOpenChange={(open) => !open && setEditing(null)}
          permissions={permissions.data}
        />
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("delete.title", { name: deleting?.name ?? "" })}
        description={t("delete.description")}
        confirmLabel={t("delete.confirm")}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await api(`/roles/${deleting.id}`, { method: "DELETE" });
          } catch (error) {
            if (error instanceof ApiError && error.status === 422) {
              toast.error(t("delete.inUse"));
            } else {
              toastError(error, tc);
            }
            throw error;
          }
          toast.success(t("delete.done", { name: deleting.name }));
          await queryClient.invalidateQueries({ queryKey: keys.roles(current.id) });
        }}
      />
    </div>
  );
}

function RoleDialog({
  role,
  open,
  onOpenChange,
  permissions,
}: {
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  permissions: Permission[];
}) {
  const t = useTranslations("roles.form");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const permissionText = usePermissionText();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    name: z.string().trim().min(1, t("nameRequired")).max(255),
    description: z.string().trim().max(1000),
    permission_ids: z.array(z.string()),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: role?.name ?? "",
      description: role?.description ?? "",
      permission_ids: role?.permissions?.map((permission) => permission.id) ?? [],
    },
  });

  const save = useMutation({
    mutationFn: async (values: Values) => {
      const body = { name: values.name, description: values.description === "" ? null : values.description };
      const saved = role
        ? await api<Envelope<Role>>(`/roles/${role.id}`, { method: "PUT", body })
        : await api<Envelope<Role>>("/roles", { method: "POST", body });

      const before = new Set(role?.permissions?.map((permission) => permission.id) ?? []);
      const after = new Set(values.permission_ids);

      for (const id of after) {
        if (!before.has(id)) {
          await api(`/roles/${saved.data.id}/permissions`, { method: "POST", body: { permission_id: id } });
        }
      }
      for (const id of before) {
        if (!after.has(id)) {
          await api(`/roles/${saved.data.id}/permissions/${id}`, { method: "DELETE" });
        }
      }

      return saved.data;
    },
    onSuccess: (saved) => {
      toast.success(role ? t("updated", { name: saved.name }) : t("created", { name: saved.name }));
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422) {
        if (error.fieldErrors.slug || error.fieldErrors.name) {
          return form.setError("name", { message: t("nameTaken") });
        }
        return setFormError(error.message);
      }
      toastError(error, tc);
    },
    // A partly applied save still changed the role, so refresh either way.
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.roles(organization.id) }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc("actions.close")}>
        <form
          onSubmit={form.handleSubmit((values) => {
            setFormError(null);
            save.mutate(values);
          })}
          noValidate
          className="grid gap-5"
        >
          <DialogHeader>
            <DialogTitle>{role ? t("editTitle") : t("createTitle")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>
          <FormError message={formError} />
          <Field label={t("name")} error={form.formState.errors.name?.message}>
            <Input autoComplete="off" placeholder={t("namePlaceholder")} {...form.register("name")} />
          </Field>
          <Field label={t("about")} error={form.formState.errors.description?.message}>
            <Textarea rows={2} {...form.register("description")} />
          </Field>
          <fieldset className="grid gap-3">
            <legend className="mb-3 text-sm font-medium">{t("permissions")}</legend>
            <Controller
              control={form.control}
              name="permission_ids"
              render={({ field }) => (
                <div className="grid gap-2">
                  {permissions.map((permission) => {
                    const text = permissionText(permission);
                    const checked = field.value.includes(permission.id);

                    return (
                      <label
                        key={permission.id}
                        className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[[data-state=checked]]:border-foreground/30 has-[[data-state=checked]]:bg-muted/50"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(next) =>
                            field.onChange(
                              next ? [...field.value, permission.id] : field.value.filter((id) => id !== permission.id),
                            )
                          }
                          className="mt-0.5"
                        />
                        <span className="grid gap-0.5">
                          <span className="text-sm font-medium">{text.name}</span>
                          {text.description ? (
                            <span className="text-sm text-muted-foreground">{text.description}</span>
                          ) : null}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            />
            <p className="text-sm text-muted-foreground">{t("viewNote")}</p>
          </fieldset>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {role ? tc("actions.saveChanges") : t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
