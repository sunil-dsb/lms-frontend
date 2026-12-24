"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { LuInfo } from "react-icons/lu";
import type { ProgressBreakdown } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StatusPill } from "@/components/ui/status-pill";

export function percentOf(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

/**
//  * Explains the two rules the table depends on (kept exported for compatibility).
//  */
// export function ProgressLegendNote(): React.ReactElement {
//   const t = useTranslations("admin.training.progress");

//   return (
//     <div className="flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--color-wash)] px-3 py-2 text-xs leading-body text-[var(--color-ink-2)]">
//       {/* <LuInfo
//         aria-hidden="true"
//         className="mt-0_5 size-4 shrink-0 text-[var(--color-ink-3)]"
//       />
//       {/* <p>
//         {t("legendCompletion")} {t("legendStatus")}
//       </p> */}
//     </div>
//   );
// }

/**
 * Formats a due date relative to today:
 * - Today      → "Due today"
 * - Tomorrow   → "Due tomorrow"
 * - This year  → "Due Dec 29" (drops year)
 * - Other year → "Due Jan 8, 2027"
 * - Past due   → "Overdue Dec 20" (drops year when this year)
 */
function formatRelativeDue(
  isoDate: string | null | undefined,
  locale: string,
  isOverdue: boolean,
): string | null {
  if (!isoDate) return null;
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;

  const [year, month, day] = parts as [number, number, number];
  const dueLocal = new Date(year, month - 1, day);
  dueLocal.setHours(0, 0, 0, 0);

  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round(
    (dueLocal.getTime() - todayLocal.getTime()) / (1000 * 60 * 60 * 24),
  );

  const isEs = locale === "es";

  if (!isOverdue) {
    if (diffDays === 0) return isEs ? "Vence hoy" : "Due today";
    if (diffDays === 1) return isEs ? "Vence mañana" : "Due tomorrow";
  }

  const sameYear = year === now.getFullYear();
  const formatted = new Intl.DateTimeFormat(isEs ? "es" : "en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(dueLocal);

  if (isOverdue) {
    return isEs ? `Vencido ${formatted}` : `Overdue ${formatted}`;
  }
  return isEs ? `Vence ${formatted}` : `Due ${formatted}`;
}

/**
 * Completion first: one wide green bar filled only by completed / total.
 */
export function ProgressCombinedCell({
  done,
  total,
}: {
  done: number;
  total: number;
}): React.ReactElement {
  const t = useTranslations("admin.training.progress");
  const pct = percentOf(done, total);
  const completionLabel = t("completionAria", { done, total });

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        role="progressbar"
        aria-label={completionLabel}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        title={completionLabel}
        className="h-2 min-w-[140px] w-full max-w-[360px] flex-1 overflow-hidden rounded-full bg-[var(--color-panel-2)]"
      >
        <div
          className="h-full rounded-full bg-[var(--color-ok)] transition-[width] duration-[var(--dur)] ease-[var(--ease)]"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="flex shrink-0 items-baseline gap-1 text-sm font-semibold tabular-nums text-[var(--color-ink)]">
        {done}/{total}
        <span className="text-xs font-normal text-[var(--color-ink-3)]">
          {t("completionUnit")}
        </span>
      </span>
    </div>
  );
}

/**
 * Focused "Needs attention" cell:
 * - First line: relative due date ("Due today", "Due tomorrow", "Due Dec 29").
 *   Red ONLY when overdue, amber/orange ONLY when due soon, otherwise dark ink.
 * - Second line (muted grey): ONLY the single most urgent bucket count.
 *   Secondary buckets stay on the detail page.
 */
export function ProgressAttentionCell({
  done,
  total,
  breakdown,
  nextDueDate,
  locale,
  countUnit,
}: {
  done: number;
  total: number;
  breakdown?: ProgressBreakdown;
  nextDueDate?: string | null;
  locale: string;
  countUnit: "course" | "employee";
}): React.ReactElement {
  const t = useTranslations("admin.training.progress");
  const allDone = total > 0 && done >= total;
  const isEs = locale === "es";

  if (allDone) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill tone="ok" withDot>
          {t("attentionAllComplete")}
        </StatusPill>
      </div>
    );
  }

  if (!breakdown) {
    return <span className="text-sm text-[var(--color-ink-3)]">—</span>;
  }

  const hasOverdue = breakdown.overdue > 0;
  const hasDueSoon = breakdown.dueSoon > 0;

  let secondaryLabel = "";
  if (hasOverdue) {
    secondaryLabel = isEs
      ? `${breakdown.overdue} vencido${breakdown.overdue === 1 ? "" : "s"}`
      : `${breakdown.overdue} overdue`;
  } else if (hasDueSoon) {
    secondaryLabel = isEs
      ? `${breakdown.dueSoon} por vencer`
      : `${breakdown.dueSoon} due soon`;
  } else if (breakdown.notStarted > 0) {
    secondaryLabel = isEs
      ? `${breakdown.notStarted} sin iniciar`
      : `${breakdown.notStarted} not started`;
  } else if (breakdown.inProgress > 0) {
    secondaryLabel = isEs
      ? `${breakdown.inProgress} en curso`
      : `${breakdown.inProgress} in progress`;
  }

  const unitLabel = (count: number): string =>
    countUnit === "course"
      ? isEs
        ? `${count} curso${count === 1 ? "" : "s"}`
        : `${count} course${count === 1 ? "" : "s"}`
      : isEs
        ? `${count} empleado${count === 1 ? "" : "s"}`
        : `${count} employee${count === 1 ? "" : "s"}`;

  const dueText = formatRelativeDue(nextDueDate, locale, hasOverdue);
  const firstLineTone = hasOverdue
    ? "text-[var(--color-bad)]"
    : hasDueSoon
      ? "text-[var(--color-warn-ink)]"
      : "text-[var(--color-ink)]";

  // When it's due today and due soon, "1 course" reads even cleaner than "1 due soon".
  const isToday = dueText === "Due today" || dueText === "Vence hoy";
  const countLine =
    isToday && hasDueSoon && !hasOverdue
      ? unitLabel(breakdown.dueSoon)
      : secondaryLabel;

  return (
    <div className="space-y-1">
      {dueText ? (
        <p className={cn("text-sm font-semibold leading-snug", firstLineTone)}>
          {dueText}
        </p>
      ) : null}
      {countLine ? (
        <p className="text-xs font-medium tabular-nums text-[var(--color-ink-3)]">
          {countLine}
        </p>
      ) : null}
    </div>
  );
}
