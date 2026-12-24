import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Matches the redesigned Settings page:
 * - PageHeader (Settings + subtitle)
 * - Two underline tabs with count pills
 * - Single-column stack of 3 job role cards with 3 station rows each
 */
export default function SettingsLoading(): React.ReactElement {
  return (
    <div className="mx-auto w-full max-w-page space-y-5 pb-12" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-8 w-[144px]" />
        <Skeleton className="h-4 w-[360px] max-w-full" />
      </div>

      <div className="flex items-center gap-6 border-b border-[var(--color-line-2)] pb-3">
        <Skeleton className="h-5 w-[180px]" />
        <Skeleton className="h-5 w-[104px]" />
      </div>

      <Skeleton className="h-4 w-[480px] max-w-full" />

      <div className="space-y-4">
        {Array.from({ length: 3 }, (_, cardIdx) => (
          <div
            key={cardIdx}
            className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)]"
          >
            <div className="flex items-center gap-3 px-4 py-4 sm:px-6">
              <Skeleton className="size-10 rounded-[var(--radius-md)]" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-5 w-[160px]" />
                <Skeleton className="h-3 w-[96px]" />
              </div>
              <Skeleton className="size-8 rounded-[var(--radius-md)]" />
              <Skeleton className="size-8 rounded-[var(--radius-md)]" />
            </div>

            {Array.from({ length: 3 }, (_, rowIdx) => (
              <div
                key={rowIdx}
                className="flex items-center justify-between gap-3 border-t border-[var(--color-line)] px-4 py-3 sm:pl-9 sm:pr-6"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="size-2 rounded-full" />
                  <Skeleton className="h-4 w-[180px]" />
                </div>
                <div className="flex items-center gap-1">
                  <Skeleton className="size-8 rounded-[var(--radius-md)]" />
                  <Skeleton className="size-8 rounded-[var(--radius-md)]" />
                </div>
              </div>
            ))}

            <div className="border-t border-dashed border-[var(--color-line-2)] px-4 py-3 sm:px-6">
              <Skeleton className="h-8 w-[200px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
