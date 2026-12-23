import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Matches the real Invite Employee form:
 * - PageHeader (back link, title, subtitle)
 * - Card 1: "Employee details" (3-column field grid)
 * - Card 2: "Access & job assignment" (role pills row)
 */
export default function InviteEmployeeLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading invite employee form"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-[128px]" />
        <Skeleton className="h-8 w-[260px]" />
        <Skeleton className="h-4 w-[380px] max-w-full" />
      </div>

      {/* Card 1: Employee details (3-column grid) */}
      <div className="space-y-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <div className="space-y-2">
          <Skeleton className="h-5 w-[150px]" />
          <Skeleton className="h-4 w-[210px]" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-[104px]" />
              <Skeleton className="h-10 w-full rounded-[var(--radius-md)]" />
            </div>
          ))}
        </div>
      </div>

      {/* Card 2: Access & job assignment */}
      <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6">
        <div className="space-y-2">
          <Skeleton className="h-5 w-[200px]" />
          <Skeleton className="h-4 w-[280px] max-w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-[96px]" />
          <Skeleton className="h-3 w-[240px] max-w-full" />
          <div className="flex flex-wrap gap-2 pt-1">
            <Skeleton className="h-10 w-[160px] rounded-full" />
            <Skeleton className="h-10 w-[120px] rounded-full" />
            <Skeleton className="h-10 w-[112px] rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
