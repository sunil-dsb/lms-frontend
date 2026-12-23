import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function NewCourseLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-16"
      aria-busy="true"
      aria-label="Loading new course editor"
    >
      <Skeleton className="h-4 w-[140px]" />
      <div className="space-y-2">
        <Skeleton className="h-8 w-[180px]" />
        <Skeleton className="h-4 w-[320px] max-w-full" />
      </div>

      <div className="space-y-6 rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-xs">
        {/* Course name — bilingual stacked input */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-[104px]" />
          <div className="flex flex-col">
            <div className="flex h-[44px] w-full items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-field)] px-3">
              <Skeleton className="h-3 w-[140px]" />
              <Skeleton className="h-3 w-[56px]" />
            </div>
            <div className="mx-auto flex h-[26px] w-[92%] items-center justify-between rounded-b-[var(--radius-md)] border border-t-0 border-[var(--color-line-2)] bg-[var(--color-panel)] px-3">
              <Skeleton className="h-3 w-[112px]" />
              <Skeleton className="h-3 w-4" />
            </div>
          </div>
        </div>

        {/* Purpose — bilingual stacked textarea */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-[80px]" />
          <div className="flex flex-col">
            <div className="flex h-[104px] w-full flex-col justify-between rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-field)] p-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-[260px] max-w-[70%]" />
                <Skeleton className="h-3 w-4" />
              </div>
              <div className="flex justify-end">
                <Skeleton className="h-3 w-[48px]" />
              </div>
            </div>
            <div className="mx-auto flex h-[30px] w-[92%] items-center justify-between rounded-b-[var(--radius-md)] border border-t-0 border-[var(--color-line-2)] bg-[var(--color-panel)] px-3">
              <Skeleton className="h-3 w-[240px] max-w-[75%]" />
              <Skeleton className="h-3 w-4" />
            </div>
          </div>
        </div>

        {/* Course image (optional) — thumbnail + text + upload pill */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-[168px]" />
          <div className="flex flex-col gap-4 rounded-xl border border-dashed border-[var(--color-line-2)] p-4 sm:flex-row sm:items-center">
            <Skeleton className="h-[64px] w-[112px] shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-[140px]" />
              <Skeleton className="h-3 w-[260px] max-w-full" />
            </div>
            <Skeleton className="h-9 w-[128px] shrink-0 rounded-full" />
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Skeleton className="h-10 w-[72px] rounded-full" />
          <Skeleton className="h-10 w-[128px] rounded-full" />
        </div>
      </div>
    </div>
  );
}
