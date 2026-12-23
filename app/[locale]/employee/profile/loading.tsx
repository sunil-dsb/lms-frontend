import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeProfileLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-doc space-y-5 px-3 pt-4 sm:px-6 sm:pt-8"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-[112px]" />
        <Skeleton className="h-8 w-[160px]" />
        <Skeleton className="h-4 w-[256px]" />
      </div>

      <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-[160px]" />
            <Skeleton className="h-4 w-[224px]" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-[144px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
