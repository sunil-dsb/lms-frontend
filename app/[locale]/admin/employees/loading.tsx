import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeesLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading employees"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-[192px]" />
          <Skeleton className="h-4 w-[288px]" />
        </div>
        <Skeleton className="h-10 w-[160px] rounded-full" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 w-[256px] rounded-full" />
        <Skeleton className="h-10 w-[144px] rounded-full" />
        <Skeleton className="h-10 w-[144px] rounded-full" />
      </div>

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)]">
        <div className="grid grid-cols-5 gap-4 border-b border-[var(--color-line)] bg-[var(--color-wash)] px-4 py-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div
            key={row}
            className="grid grid-cols-5 items-center gap-4 border-b border-[var(--color-line)] px-4 py-4 last:border-b-0"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-[112px]" />
            </div>
            <Skeleton className="h-4 w-[96px]" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-20 rounded-md" />
            <Skeleton className="h-4 w-16 justify-self-end" />
          </div>
        ))}
      </div>
    </div>
  );
}
