"use client";

import { type Messages, useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState } from "react";

import { FormError } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_MCP_READ_PERMISSIONS,
  mcpConsentPath,
  type McpConsentOrganization,
  type McpConsentState,
  type McpConsentTransaction,
} from "@/lib/mcp-consent";

import { submitMcpConsent } from "./actions";

type Module = keyof Messages["mcp"]["modules"];

export function ConsentForm({ transaction, details }: { transaction: string; details: McpConsentTransaction }) {
  const t = useTranslations("mcp");
  const consent = useTranslations("mcp.consent");
  const [result, submit, pending] = useActionState<McpConsentState, FormData>(
    submitMcpConsent.bind(null, transaction),
    { status: "idle" },
    mcpConsentPath(transaction),
  );
  const [organizationId, setOrganizationId] = useState(() =>
    details.organizations.length === 1 ? details.organizations[0].id : "",
  );
  const organization = details.organizations.find((candidate) => candidate.id === organizationId);
  const [grants, setGrants] = useState<Record<string, string[]>>({});

  const selected = organization ? (grants[organization.id] ?? defaultGrants(organization)) : [];
  const availablePermissions = organization?.permissions ?? [];
  const selectedPermissionCount = availablePermissions.filter((permission) => selected.includes(permission)).length;
  const allPermissionsState =
    availablePermissions.length > 0 && selectedPermissionCount === availablePermissions.length
      ? true
      : selectedPermissionCount > 0
        ? "indeterminate"
        : false;
  const selectAllRef = useRef<HTMLInputElement>(null);
  const modules = organization
    ? Array.from(new Set(organization.permissions.map((grant) => grant.split(".")[0] as Module)))
    : [];

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = allPermissionsState === "indeterminate";
  }, [allPermissionsState]);

  if (result.status === "ready") {
    return (
      <form action={result.completeUrl} method="post" className="grid gap-3" aria-describedby="mcp-handoff">
        <input type="hidden" name="transaction" value={transaction} />
        <input type="hidden" name="ticket" value={result.ticket} />
        <p id="mcp-handoff" aria-live="polite" className="text-sm text-muted-foreground">
          {consent(result.decision === "approve" ? "approved" : "denied")}
        </p>
        <Button type="submit">{consent("continue")}</Button>
      </form>
    );
  }

  function toggle(permission: string, checked: boolean) {
    if (!organization) return;
    setGrants((current) => ({
      ...current,
      [organization.id]: checked ? [...selected, permission] : selected.filter((grant) => grant !== permission),
    }));
  }

  return (
    <form action={submit} className="grid gap-5">
      <FormError message={result.status === "error" ? consent(`errors.${result.error}`) : null} />

      {details.organizations.length > 0 ? (
        <div className="grid gap-2">
          <label htmlFor="mcp-organization" className="text-sm font-medium">
            {consent("organization")}
          </label>
          <select
            id="mcp-organization"
            name="organization_id"
            className="h-9 w-full rounded-md border bg-background px-2.5 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            value={organizationId}
            onChange={(event) => setOrganizationId(event.target.value)}
            disabled={pending}
          >
            <option value="" disabled>
              {consent("chooseOrganization")}
            </option>
            {details.organizations.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p role="status" className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
          {consent("noEligibleOrganizations")}
        </p>
      )}

      {organization ? (
        <fieldset className="grid gap-2" disabled={pending}>
          <legend className="mb-2 text-sm font-medium">{consent("permissions")}</legend>
          <p className="text-sm text-muted-foreground">{consent("permissionsDescription")}</p>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              ref={selectAllRef}
              type="checkbox"
              checked={allPermissionsState === true}
              aria-checked={allPermissionsState === "indeterminate" ? "mixed" : allPermissionsState}
              onChange={() => {
                setGrants((current) => ({
                  ...current,
                  [organization.id]: allPermissionsState === true ? [] : availablePermissions,
                }));
              }}
              className="size-4 accent-primary"
            />
            <span>{consent("selectAllPermissions")}</span>
          </label>
          <table className="w-full border-collapse text-sm">
            <thead className="border-b text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="py-2 text-left font-medium">
                  {consent("module")}
                </th>
                <th scope="col" className="w-14 py-2 text-center font-medium">
                  {t("read")}
                </th>
                <th scope="col" className="w-14 py-2 text-center font-medium">
                  {t("write")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {modules.map((module) => {
                const label = t.has(`modules.${module}`) ? t(`modules.${module}`) : module;

                return (
                  <tr key={module}>
                    <th scope="row" className="py-2 pr-1 text-left font-medium">
                      {label}
                    </th>
                    {(["read", "write"] as const).map((access) => {
                      const permission = `${module}.${access}`;

                      return (
                        <td key={access} className="text-center">
                          {organization.permissions.includes(permission) ? (
                            <label className="inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center">
                              <input
                                type="checkbox"
                                name="permissions"
                                value={permission}
                                checked={selected.includes(permission)}
                                onChange={(event) => toggle(permission, event.target.checked)}
                                className="size-4 accent-primary"
                              />
                              <span className="sr-only">
                                {t("modulePermission", { module: label, access: t(access) })}
                              </span>
                            </label>
                          ) : (
                            <span aria-label={consent("permissionUnavailable")} className="text-muted-foreground">
                              —
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </fieldset>
      ) : null}

      <div className="grid grid-cols-2 gap-3 border-t pt-4">
        <Button type="submit" name="decision" value="deny" variant="outline" disabled={pending}>
          {consent("deny")}
        </Button>
        <Button
          type="submit"
          name="decision"
          value="approve"
          disabled={pending || !organization || selected.length === 0}
        >
          {consent("approve")}
        </Button>
      </div>
    </form>
  );
}

function defaultGrants(organization: McpConsentOrganization): string[] {
  return organization.permissions.filter((permission) => DEFAULT_MCP_READ_PERMISSIONS.includes(permission));
}
