"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { LuEye } from "react-icons/lu";
import { buttonClassName } from "@/components/ui/button";
import type {
  EmployeeTrainingItem,
  TrainingTabFilter,
} from "../lib/training-view-types";
import { TrainingFilterTabs } from "./training-filter-tabs";
import { TrainingCard } from "./training-card";
import { TrainingEmptyState } from "./training-empty-state";

interface EmployeeTrainingViewProps {
  pendingItems: EmployeeTrainingItem[];
  completedItems: EmployeeTrainingItem[];
  locale: string;
  basePath?: string;
}

export function EmployeeTrainingView({
  pendingItems,
  completedItems,
  locale,
  basePath,
}: EmployeeTrainingViewProps): React.ReactElement {
  const resolvedBasePath = basePath ?? `/${locale}/employee/training`;
  const t = useTranslations("employee.training");

  // Gather required items across both pending and completed (or pending required)
  const requiredItems = React.useMemo(() => {
    return [...pendingItems, ...completedItems].filter(
      (item) => item.isRequired,
    );
  }, [pendingItems, completedItems]);

  const hasPotentialUpdates = completedItems.some(
    (item) => item.hasUnreviewedChanges,
  );

  // Open Pending first when completed courses have unread update notices.
  const defaultTab: TrainingTabFilter =
    pendingItems.length === 0 &&
    completedItems.length > 0 &&
    !hasPotentialUpdates
      ? "completed"
      : "pending";

  const [activeTab, setActiveTab] =
    React.useState<TrainingTabFilter>(defaultTab);
  const updatedCourseIds = new Set(
    [...pendingItems, ...completedItems]
      .filter((item) => item.hasUnreviewedChanges)
      .map((item) => item.courseId),
  );

  const currentItems =
    activeTab === "pending"
      ? pendingItems
      : activeTab === "required"
        ? requiredItems
        : completedItems;
  const attentionItems = completedItems.filter(
    (item) => item.hasUnreviewedChanges,
  );
  const visibleItems = currentItems;

  return (
    <main
      className="mx-auto w-full max-w-doc px-4 pt-6 sm:px-6 sm:pt-8 flex flex-col gap-5"
      style={{ paddingBottom: "140px" }}
    >
      {/* Single unified header block: title, subtitle, and segmented pill toggle */}
      <header className="flex flex-col gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)]">
            {t("heading")}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--color-ink-2)]">
            {t("subtitle")}
          </p>
        </div>

        {/* Outer container tray with toggle pill chips */}
        <TrainingFilterTabs
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          pendingCount={pendingItems.length}
          requiredCount={requiredItems.length}
          completedCount={completedItems.length}
        />
      </header>

      {activeTab === "pending" && attentionItems.length > 0 ? (
        <section
          aria-labelledby="training-attention-heading"
          className="rounded-xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-4 sm:p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2
              id="training-attention-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--color-ink-2)]"
            >
              {t("attentionHeading", { count: attentionItems.length })}
            </h2>
          </div>
          <ul className="flex flex-col gap-3">
            {attentionItems.map((item) => (
              <li key={item.id}>
                <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[var(--color-ink)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm text-[var(--color-ink-2)]">
                        {t("attentionMeta", {
                          chapters: item.chapterCount,
                          minutes:
                            item.estimatedMinutes ?? item.chapterCount * 5,
                        })}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-md bg-[var(--color-warn-tint)] px-2 py-1 text-xs font-semibold text-[var(--color-warn-ink)]">
                        {item.version && item.version > 1
                          ? t("updatedVersion", { version: item.version })
                          : t("recentUpdate")}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-2)]">
                    {item.changeSummary || t("updateNoticeFallback")}
                  </p>
                  <Link
                    href={`${resolvedBasePath}/${item.courseId}`}
                    className={buttonClassName({
                      variant: "surface",
                      size: "sm",
                      className: "mt-3",
                    })}
                  >
                    <LuEye className="size-3.5" aria-hidden="true" />
                    <span>{t("viewChanges")}</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Content list or empty state */}
      <section aria-label={`${t("heading")} - ${activeTab}`}>
        {visibleItems.length > 0 ? (
          <ul className="flex flex-col gap-3 sm:gap-4">
            {visibleItems.map((item) => (
              <TrainingCard
                key={item.id}
                basePath={resolvedBasePath}
                item={{
                  ...item,
                  isUpdated: updatedCourseIds.has(item.courseId),
                }}
                locale={locale}
              />
            ))}
          </ul>
        ) : activeTab === "pending" && attentionItems.length > 0 ? null : (
          <TrainingEmptyState
            title={t("emptyHeading")}
            subtitle={t("emptyBody")}
          />
        )}
      </section>
    </main>
  );
}
