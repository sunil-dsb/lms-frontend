import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeDetailLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading employee profile"
    >
      <Skeleton className="h-4 w-[128px]" />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-[192px]" />
            <Skeleton className="h-4 w-[144px]" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-[96px] rounded-full" />
          <Skeleton className="h-10 w-[112px] rounded-full" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 lg:col-span-2">
          <Skeleton className="h-5 w-[160px]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-[160px]" />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
          <Skeleton className="h-5 w-[144px]" />
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
