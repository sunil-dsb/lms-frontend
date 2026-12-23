import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Matches the real Admin Home dashboard:
 * - Date + heading + "Create procedure +" action pill on the right
 * - 3 white summary cards (Training completion donut, Team avatars, Library health)
 * - "Team training" card with rows below
 */
export default function AdminHomeLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-[180px]" />
          <Skeleton className="h-10 w-[320px] max-w-full rounded-[var(--radius-md)]" />
        </div>
        <Skeleton className="h-10 w-[176px] rounded-full bg-[var(--color-brand-tint)]" />
      </div>

      {/* 3 Summary cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Training completion (donut + legend) */}
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-5">
          <Skeleton className="h-4 w-[150px]" />
          <div className="flex items-center gap-6">
            <Skeleton className="size-20 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          </div>
        </div>

        {/* Card 2: Team (stat + avatars + bar) */}
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-5">
          <Skeleton className="h-4 w-[80px]" />
          <Skeleton className="h-8 w-[160px]" />
          <div className="flex gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="size-8 rounded-full" />
            ))}
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>

        {/* Card 3: Library health (stat + bar + legend) */}
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-5">
          <Skeleton className="h-4 w-[120px]" />
          <Skeleton className="h-8 w-[180px]" />
          <Skeleton className="h-2 w-full rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
      </div>

      {/* Team training list card */}
      <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-6 w-[160px]" />
            <Skeleton className="h-4 w-[140px]" />
          </div>
          <Skeleton className="h-4 w-[100px]" />
        </div>
        <div className="divide-y divide-[var(--color-line)]">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-[140px]" />
                  <Skeleton className="h-3 w-[180px]" />
                </div>
              </div>
              <Skeleton className="h-4 w-[96px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
