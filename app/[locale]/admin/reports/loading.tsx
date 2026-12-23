import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function ReportsLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading reports"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-[176px]" />
        <Skeleton className="h-4 w-[288px]" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="space-y-2 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4"
          >
            <Skeleton className="h-4 w-[96px]" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <Skeleton className="h-5 w-[192px]" />
        <Skeleton className="h-[192px] w-full" />
      </div>
    </div>
  );
}
