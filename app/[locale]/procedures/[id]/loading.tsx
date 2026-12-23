import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProcedureReaderLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-doc space-y-6 px-4 pt-6 pb-16"
      aria-busy="true"
      aria-label="Loading procedure"
    >
      <Skeleton className="h-4 w-[112px]" />
      <div className="space-y-3">
        <Skeleton className="h-10 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <Skeleton className="h-[224px] w-full rounded-[var(--radius-lg)]" />
      <div className="space-y-3">
        <Skeleton className="h-6 w-[160px]" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </div>
    </div>
  );
}
