import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function EditCourseLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 px-4 py-6 sm:px-6 sm:py-8"
      aria-busy="true"
      aria-label="Loading course editor"
    >
      {/* Top Header Section */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-52 max-w-full" />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-10 w-72 max-w-full rounded-[var(--radius-md)]" />
            <Skeleton className="h-4 w-44 max-w-full" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-24 rounded-full" />
            <Skeleton className="h-10 w-36 rounded-full" />
          </div>
        </div>
      </div>

      {/* Chapters Card Container */}
      <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-6">
        <div className="flex items-center justify-between border-b border-[var(--color-line-2)] pb-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>

        <div className="divide-y divide-[var(--color-line-2)]">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-start justify-between gap-4 py-4"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Skeleton className="mt-1 size-5 shrink-0" />
                <div className="max-w-note flex-1 space-y-2">
                  <Skeleton className="h-4 w-40 max-w-full" />
                  <Skeleton className="h-4 w-64 max-w-full" />
                  <Skeleton className="h-4 w-36 max-w-full" />
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 pt-1">
                <Skeleton className="size-5" />
                <Skeleton className="size-5" />
                <Skeleton className="size-5" />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <Skeleton className="h-10 w-36 rounded-full" />
        </div>
      </div>
    </div>
  );
}
