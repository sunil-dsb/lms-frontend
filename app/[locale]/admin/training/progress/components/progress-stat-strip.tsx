"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { TrainingProgressSummary } from "@/lib/types";

export type ProgressSummaryFilter =
  "all" | "overdue" | "due_soon" | "not_started" | "in_progress" | "complete";

interface StatItem {
  key: keyof TrainingProgressSummary;
  filterValue: Exclude<ProgressSummaryFilter, "all">;
  value: number;
  label: string;
  activeTone: string;
  activeBg: string;
  dotColor: string;
}

/**
 * Full-width, clickable urgency-ordered summary strip above the Progress table.
 * - Heading labels the total as assigned courses (e.g. "28 assigned courses").
 * - Equal-width grid fills the full container width with zero trailing empty space.
 * - Surface + border + hover lift make each stat unmistakably clickable to filter.
 * - Orders by urgency: Overdue, Due soon, Not started, In progress, Completed.
 * - Zero counts stay muted grey so "0 Overdue" never looks like a warning.
 */
export function ProgressStatStrip({
  summary,
  locale = "en",
  activeFilter,
  onSelectFilter,
}: {
  summary: TrainingProgressSummary;
  locale?: string;
  activeFilter?: ProgressSummaryFilter;
  onSelectFilter?: (next: ProgressSummaryFilter) => void;
}): React.ReactElement {
  const t = useTranslations("admin.training.progress");
  const isEs = locale === "es";

  const stats: StatItem[] = [
    {
      key: "overdue",
      filterValue: "overdue",
      value: summary.overdue,
      label: t("statOverdue"),
      activeTone: "text-[var(--color-bad)]",
      activeBg:
        "border-[var(--color-bad)] bg-[var(--color-bad-tint)] ring-1 ring-[var(--color-bad)]",
      dotColor: "bg-[var(--color-bad)]",
    },
    ...(summary.dueSoon !== undefined
      ? [
          {
            key: "dueSoon" as const,
            filterValue: "due_soon" as const,
            value: summary.dueSoon,
            label: t("statDueSoon"),
            activeTone: "text-[var(--color-warn-ink)]",
            activeBg:
              "border-[var(--color-warn)] bg-[var(--color-warn-tint)] ring-1 ring-[var(--color-warn)]",
            dotColor: "bg-[var(--color-warn)]",
          },
        ]
      : []),
    ...(summary.notStarted !== undefined
      ? [
          {
            key: "notStarted" as const,
            filterValue: "not_started" as const,
            value: summary.notStarted,
            label: t("statNotStarted"),
            activeTone: "text-[var(--color-ink)]",
            activeBg:
              "border-[var(--color-line-3)] bg-[var(--color-panel)] ring-1 ring-[var(--color-line-3)]",
            dotColor: "bg-[var(--color-line-3)]",
          },
        ]
      : []),
    {
      key: "inProgress",
      filterValue: "in_progress",
      value: summary.inProgress,
      label: t("statInProgress"),
      activeTone: "text-[var(--color-brand-700)]",
      activeBg:
        "border-[var(--color-brand)] bg-[var(--color-brand-tint)] ring-1 ring-[var(--color-brand)]",
      dotColor: "bg-[var(--color-brand)]",
    },
    {
      key: "completed",
      filterValue: "complete",
      value: summary.completed,
      label: t("statCompleted"),
      activeTone: "text-[var(--color-ok)]",
      activeBg:
        "border-[var(--color-ok)] bg-[var(--color-ok-tint)] ring-1 ring-[var(--color-ok)]",
      dotColor: "bg-[var(--color-ok)]",
    },
  ];

  const totalAssignments = stats.reduce((sum, item) => sum + item.value, 0);
  const headingLabel = isEs
    ? `${totalAssignments} curso${totalAssignments === 1 ? "" : "s"} asignado${totalAssignments === 1 ? "" : "s"}`
    : `${totalAssignments} assigned course${totalAssignments === 1 ? "" : "s"}`;

  const gridClass =
    stats.length >= 5
      ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
      : stats.length === 4
        ? "grid-cols-2 sm:grid-cols-4"
        : "grid-cols-1 sm:grid-cols-3";

  return (
    <div role="group" aria-label={t("summaryLabel")} className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-3)]">
        {headingLabel}
      </p>

      <div className={cn("grid gap-3", gridClass)}>
        {stats.map((stat) => {
          const isZero = stat.value === 0;
          const isActive = activeFilter === stat.filterValue;
          const interactive = Boolean(onSelectFilter);

          const inner = (
            <>
              <span className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    isZero ? "bg-[var(--color-line-2)]" : stat.dotColor,
                  )}
                />
                <span
                  className={cn(
                    "truncate text-xs font-semibold sm:text-sm",
                    isZero
                      ? "text-[var(--color-ink-3)]"
                      : "text-[var(--color-ink-2)]",
                  )}
                >
                  {stat.label}
                </span>
              </span>
              <span
                className={cn(
                  "font-[family-name:var(--font-display)] text-xl font-bold leading-none tabular-nums shrink-0",
                  isZero ? "text-[var(--color-ink-3)]" : stat.activeTone,
                )}
              >
                {stat.value}
              </span>
            </>
          );

          const baseClass =
            "flex min-h-12 w-full items-center justify-between gap-3 rounded-[var(--radius-lg)] border px-4 py-3 text-left transition-colors";

          if (!interactive) {
            return (
              <div
                key={stat.key}
                className={cn(
                  baseClass,
                  "border-[var(--color-line-2)] bg-[var(--color-surface)]",
                )}
              >
                {inner}
              </div>
            );
          }

          return (
            <button
              key={stat.key}
              type="button"
              aria-pressed={isActive}
              onClick={() =>
                onSelectFilter?.(isActive ? "all" : stat.filterValue)
              }
              className={cn(
                baseClass,
                "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
                isActive
                  ? stat.activeBg
                  : "border-[var(--color-line-2)] bg-[var(--color-surface)] hover:border-[var(--color-line-3)] hover:bg-[var(--color-panel)]",
              )}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </div>
  );
}
