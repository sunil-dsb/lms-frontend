"use client";

import * as React from "react";
import { LuCheck, LuLoader } from "react-icons/lu";
import type { MockEmployee } from "@/lib/mock-training";
import { cn } from "@/lib/utils";

export function AssignTargetPeopleList({
  people,
  assignedEmployeeIds,
  isLoading,
  locale,
}: {
  people: MockEmployee[];
  assignedEmployeeIds: Set<string>;
  isLoading: boolean;
  locale: string;
}): React.ReactElement {
  const isEs = locale === "es";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)]">
      <div className="shrink-0 border-b border-[var(--color-line)] bg-[var(--color-wash)] px-3 py-2 text-xs text-[var(--color-ink-2)]">
        {isEs
          ? `Personas incluidas (${people.length})`
          : `Who gets this course (${people.length})`}
      </div>
      <div className="min-h-[100px] flex-1 divide-y divide-[var(--color-line)] overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-[var(--color-ink-2)]">
            <LuLoader className="size-4 animate-spin" />
            {isEs ? "Actualizando personas..." : "Updating people..."}
          </div>
        ) : people.length === 0 ? (
          <p className="px-4 py-5 text-center text-sm text-[var(--color-ink-3)]">
            {isEs
              ? "No hay empleados que coincidan con estos filtros."
              : "No employees match these filters."}
          </p>
        ) : (
          people.map((person) => {
            const assigned = assignedEmployeeIds.has(person.id);
            return (
              <div
                key={person.id}
                className="flex items-center gap-3 px-3 py-2"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex size-5 shrink-0 items-center justify-center rounded-md border text-white",
                    assigned
                      ? "border-[var(--color-ok)] bg-[var(--color-ok)]"
                      : "border-[var(--color-brand-600)] bg-[var(--color-brand-600)]",
                  )}
                >
                  <LuCheck className="size-3" strokeWidth={3} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[var(--color-ink)]">
                    {person.name}
                  </span>
                  <span className="block truncate text-xs text-[var(--color-ink-2)]">
                    {person.station || (isEs ? "Sin estación" : "Unassigned")}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-[var(--radius-sm)] border px-2 py-0_5 text-xs font-semibold",
                    assigned
                      ? "border-[var(--color-line)] text-[var(--color-ink-2)]"
                      : "border-[var(--color-ok)]/30 bg-[var(--color-ok-tint)] text-[var(--color-ok)]",
                  )}
                >
                  {assigned
                    ? isEs
                      ? "Ya lo tiene"
                      : "Already has it"
                    : isEs
                      ? "Lo recibirá"
                      : "Will get it"}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
