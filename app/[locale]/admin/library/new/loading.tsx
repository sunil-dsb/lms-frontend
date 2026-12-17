"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

/**
 * Skeleton for "New procedure": mirrors the choose screen (page header + the
 * two entry cards in procedure-editor-import-panel.tsx) with the same widths,
 * paddings and grid, so the real cards replace it without a layout jump.
 * Without this file the parent Library skeleton (a list) showed instead.
 * Sizes stick to steps this design system defines (or exact px values).
 */
export default function NewProcedureLoading(): React.ReactElement {
  const t = useTranslations("common");

  return (
    <div role="status" aria-busy="true" aria-label={t("loading")}>
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden="true">
        {/* PageHeader: title (text-xl / sm:text-2xl) + subtitle (mt-3) */}
        <div className="mx-auto max-w-page">
          <div className="pb-2">
            <div className="h-8 w-[60%] max-w-[480px] animate-pulse rounded-[var(--radius-md)] bg-[var(--color-panel-2)] sm:h-10" />
            <div className="mt-3 h-5 w-[85%] max-w-prose animate-pulse rounded bg-[var(--color-panel)]" />
          </div>
        </div>

        {/* Entry cards: same container, spacing and grid as the real panel */}
        <div className="mx-auto mt-4 max-w-page space-y-4 pb-20 sm:pb-16">
          <div className="py-4">
            <div className="grid w-full gap-6 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="flex flex-col items-start rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-6"
                >
                  <div className="mb-5 size-16 shrink-0 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-panel)]" />
                  <div className="h-5 w-[55%] animate-pulse rounded bg-[var(--color-panel-2)]" />
                  <div className="mb-5 mt-2 w-full space-y-2">
                    <div className="h-4 w-full animate-pulse rounded bg-[var(--color-panel)]" />
                    <div className="h-4 w-[80%] animate-pulse rounded bg-[var(--color-panel)]" />
                  </div>
                  <div className="mt-auto flex w-full items-center justify-between gap-3 border-t border-[var(--color-line)] pt-3">
                    <div className="h-4 w-[96px] animate-pulse rounded bg-[var(--color-panel)]" />
                    <div className="h-4 w-[72px] animate-pulse rounded bg-[var(--color-brand-tint)]" />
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
