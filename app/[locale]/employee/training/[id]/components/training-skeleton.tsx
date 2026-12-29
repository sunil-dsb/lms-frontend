"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

interface TrainingSkeletonProps {
  variant?: "overview" | "learn" | "quiz";
}

/**
 * Accessible skeleton placeholder for Employee Training screens.
 */
export function TrainingSkeleton({
  variant = "overview",
}: TrainingSkeletonProps): React.ReactElement {
  const t = useTranslations("employee.training");
  const label = t("loadingSkeleton");

  return (
    <div
      className="course-screen relative min-h-screen bg-[var(--color-bg)]"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      <main
        className="mx-auto w-full max-w-doc space-y-6 px-4 pt-5 sm:px-6 sm:pt-6"
        style={{ paddingBottom: "120px" }}
        aria-hidden="true"
      >
        {variant === "overview" && (
          <>
            <Skeleton className="h-5 w-[96px]" />
            <div className="space-y-2">
              <Skeleton className="h-10 w-[70%] rounded-[var(--radius-md)]" />
              <Skeleton className="h-4 w-full max-w-note" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-8 w-[104px] rounded-full" />
              <Skeleton className="h-8 w-[136px] rounded-full" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-2 flex-1 rounded-full" />
              <Skeleton className="h-4 w-[72px]" />
            </div>
            <div className="space-y-4">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-5"
                >
                  <Skeleton className="size-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-5 w-[60%]" />
                    <Skeleton className="h-4 w-[45%]" />
                    <Skeleton className="h-8 w-[140px] rounded-[var(--radius-md)]" />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {variant === "learn" && (
          <>
            <Skeleton className="h-5 w-[60%]" />
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-2 rounded-full bg-[var(--color-brand-tint)]" />
              <Skeleton className="h-2 rounded-full" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-3 w-[56px] bg-[var(--color-brand-tint)]" />
              <Skeleton className="h-10 w-[65%] rounded-[var(--radius-md)]" />
              <Skeleton className="h-4 w-[45%]" />
            </div>
            <div className="space-y-3 pt-4">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-[92%]" />
              <Skeleton className="h-5 w-[78%]" />
              <Skeleton className="h-5 w-[60%]" />
            </div>
          </>
        )}

        {variant === "quiz" && (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <Skeleton className="h-4 w-[176px]" />
              </div>
              <Skeleton className="h-8 w-[104px] rounded-[var(--radius-md)]" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-2 rounded-full bg-[var(--color-brand-tint)]" />
              <Skeleton className="h-2 rounded-full" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-3 w-[160px] bg-[var(--color-brand-tint)]" />
              <Skeleton className="h-8 w-[90%] rounded-[var(--radius-md)]" />
              <Skeleton className="h-8 w-[55%] rounded-[var(--radius-md)]" />
            </div>
            <div className="space-y-3 pt-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex h-16 w-full items-center gap-4 rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4"
                >
                  <Skeleton className="size-10 shrink-0 rounded-[var(--radius-lg)]" />
                  <Skeleton className="h-4 w-[45%]" />
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      <div className="training-skeleton-bar fixed bottom-0 left-0 right-0 z-30 mx-auto w-full max-w-doc bg-gradient-to-t from-[var(--color-bg)] via-[var(--color-bg)]/95 to-transparent px-4 pb-6 pt-4 sm:px-6">
        <Skeleton className="h-12 w-full rounded-full bg-[var(--color-brand-tint)]" />
      </div>
    </div>
  );
}
