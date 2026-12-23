import * as React from "react";
import type { AdminEmployee, TrainingAssignmentStatus } from "@/lib/types";

export function statusKey(status: AdminEmployee["status"] | undefined): string {
  if (status === "active") return "statusActive";
  if (status === "pending") return "statusPending";
  return "statusDeactivated";
}

export function trainingStatusKey(status: TrainingAssignmentStatus): string {
  switch (status) {
    case "complete":
      return "detailAssignedStatusComplete";
    case "in_progress":
      return "detailAssignedStatusInProgress";
    case "due":
    case "due_soon":
      return "detailAssignedStatusDue";
    case "overdue":
      return "detailAssignedStatusOverdue";
    case "not_started":
    default:
      return "detailAssignedStatusDue";
  }
}

export function initials(name?: string | null): string {
  if (!name) return "—";
  const words = name.trim().split(/\s+/).slice(0, 2);
  return words.map((w) => w.charAt(0).toUpperCase()).join("") || "—";
}

export function formatDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function DetailItem({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div>
      <dt className="text-sm font-medium text-[var(--color-ink-3)]">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-[var(--color-ink)]">
        {children}
      </dd>
    </div>
  );
}

export function TrainingCount({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "ok" | "bad" | "neutral";
}): React.ReactElement {
  const valueClass =
    tone === "ok"
      ? "text-[var(--color-ok)]"
      : tone === "bad"
        ? "text-[var(--color-bad)]"
        : "text-[var(--color-ink-2)]";
  return (
    <div>
      <dt className="text-sm text-[var(--color-ink-3)]">{label}</dt>
      <dd className={`mt-1 text-md font-semibold tabular-nums ${valueClass}`}>
        {value}
      </dd>
    </div>
  );
}
