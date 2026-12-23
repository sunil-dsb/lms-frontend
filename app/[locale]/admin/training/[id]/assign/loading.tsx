import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AssignCourseLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading course assignment"
    >
      <Skeleton className="h-4 w-[128px]" />
      <div className="space-y-2">
        <Skeleton className="h-8 w-[224px]" />
        <Skeleton className="h-4 w-[288px]" />
      </div>

      <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <Skeleton className="h-10 w-full max-w-card rounded-full" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-4 border-b border-[var(--color-line)] py-3 last:border-b-0"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-[144px]" />
                <Skeleton className="h-3 w-[96px]" />
              </div>
            </div>
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
