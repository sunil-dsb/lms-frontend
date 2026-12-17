"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { CapsuleTabs } from "@/components/ui/capsule-tabs";

/**
 * Loading skeleton for the employee training page.
 * Renders the static heading, subtitle, and filter tabs immediately so only
 * the course cards skeletonize while data loads.
 */
export function EmployeeTrainingLoading(): React.ReactElement {
  const t = useTranslations("employee.training");

  return (
    <main
      className="mx-auto w-full max-w-doc px-4 pt-6 sm:px-6 sm:pt-8 flex flex-col gap-5"
      style={{ paddingBottom: "140px" }}
      aria-busy="true"
    >
      <header className="flex flex-col gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)]">
            {t("heading")}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--color-ink-2)]">
            {t("subtitle")}
          </p>
        </div>

        <CapsuleTabs
          ariaLabel={t("heading")}
          value="pending"
          onChange={() => {}}
          tabs={[
            { value: "pending", label: t("tabPending") },
            { value: "required", label: t("tabRequired") },
            { value: "completed", label: t("tabCompleted") },
          ]}
        />
      </header>

      {/* Cards list skeleton */}
      <ul className="flex flex-col gap-3 sm:gap-4" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            className="animate-pulse flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-4 sm:p-5"
          >
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="h-5 w-48 sm:w-64 rounded bg-[var(--color-panel-2)]" />
              <div className="h-3.5 w-32 rounded bg-[var(--color-panel)]" />
              <div className="pt-1 flex gap-2">
                <div className="h-5 w-20 rounded-md bg-[var(--color-panel)]" />
              </div>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-full bg-[var(--color-panel)]" />
          </li>
        ))}
      </ul>
    </main>
  );
}
