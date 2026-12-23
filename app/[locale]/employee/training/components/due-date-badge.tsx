"use client";

import * as React from "react";
import { StatusPill } from "@/components/ui/status-pill";

interface DueDateBadgeProps {
  dueAt?: string | null;
  locale?: string;
  className?: string;
}

/**
 * Due date badge using the shared rectangular StatusPill so status labels
 * never look like clickable pill buttons.
 */
export function DueDateBadge({
  dueAt,
  locale = "en",
  className = "",
}: DueDateBadgeProps): React.ReactElement | null {
  if (!dueAt) return null;

  const isEs = locale === "es";
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueAt);
  const dueDate = dateOnly
    ? new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3]),
      )
    : new Date(dueAt);
  if (isNaN(dueDate.getTime())) return null;

  const now = new Date();
  const d1 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d2 = new Date(
    dueDate.getFullYear(),
    dueDate.getMonth(),
    dueDate.getDate(),
  );
  const diffDays = Math.round(
    (d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24),
  );

  let label: string;
  let isOverdue = false;

  if (diffDays < 0) {
    label = isEs ? "Vencido" : "Overdue";
    isOverdue = true;
  } else if (diffDays === 0) {
    label = isEs ? "Vence hoy" : "Due today";
  } else if (diffDays === 1) {
    label = isEs ? "Vence mañana" : "Due tomorrow";
  } else if (diffDays <= 4) {
    label = isEs ? `Vence en ${diffDays} días` : `Due in ${diffDays} days`;
  } else {
    const formatted = dueDate.toLocaleDateString(isEs ? "es-MX" : "en-US", {
      month: "short",
      day: "numeric",
    });
    label = isEs ? `Vence ${formatted}` : `Due ${formatted}`;
  }

  return (
    <StatusPill tone={isOverdue ? "bad" : "warn"} className={className}>
      {label}
    </StatusPill>
  );
}
