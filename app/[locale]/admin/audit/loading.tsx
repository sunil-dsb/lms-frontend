import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AuditLogLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading audit log"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-[176px]" />
        <Skeleton className="h-4 w-[320px]" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 w-[256px] rounded-full" />
        <Skeleton className="h-10 w-[144px] rounded-full" />
        <Skeleton className="h-10 w-[144px] rounded-full" />
      </div>

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)]">
        <div className="grid grid-cols-4 gap-4 border-b border-[var(--color-line)] bg-[var(--color-wash)] px-4 py-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-4 w-[96px]" />
          ))}
        </div>
        {[0, 1, 2, 3, 4, 5, 6].map((row) => (
          <div
            key={row}
            className="grid grid-cols-4 items-center gap-4 border-b border-[var(--color-line)] px-4 py-4 last:border-b-0"
          >
            <Skeleton className="h-4 w-[128px]" />
            <Skeleton className="h-4 w-[112px]" />
            <Skeleton className="h-6 w-20 rounded-md" />
            <Skeleton className="h-4 w-[160px]" />
          </div>
        ))}
      </div>
    </div>
  );
}
