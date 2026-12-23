"use client";

import * as React from "react";
import { LuCheck, LuLoader, LuSearch, LuX } from "react-icons/lu";
import type { MockEmployee } from "@/lib/mock-training";
import { cn } from "@/lib/utils";

interface AssignPeopleTabContentProps {
  people: MockEmployee[];
  assignedEmployeeIds: Set<string>;
  selectedPeopleIds: Set<string>;
  togglePerson: (id: string) => void;
  onSelectAllVisible: () => void;
  peopleSearch: string;
  setPeopleSearch: (search: string) => void;
  stationFilter: string;
  setStationFilter: (station: string) => void;
  availableStations: string[];
  isLoading: boolean;
  locale: string;
  onUnassignPerson?: (employeeId: string, name?: string) => void;
  unassigningEmployeeId?: string | null;
}

export function AssignPeopleTabContent({
  people,
  assignedEmployeeIds,
  selectedPeopleIds,
  togglePerson,
  onSelectAllVisible,
  peopleSearch,
  setPeopleSearch,
  stationFilter,
  setStationFilter,
  availableStations,
  isLoading,
  locale,
  onUnassignPerson,
  unassigningEmployeeId,
}: AssignPeopleTabContentProps): React.ReactElement {
  const isEs = locale === "es";
  const available = people.filter(
    (person) => !assignedEmployeeIds.has(person.id),
  );
  const allVisibleSelected =
    available.length > 0 &&
    available.every((person) => selectedPeopleIds.has(person.id));

  return (
    <div className="space-y-3">
      <div className="relative">
        <LuSearch
          aria-hidden="true"
          className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-3)]"
        />
        <input
          type="search"
          value={peopleSearch}
          onChange={(event) => setPeopleSearch(event.target.value)}
          placeholder={
            isEs ? "Buscar por nombre o estación" : "Search by name or station"
          }
          className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-surface)] pl-10 pr-10 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-3)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-600)]/30"
        />
        {peopleSearch && (
          <button
            type="button"
            onClick={() => setPeopleSearch("")}
            aria-label={isEs ? "Borrar búsqueda" : "Clear search"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-3)] hover:text-[var(--color-ink)]"
          >
            <LuX className="size-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          "all",
          ...availableStations.filter(
            (station) => station.toLowerCase() !== "saucier",
          ),
        ].map((station) => {
          const selected = stationFilter === station;
          return (
            <button
              key={station}
              type="button"
              onClick={() => setStationFilter(station)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs transition-colors",
                selected
                  ? "border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white"
                  : "border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:bg-[var(--color-wash)]",
              )}
            >
              {station === "all" ? (isEs ? "Todos" : "All") : station}
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)]">
        <div className="flex items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-wash)] px-3 py-2 text-xs text-[var(--color-ink-2)]">
          <span>
            {isEs
              ? `Personas (${people.length})`
              : `Pick people (${people.length})`}
          </span>
          {available.length > 0 && (
            <button
              type="button"
              onClick={onSelectAllVisible}
              className="font-semibold text-[var(--color-brand-600)] hover:underline"
            >
              {allVisibleSelected
                ? isEs
                  ? "Quitar selección"
                  : "Deselect all"
                : isEs
                  ? `Seleccionar todos ${available.length}`
                  : `Select all ${available.length}`}
            </button>
          )}
        </div>
        <div className="max-h-[260px] overflow-y-auto divide-y divide-[var(--color-line)]">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-[var(--color-ink-2)]">
              <LuLoader className="size-4 animate-spin" />
              {isEs ? "Cargando personas..." : "Loading people..."}
            </div>
          ) : people.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[var(--color-ink-3)]">
              {isEs
                ? "No hay personas que coincidan con estos filtros."
                : "No people match these filters."}
            </p>
          ) : (
            people.map((person) => {
              const assigned = assignedEmployeeIds.has(person.id);
              const selected = selectedPeopleIds.has(person.id);
              const rowContent = (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-flex size-5 shrink-0 items-center justify-center rounded-md border",
                      assigned || selected
                        ? "border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white"
                        : "border-[var(--color-line-3)]",
                    )}
                  >
                    {(assigned || selected) && (
                      <LuCheck className="size-3" strokeWidth={3} />
                    )}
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
                        : selected
                          ? "border-[var(--color-ok)]/30 bg-[var(--color-ok-tint)] text-[var(--color-ok)]"
                          : "border-[var(--color-line)] text-[var(--color-ink-3)]",
                    )}
                  >
                    {assigned
                      ? isEs
                        ? "Ya lo tiene"
                        : "Already has it"
                      : selected
                        ? isEs
                          ? "Lo recibirá"
                          : "Will get it"
                        : isEs
                          ? "Aún no asignado"
                          : "Not assigned yet"}
                  </span>
                </>
              );
              return assigned ? (
                <div
                  key={person.id}
                  className="flex items-center gap-3 px-3 py-2"
                >
                  {rowContent}
                  {onUnassignPerson && (
                    <button
                      type="button"
                      disabled={unassigningEmployeeId === person.id}
                      onClick={() => onUnassignPerson(person.id, person.name)}
                      className="shrink-0 text-xs font-semibold text-[var(--color-danger)] hover:underline disabled:opacity-50"
                    >
                      {isEs ? "Quitar" : "Unassign"}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => togglePerson(person.id)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-[var(--color-wash)]",
                    selected && "bg-[var(--color-brand-tint)]/40",
                  )}
                >
                  {rowContent}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
