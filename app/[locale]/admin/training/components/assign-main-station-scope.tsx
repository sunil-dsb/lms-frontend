"use client";

import * as React from "react";
import { LuCheck } from "react-icons/lu";
import type { MockEmployee } from "@/lib/mock-training";
import { cn } from "@/lib/utils";
import { AssignTargetPeopleList } from "./assign-target-people-list";

interface AssignMainStationScopeProps {
  isEs: boolean;
  showLocationFilter: boolean;
  locationsList: Array<{ id: string; name: string }>;
  selectedLocations: Set<string>;
  toggleLocation?: (id: string) => void;
  jobsList: Array<{ id: string; name: string }>;
  selectedJobs: Set<string>;
  toggleJob?: (id: string) => void;
  cleanStations: string[];
  selectedStations: Set<string>;
  toggleStation: (station: string) => void;
  onSelectAllStations?: () => void;
  onDeselectAllStations?: () => void;
  stationEmployeeCounts?: Record<string, number>;
  stationEmployees?: Record<string, MockEmployee[]>;
  allEmployees?: MockEmployee[];
  assignedEmployeeIds: Set<string>;
  isFilteringPeople: boolean;
  locale: string;
}

export function AssignMainStationScope({
  isEs,
  showLocationFilter,
  locationsList,
  selectedLocations,
  toggleLocation,
  jobsList,
  selectedJobs,
  toggleJob,
  cleanStations,
  selectedStations,
  toggleStation,
  onSelectAllStations,
  onDeselectAllStations,
  stationEmployeeCounts,
  stationEmployees,
  allEmployees,
  assignedEmployeeIds,
  isFilteringPeople,
  locale,
}: AssignMainStationScopeProps): React.ReactElement {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 pt-2 animate-in fade-in duration-150">
      {/* Location Rule Filter */}
      {showLocationFilter && locationsList.length > 0 && (
        <div className="space-y-2 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-subtle)] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-2)]">
              {isEs ? "Ubicación" : "Location"}
            </span>
            <span className="text-xs text-[var(--color-ink-3)]">
              {locationsList.length === 1
                ? isEs
                  ? "Ubicación predeterminada"
                  : "Default location"
                : selectedLocations.size === 0
                  ? isEs
                    ? "Aplica a todas las ubicaciones"
                    : "Applies to all locations"
                  : `${selectedLocations.size} ${isEs ? "seleccionadas" : "selected"}`}
            </span>
          </div>
          <div className="flex flex-wrap pt-1" style={{ gap: "8px" }}>
            {locationsList.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  if (toggleLocation && selectedLocations.size > 0) {
                    selectedLocations.forEach((id) => toggleLocation(id));
                  }
                }}
                className={cn(
                  "inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border transition-all cursor-pointer select-none",
                  selectedLocations.size === 0
                    ? "bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] border-[var(--color-brand-600)]/30 font-semibold"
                    : "bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-line)] hover:border-[var(--color-ink-2)]",
                )}
              >
                {isEs ? "Todas las ubicaciones" : "All locations"}
              </button>
            )}
            {locationsList.map((loc) => {
              const isSel =
                locationsList.length === 1 || selectedLocations.has(loc.id);
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    if (locationsList.length > 1) {
                      toggleLocation?.(loc.id);
                    }
                  }}
                  className={cn(
                    "inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border transition-all select-none",
                    locationsList.length > 1
                      ? "cursor-pointer"
                      : "cursor-default",
                    isSel
                      ? "bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] border-[var(--color-brand-600)]/30 font-semibold"
                      : "bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-line)] hover:border-[var(--color-ink-2)]",
                  )}
                >
                  {loc.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Job Role Rule Filter */}
      {jobsList.length > 0 && (
        <div className="space-y-2 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-subtle)] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-2)]">
              {isEs ? "Puestos / Roles (opcional)" : "Job roles (optional)"}
            </span>
            <span className="text-xs text-[var(--color-ink-3)]">
              {selectedJobs.size === 0
                ? isEs
                  ? "Cualquier puesto"
                  : "Any job role"
                : `${selectedJobs.size} ${isEs ? "seleccionados" : "selected"}`}
            </span>
          </div>
          <div className="flex flex-wrap pt-1" style={{ gap: "8px" }}>
            {jobsList.map((job) => {
              const isSel = selectedJobs.has(job.id);
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => toggleJob?.(job.id)}
                  className={cn(
                    "inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border transition-all cursor-pointer select-none",
                    isSel
                      ? "bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] border-[var(--color-brand-600)]/30 font-semibold"
                      : "bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-line)] hover:border-[var(--color-ink-2)]",
                  )}
                >
                  {job.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Header with Quick Action */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-2)]">
          {isEs ? "Estaciones disponibles" : "Available stations"}
        </span>

        {cleanStations.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              const allSelected = cleanStations.every((st) =>
                selectedStations.has(st),
              );
              if (allSelected) {
                onDeselectAllStations?.();
              } else {
                onSelectAllStations?.();
              }
            }}
            className="text-xs font-semibold text-[var(--color-brand-600)] hover:underline cursor-pointer"
          >
            {cleanStations.every((st) => selectedStations.has(st))
              ? isEs
                ? "Deseleccionar todas"
                : "Deselect all"
              : isEs
                ? `Seleccionar todas (${cleanStations.length})`
                : `Select all (${cleanStations.length})`}
          </button>
        ) : null}
      </div>

      {/* Station Cards Grid */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 max-h-[220px] overflow-y-auto p-1"
        style={{ gap: "10px" }}
      >
        {cleanStations.map((st) => {
          const isSelected = selectedStations.has(st);
          const assignableCount = stationEmployeeCounts?.[st] ?? 0;
          const totalCount = stationEmployees?.[st]?.length ?? 0;
          const isFullyAssigned = totalCount > 0 && assignableCount === 0;
          const displayName = st.charAt(0).toUpperCase() + st.slice(1);

          if (isFullyAssigned) {
            const checked = selectedStations.has(st);
            return (
              <button
                key={st}
                type="button"
                onClick={() => toggleStation(st)}
                style={{ padding: "8px 12px" }}
                className={`flex items-center justify-between rounded-[var(--radius-lg)] border text-left transition-all duration-150 cursor-pointer ${
                  checked
                    ? "border-[var(--color-ok)]/40 bg-[var(--color-ok-tint)]/25 hover:border-[var(--color-ok)]"
                    : "border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-line-2)]"
                }`}
                title={
                  isEs
                    ? "Haz clic para seleccionar o quitar esta estación"
                    : "Click to select or unselect this station"
                }
              >
                <div
                  className="flex items-center gap-3 min-w-0"
                  style={{ gap: "10px" }}
                >
                  <div
                    className={`size-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                      checked
                        ? "bg-[var(--color-ok)] border-[var(--color-ok)] text-white shadow-2xs"
                        : "border-[var(--color-line-2)] bg-[var(--color-surface)]"
                    }`}
                  >
                    {checked ? (
                      <LuCheck
                        className="text-xs stroke-[3] text-white"
                        style={{ strokeWidth: 3 }}
                      />
                    ) : null}
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--color-ink)] truncate leading-snug">
                      {displayName}
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        checked
                          ? "text-[var(--color-ok)]"
                          : "text-[var(--color-ink-3)]"
                      }`}
                    >
                      {totalCount === 0
                        ? isEs
                          ? "0 personas"
                          : "0 people"
                        : assignableCount === 0
                          ? isEs
                            ? `${totalCount} personas, todos lo tienen`
                            : `${totalCount} people, all have it`
                          : isEs
                            ? `${totalCount} personas, ${assignableCount} nuevas`
                            : `${totalCount} people, ${assignableCount} new`}
                    </p>
                  </div>
                </div>
              </button>
            );
          }

          return (
            <button
              key={st}
              type="button"
              onClick={() => toggleStation(st)}
              style={{ padding: "8px 12px" }}
              className={cn(
                "flex items-center justify-between rounded-[var(--radius-lg)] border text-left transition-all duration-150 cursor-pointer group",
                isSelected
                  ? "border-[var(--color-brand-600)] bg-[var(--color-brand-tint)]/40 shadow-2xs ring-1 ring-[var(--color-brand-600)]/20"
                  : "border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-line-3)] hover:bg-[var(--color-wash)]/60",
              )}
            >
              <div
                className="flex items-center gap-3 min-w-0"
                style={{ gap: "10px" }}
              >
                {/* Checkbox icon */}
                <div
                  className={cn(
                    "size-5 rounded-md flex items-center justify-center shrink-0 border transition-all duration-150",
                    isSelected
                      ? "bg-[var(--color-brand-600)] border-[var(--color-brand-600)] text-white"
                      : "border-[var(--color-line-3)] bg-[var(--color-surface)] group-hover:border-[var(--color-ink-3)]",
                  )}
                >
                  <LuCheck
                    className={cn(
                      "text-xs transition-opacity",
                      isSelected ? "opacity-100" : "opacity-0",
                    )}
                    style={{ strokeWidth: 3 }}
                  />
                </div>

                {/* Station Name */}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--color-ink)] truncate leading-snug">
                    {displayName}
                  </p>
                  <p className="text-xs text-[var(--color-ink-3)]">
                    {totalCount === 0
                      ? isEs
                        ? "0 personas"
                        : "0 people"
                      : assignableCount === 0
                        ? isEs
                          ? `${totalCount} personas, todos lo tienen`
                          : `${totalCount} people, all have it`
                        : isEs
                          ? `${totalCount} personas, ${assignableCount} nuevas`
                          : `${totalCount} people, ${assignableCount} new`}
                  </p>
                </div>
              </div>

              <span className="text-xs text-[var(--color-ink-2)]">
                {totalCount === 0
                  ? isEs
                    ? "0 personas"
                    : "0 people"
                  : assignableCount === 0
                    ? isEs
                      ? `${totalCount} personas, todos lo tienen`
                      : `${totalCount} people, all have it`
                    : isEs
                      ? `${totalCount} personas, ${assignableCount} nuevas`
                      : `${totalCount} people, ${assignableCount} new`}
              </span>
            </button>
          );
        })}
      </div>
      <AssignTargetPeopleList
        people={allEmployees ?? []}
        assignedEmployeeIds={assignedEmployeeIds}
        isLoading={isFilteringPeople}
        locale={locale}
      />
    </div>
  );
}
