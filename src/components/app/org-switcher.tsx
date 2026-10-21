"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CheckIcon, ChevronsUpDownIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRoleName } from "@/hooks/use-role-name";
import { initials } from "@/lib/format";
import { switchOrganization } from "@/lib/session-client";
import { cn } from "@/lib/utils";

function OrganizationAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-[11px] font-semibold text-primary-foreground",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function OrgSwitcher() {
  const t = useTranslations("shell.organization");
  const { organization, organizations, role } = useSession();
  const roleName = useRoleName();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();

  function select(organizationId: string) {
    if (organizationId === organization.id) {
      return;
    }

    startTransition(async () => {
      try {
        await switchOrganization(organizationId);
        queryClient.clear();
        router.push("/dashboard");
        router.refresh();
      } catch {
        toast.error(t("switchFailed"));
      }
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={pending}
        className="flex w-full items-center gap-2.5 rounded-md p-2 text-left outline-none hover:bg-sidebar-accent focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50 disabled:opacity-60 data-[state=open]:bg-sidebar-accent"
        aria-label={t("switcher")}
      >
        <OrganizationAvatar name={organization.name} />
        <span className="grid min-w-0 flex-1 leading-tight">
          <span className="truncate text-sm font-medium">{organization.name}</span>
          {role ? <span className="truncate text-xs text-muted-foreground">{roleName(role)}</span> : null}
        </span>
        <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-60">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t("list")}</DropdownMenuLabel>
        {organizations.map((candidate) => (
          <DropdownMenuItem key={candidate.id} onSelect={() => select(candidate.id)} className="gap-2.5">
            <OrganizationAvatar name={candidate.name} className="size-6 text-[10px]" />
            <span className="flex-1 truncate">{candidate.name}</span>
            {candidate.id === organization.id ? <CheckIcon className="text-foreground" /> : null}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/organizations/new">
            <PlusIcon />
            {t("create")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
