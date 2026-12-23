import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function EditEmployeeLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading edit employee form"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-[128px]" />
        <Skeleton className="h-8 w-[208px]" />
      </div>

      <div className="space-y-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-[96px]" />
              <Skeleton className="h-10 w-full rounded-[var(--radius-md)]" />
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Skeleton className="h-10 w-[96px] rounded-full" />
          <Skeleton className="h-10 w-[128px] rounded-full" />
        </div>
      </div>
    </div>
  );
}
