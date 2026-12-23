"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton for "New procedure": mirrors the choose screen (page header + the
 * two entry cards in procedure-editor-import-panel.tsx) using the shared
 * Skeleton component so pulse, radius, and reduced-motion stay consistent.
 */
export default function NewProcedureLoading(): React.ReactElement {
  const t = useTranslations("common");

  return (
    <div role="status" aria-busy="true" aria-label={t("loading")}>
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden="true">
        <div className="mx-auto max-w-page">
          <div className="pb-2">
            <Skeleton className="h-8 w-[60%] max-w-note rounded-[var(--radius-md)] sm:h-10" />
            <Skeleton className="mt-3 h-5 w-[85%] max-w-prose" />
          </div>
        </div>

        <div className="mx-auto mt-4 max-w-page space-y-4 pb-20 sm:pb-16">
          <div className="py-4">
            <div className="grid w-full gap-6 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="flex flex-col items-start rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-6"
                >
                  <Skeleton className="mb-5 size-16 shrink-0 rounded-[var(--radius-xl)]" />
                  <Skeleton className="h-5 w-[55%]" />
                  <div className="mb-5 mt-2 w-full space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-[80%]" />
                  </div>
                  <div className="mt-auto flex w-full items-center justify-between gap-3 border-t border-[var(--color-line)] pt-3">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-[72px] bg-[var(--color-brand-tint)]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
