"use client";

import * as React from "react";
import { StatusPill } from "@/components/ui/status-pill";
import { trainingStatusTone } from "@/components/admin/training-summary";
import type { ProgressCourseRef, ProgressStatus } from "@/lib/types";

/** The i18n key for each row status — the same three words the stat cards
 *  use, so a card and the rows under it can never name a state differently. */
export const PROGRESS_STATUS_LABEL_KEY = {
  complete: "statusDone",
  in_progress: "statusInProgress",
  overdue: "statusOverdue",
  not_started: "statusNotStarted",
  due_soon: "statusDueSoon",
} as const;

/** A row's status as the shared badge, toned by the one mapping the rest of
 *  the training surfaces use (`trainingStatusTone`). */
export function ProgressStatusPill({
  status,
  label,
}: {
  status: ProgressStatus;
  label: string;
}): React.ReactElement {
  return (
    <StatusPill tone={trainingStatusTone(status)} withDot>
      {label}
    </StatusPill>
  );
}

/** A course's title in the reader's language, with the other language as the
 *  fallback — the `titleOf` the training lists are built on. */
export function courseTitle(course: ProgressCourseRef, locale: string): string {
  return locale === "es"
    ? course.titleEs || course.titleEn
    : course.titleEn || course.titleEs;
}

/** Formats an ISO due date as a short, timezone-safe calendar date. */
export function formatProgressDueDate(
  iso: string | null | undefined,
  locale: string,
): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale === "es" ? "es" : "en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Date inks follow the same urgency language as the status badge. */
export function progressDueToneClass(status: ProgressStatus): string {
  if (status === "overdue") return "text-[var(--color-bad)]";
  if (status === "due_soon") return "text-[var(--color-warn-ink)]";
  return "text-[var(--color-ink)]";
}
