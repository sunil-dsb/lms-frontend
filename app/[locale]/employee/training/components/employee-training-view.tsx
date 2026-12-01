"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { LuEye } from "react-icons/lu";
import type {
  EmployeeTrainingItem,
  TrainingTabFilter,
} from "../lib/training-view-types";
import { TrainingFilterTabs } from "./training-filter-tabs";
import { TrainingCard } from "./training-card";
import { TrainingEmptyState } from "./training-empty-state";
import { isCourseUpdatedUnread } from "@/lib/view-tracker";

interface EmployeeTrainingViewProps {
  pendingItems: EmployeeTrainingItem[];
  completedItems: EmployeeTrainingItem[];
  locale: string;
}

export function EmployeeTrainingView({
  pendingItems,
  completedItems,
  locale,
}: EmployeeTrainingViewProps): React.ReactElement {
  const t = useTranslations("employee.training");

  // Gather required items across both pending and completed (or pending required)
  const requiredItems = React.useMemo(() => {
    return [...pendingItems, ...completedItems].filter(
      (item) => item.isRequired,
    );
  }, [pendingItems, completedItems]);

  const updatedAfterCompletion = (item: EmployeeTrainingItem): boolean =>
    Boolean(
      item.reassignedAt &&
      item.completedAt &&
      new Date(item.reassignedAt).getTime() >=
        new Date(item.completedAt).getTime(),
    ) ||
    (item.completedVersion != null &&
      (item.version ?? 1) > item.completedVersion);
  const hasPotentialUpdates = completedItems.some(updatedAfterCompletion);

  // Open Pending first when completed courses have unread update notices.
  const defaultTab: TrainingTabFilter =
    pendingItems.length === 0 &&
    completedItems.length > 0 &&
    !hasPotentialUpdates
      ? "completed"
      : "pending";

  const [activeTab, setActiveTab] =
    React.useState<TrainingTabFilter>(defaultTab);
  const [updatedCourseIds, setUpdatedCourseIds] = React.useState<Set<string>>(
    () => new Set(),
  );

  React.useEffect(() => {
    const refreshUpdates = () => {
      const ids = new Set(
        [...pendingItems, ...completedItems]
          .filter((item) =>
            isCourseUpdatedUnread({
              courseId: item.courseId,
              version: item.version,
              reassignedAt: item.reassignedAt,
              changeSummary: item.changeSummary,
            }),
          )
          .map((item) => item.courseId),
      );
      setUpdatedCourseIds(ids);
      if (ids.size > 0) setActiveTab("pending");
      else if (pendingItems.length === 0 && completedItems.length > 0) {
        setActiveTab("completed");
      }
    };

    refreshUpdates();
    window.addEventListener("lms_views_updated", refreshUpdates);
    return () =>
      window.removeEventListener("lms_views_updated", refreshUpdates);
  }, [completedItems, pendingItems]);

  const currentItems =
    activeTab === "pending"
      ? pendingItems
      : activeTab === "required"
        ? requiredItems
        : completedItems;
  const attentionItems = completedItems.filter(
    (item) =>
      updatedCourseIds.has(item.courseId) && updatedAfterCompletion(item),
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
                      <span className="rounded-md bg-[var(--color-warn-tint)] px-2 py-1 text-sm font-semibold text-[var(--color-warn-ink)]">
                        {item.version && item.version > 1
                          ? t("updatedVersion", { version: item.version })
                          : t("recentUpdate")}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 rounded-md bg-[var(--color-warn-tint)] px-3 py-2 text-sm font-medium leading-relaxed text-[var(--color-warn-ink)]">
                    {item.changeSummary || t("updateNoticeFallback")}
                  </p>
                  <Link
                    href={`/${locale}/employee/training/${item.courseId}`}
                    className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--color-brand-600)] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[var(--color-brand-700)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-600)]"
                  >
                    <LuEye className="size-4" aria-hidden="true" />
                    {t("viewChanges")}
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
