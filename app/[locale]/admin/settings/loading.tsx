import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-[160px]" />
        <Skeleton className="h-4 w-[288px]" />
      </div>

      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 w-[112px] rounded-full" />
        ))}
      </div>

      <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <Skeleton className="h-5 w-[176px]" />
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-4 border-b border-[var(--color-line)] pb-4 last:border-b-0 last:pb-0"
          >
            <div className="space-y-2">
              <Skeleton className="h-4 w-[192px]" />
              <Skeleton className="h-3 w-[256px]" />
            </div>
            <Skeleton className="h-6 w-12 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
