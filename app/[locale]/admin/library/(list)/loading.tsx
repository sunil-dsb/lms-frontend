import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LibraryExplorerSkeleton } from "@/components/admin/library-explorer-skeleton";

export default function AdminLibraryLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading procedures"
    >
      {/* Header skeleton */}
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-10 w-[192px] rounded-[var(--radius-md)]" />
        <Skeleton className="h-tap-admin w-[144px] rounded-full bg-[var(--color-brand-tint)]" />
      </div>

      <LibraryExplorerSkeleton />
    </div>
  );
}
