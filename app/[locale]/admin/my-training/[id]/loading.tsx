import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminMyTrainingDetailLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-doc space-y-6 px-4 pt-6 pb-16"
      aria-busy="true"
      aria-label="Loading training course"
    >
      <Skeleton className="h-4 w-[96px]" />
      <div className="space-y-2">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-5"
          >
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-[192px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
