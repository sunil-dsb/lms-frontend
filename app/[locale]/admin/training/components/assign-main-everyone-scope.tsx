"use client";

import * as React from "react";
import { LuCheck } from "react-icons/lu";
import type { MockEmployee } from "@/lib/mock-training";
import { cn } from "@/lib/utils";

interface AssignMainEveryoneScopeProps {
  isEs: boolean;
  showLocationFilter: boolean;
  locationsList: Array<{ id: string; name: string }>;
  selectedLocations: Set<string>;
  toggleLocation?: (id: string) => void;
  showEveryoneRoleFilter: boolean;
  everyoneRoleFilter: "all" | "supervisors";
  setEveryoneRoleFilter: (filter: "all" | "supervisors") => void;
  allEmployees?: MockEmployee[];
  assignedEmployeeIds: Set<string>;
}

export function AssignMainEveryoneScope({
  isEs,
  showLocationFilter,
  locationsList,
  selectedLocations,
  toggleLocation,
  showEveryoneRoleFilter,
  everyoneRoleFilter,
  setEveryoneRoleFilter,
  allEmployees,
  assignedEmployeeIds,
}: AssignMainEveryoneScopeProps): React.ReactElement {
  return (
    <div className="mt-2 flex min-h-0 flex-1 flex-col gap-3 animate-in fade-in duration-150">
      {/* The count lives in the summary above; no second "to add" card. */}
      {showLocationFilter && locationsList.length > 1 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--color-ink-2)]">
            {isEs ? "¿Dónde trabajan?" : "Where do they work?"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                selectedLocations?.forEach((id) => toggleLocation?.(id));
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                !selectedLocations || selectedLocations.size === 0
                  ? "border-[var(--color-brand-600)]/30 bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] font-semibold"
                  : "border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:bg-[var(--color-wash)]",
              )}
            >
              {isEs ? "Todas las ubicaciones" : "All locations"}
            </button>
            {locationsList.map((loc) => {
              const active = selectedLocations?.has(loc.id) ?? false;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => toggleLocation?.(loc.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-[var(--color-brand-600)]/30 bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] font-semibold"
                      : "border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:bg-[var(--color-wash)]",
                  )}
                >
                  {loc.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {showEveryoneRoleFilter && (
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "supervisors"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setEveryoneRoleFilter(filter)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                everyoneRoleFilter === filter
                  ? "border-[var(--color-brand-600)]/30 bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] font-semibold"
                  : "border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:bg-[var(--color-wash)]",
              )}
            >
              {filter === "all"
                ? isEs
                  ? "Todos los empleados"
                  : "All employees"
                : isEs
                  ? "Supervisores"
                  : "Supervisors"}
            </button>
          ))}
        </div>
      )}
      <div className="min-h-[150px] flex-1 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] divide-y divide-[var(--color-line)]">
        {(allEmployees ?? [])
          .filter(
            (employee) =>
              employee.role !== "manager" &&
              (everyoneRoleFilter === "all" ||
                employee.role === "supervisor") &&
              (!selectedLocations ||
                selectedLocations.size === 0 ||
                (employee.locationId
                  ? selectedLocations.has(employee.locationId)
                  : false)),
          )
          .map((employee) => {
            const assigned = assignedEmployeeIds.has(employee.id);
            return (
              <div
                key={employee.id}
                className={cn(
                  "flex items-center gap-3 px-4 py-2",
                  assigned && "bg-[var(--color-wash)]/50",
                )}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex size-5 shrink-0 items-center justify-center rounded-md border border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-[var(--color-white)] transition-all duration-150"
                >
                  <LuCheck
                    style={{ strokeWidth: 3 }}
                    className="text-xs opacity-100"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
                    {employee.name}
                  </p>
                  <p className="truncate text-xs text-[var(--color-ink-2)]">
                    {employee.station || (isEs ? "Sin estación" : "Unassigned")}
                  </p>
                </div>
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
          })}
      </div>
    </div>
  );
}
