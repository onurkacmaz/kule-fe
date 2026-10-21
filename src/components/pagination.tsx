"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/lib/api/types";

export function Pagination({ meta, onPageChange }: { meta: PaginationMeta; onPageChange: (page: number) => void }) {
  const t = useTranslations("common.pagination");

  if (meta.total === 0) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-4 pt-4 text-sm text-muted-foreground">
      <span className="tabular-nums">
        {t("summary", { from: meta.from ?? 0, to: meta.to ?? 0, total: meta.total })}
      </span>
      {meta.last_page > 1 ? (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={meta.current_page <= 1}
            onClick={() => onPageChange(meta.current_page - 1)}
          >
            <ChevronLeftIcon />
            {t("previous")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => onPageChange(meta.current_page + 1)}
          >
            {t("next")}
            <ChevronRightIcon />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
