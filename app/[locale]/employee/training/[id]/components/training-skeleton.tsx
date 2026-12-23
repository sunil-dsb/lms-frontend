"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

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
      className="relative min-h-screen bg-[var(--color-bg)]"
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
        {/* Sizes use only steps the design system defines (0.5–20) or exact
            pixel values: other Tailwind steps (h-14, h-9, w-72…) are not
            generated here and silently collapse to nothing. */}

        {variant === "overview" && (
          <>
            <div className="animate-pulse h-5 w-[96px] rounded bg-[var(--color-panel-2)]" />
            <div className="space-y-2">
              <div className="animate-pulse h-10 w-[70%] rounded-lg bg-[var(--color-panel-2)]" />
              <div className="animate-pulse h-4 w-full max-w-note rounded bg-[var(--color-panel)]" />
            </div>
            <div className="flex gap-2">
              <div className="animate-pulse h-8 w-[104px] rounded-full bg-[var(--color-panel)]" />
              <div className="animate-pulse h-8 w-[136px] rounded-full bg-[var(--color-panel)]" />
            </div>
            <div className="flex items-center gap-3">
              <div className="animate-pulse h-2 flex-1 rounded-full bg-[var(--color-panel-2)]" />
              <div className="animate-pulse h-4 w-[72px] rounded bg-[var(--color-panel)]" />
            </div>
            <div className="space-y-4">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="animate-pulse flex items-center gap-4 rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-5"
                >
                  <div className="h-[36px] w-[36px] shrink-0 rounded-full bg-[var(--color-panel-2)]" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-3 w-[80px] rounded bg-[var(--color-panel)]" />
                    <div className="h-5 w-[60%] rounded bg-[var(--color-panel-2)]" />
                    <div className="h-4 w-[45%] rounded bg-[var(--color-panel)]" />
                    <div className="h-8 w-[140px] rounded-lg bg-[var(--color-panel)]" />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {variant === "learn" && (
          <>
            <div className="animate-pulse h-5 w-[60%] rounded bg-[var(--color-panel-2)]" />
            <div className="grid grid-cols-2 gap-2">
              <div className="animate-pulse h-2 rounded-full bg-[var(--color-brand-600)]/40" />
              <div className="animate-pulse h-2 rounded-full bg-[var(--color-panel-2)]" />
            </div>
            <div className="space-y-3">
              <div className="animate-pulse h-3 w-[56px] rounded bg-[var(--color-brand-600)]/30" />
              <div className="animate-pulse h-10 w-[65%] rounded-lg bg-[var(--color-panel-2)]" />
              <div className="animate-pulse h-4 w-[45%] rounded bg-[var(--color-panel)]" />
            </div>
            <div className="space-y-3 pt-4">
              <div className="animate-pulse h-5 w-full rounded bg-[var(--color-panel)]" />
              <div className="animate-pulse h-5 w-[92%] rounded bg-[var(--color-panel)]" />
              <div className="animate-pulse h-5 w-[78%] rounded bg-[var(--color-panel)]" />
              <div className="animate-pulse h-5 w-[60%] rounded bg-[var(--color-panel)]" />
            </div>
          </>
        )}

        {variant === "quiz" && (
          <>
            {/* back button + "Chapter N · Question X of Y" + pass pill */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="animate-pulse h-10 w-10 rounded-full bg-[var(--color-panel-2)]" />
                <div className="animate-pulse h-4 w-[176px] rounded bg-[var(--color-panel-2)]" />
              </div>
              <div className="animate-pulse h-8 w-[104px] rounded-md bg-[var(--color-panel)]" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="animate-pulse h-2 rounded-full bg-[var(--color-brand-600)]/40" />
              <div className="animate-pulse h-2 rounded-full bg-[var(--color-panel-2)]" />
            </div>
            <div className="space-y-3">
              <div className="animate-pulse h-3 w-[160px] rounded bg-[var(--color-brand-600)]/30" />
              <div className="animate-pulse h-8 w-[90%] rounded-lg bg-[var(--color-panel-2)]" />
              <div className="animate-pulse h-8 w-[55%] rounded-lg bg-[var(--color-panel-2)]" />
            </div>
            <div className="space-y-3 pt-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="animate-pulse flex h-16 w-full items-center gap-4 rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4"
                >
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-[var(--color-panel-2)]" />
                  <div className="h-4 w-[45%] rounded bg-[var(--color-panel)]" />
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-30 mx-auto w-full max-w-doc bg-gradient-to-t from-[var(--color-bg)] via-[var(--color-bg)]/95 to-transparent px-4 pb-6 pt-4 sm:px-6">
        <div className="animate-pulse h-[52px] w-full rounded-full bg-[var(--color-brand-600)]/30" />
      </div>
    </div>
  );
}
