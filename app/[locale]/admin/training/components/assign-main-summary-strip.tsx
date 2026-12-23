"use client";

import * as React from "react";
import { LuLoader } from "react-icons/lu";

interface AssignMainSummaryStripProps {
  audienceSummary: string;
  isEs: boolean;
  targetEmployeeCount: number;
  matchedAssignedCount: number;
  isFilteringPeople: boolean;
}

export function AssignMainSummaryStrip({
  audienceSummary,
  isEs,
  targetEmployeeCount,
  matchedAssignedCount,
  isFilteringPeople,
}: AssignMainSummaryStripProps): React.ReactElement {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-wash)]/50 px-3 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
          {audienceSummary}
        </p>
        <p className="text-xs text-[var(--color-ink-2)]">
          {isEs
            ? `${targetEmployeeCount + matchedAssignedCount} en total · ${matchedAssignedCount} ya lo tienen`
            : `${targetEmployeeCount + matchedAssignedCount} in total · ${matchedAssignedCount} already have it`}
        </p>
      </div>
      <span className="shrink-0 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-brand-600)]/20 bg-[var(--color-brand-tint)] px-2 py-0_5 text-xs font-semibold text-[var(--color-brand-700)]">
        {isFilteringPeople ? (
          <LuLoader className="size-4 animate-spin" />
        ) : isEs ? (
          `${targetEmployeeCount} recibirán ahora`
        ) : (
          `${targetEmployeeCount} will get it now`
        )}
      </span>
    </div>
  );
}
