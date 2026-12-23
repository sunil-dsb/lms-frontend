import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function NotificationsLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-doc space-y-5 px-4 pt-6 pb-12"
      aria-busy="true"
      aria-label="Loading notifications"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-[176px]" />
          <Skeleton className="h-4 w-[256px]" />
        </div>
        <Skeleton className="h-8 w-[112px] rounded-full" />
      </div>

      <div className="space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4"
          >
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-[96px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
