import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function NewCourseLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-doc space-y-6 pb-16"
      aria-busy="true"
      aria-label="Loading new course editor"
    >
      <Skeleton className="h-4 w-[144px]" />
      <div className="space-y-2">
        <Skeleton className="h-8 w-[192px]" />
        <Skeleton className="h-4 w-[320px]" />
      </div>

      <div className="space-y-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-[96px]" />
          <Skeleton className="h-10 w-full rounded-[var(--radius-md)]" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-[112px]" />
          <Skeleton className="h-[96px] w-full rounded-[var(--radius-md)]" />
        </div>
        <div className="flex justify-end">
          <Skeleton className="h-10 w-[144px] rounded-full" />
        </div>
      </div>
    </div>
  );
}
