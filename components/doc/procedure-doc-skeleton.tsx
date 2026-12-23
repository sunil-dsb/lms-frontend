import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Single shared skeleton for the procedure reader route and client loader,
 * mirroring the real page frame (back bar, title + meta + purpose, cover,
 * body copy, and numbered steps) so there is never a double-skeleton jump.
 */
export function ProcedureDocSkeleton(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-doc px-4 pt-4 pb-16 sm:px-6"
      aria-busy="true"
      aria-label="Loading procedure"
    >
      {/* Back bar */}
      <div className="flex items-center justify-between pb-4">
        <Skeleton className="h-5 w-[96px] rounded-[var(--radius-md)]" />
        <Skeleton className="size-8 rounded-full" />
      </div>

      <article className="space-y-6">
        {/* Head: title + meta + purpose */}
        <div className="space-y-3 pt-2">
          <Skeleton className="h-10 w-3/5 rounded-[var(--radius-md)]" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-[112px]" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-[144px]" />
          </div>
          <Skeleton className="h-4 w-4/5 bg-[var(--color-panel)]" />
          <Skeleton className="h-4 w-2/3 bg-[var(--color-panel)]" />
        </div>

        {/* Cover */}
        <Skeleton className="aspect-[16/9] w-full rounded-[var(--radius-lg)]" />

        {/* Body blocks */}
        <div className="space-y-4">
          <Skeleton className="h-6 w-[160px] rounded-[var(--radius-md)]" />
          <Skeleton className="h-4 w-full bg-[var(--color-panel)]" />
          <Skeleton className="h-4 w-11/12 bg-[var(--color-panel)]" />
          <Skeleton className="h-4 w-4/5 bg-[var(--color-panel)]" />
        </div>

        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="size-6 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2 pt-1">
                <Skeleton className="h-4 w-full bg-[var(--color-panel)]" />
                <Skeleton className="h-4 w-2/3 bg-[var(--color-panel)]" />
              </div>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}
