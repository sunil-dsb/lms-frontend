"use client";

import * as React from "react";
import type { ReactNode } from "react";
import type { AssignScope } from "./assign-main-modal-view";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AssignMainSettingsStepProps {
  isEs: boolean;
  summaryStrip: ReactNode;
  scope: AssignScope;
  alsoAssignFutureHires: boolean;
  setAlsoAssignFutureHires?: (value: boolean) => void;
  futureLoadFailed: boolean;
  /** The saved setting, when saving would change it. */
  futureChangeFrom: string | null;
  /** People who already have the course and get the new due date. */
  updatedCount: number;
  isRequired: boolean;
  setIsRequired: (required: boolean) => void;
  showRequiredOption: boolean;
  dueAt: string;
  setDueAt: (dueAt: string) => void;
}

export function AssignMainSettingsStep({
  isEs,
  summaryStrip,
  scope,
  alsoAssignFutureHires,
  setAlsoAssignFutureHires,
  futureLoadFailed,
  futureChangeFrom,
  updatedCount,
  isRequired,
  setIsRequired,
  showRequiredOption,
  dueAt,
  setDueAt,
}: AssignMainSettingsStepProps): React.ReactElement {
  return (
    <div className="shrink-0 space-y-3 px-4 py-3 sm:px-6 border-t border-[var(--color-line)] bg-[var(--color-surface)]">
      {summaryStrip}
      {scope === "station" && updatedCount > 0 && (
        <p className="rounded-xl border border-[var(--color-line)] px-3 py-2 text-xs text-[var(--color-ink-2)]">
          {isEs
            ? `${updatedCount} ya lo tienen: conservan su progreso y reciben la nueva fecha límite${showRequiredOption ? " y el ajuste de obligatorio" : ""}.`
            : `${updatedCount} already have it: they keep their progress and get the new due date${showRequiredOption ? " and required setting" : ""}.`}
        </p>
      )}
      {scope !== "people" ? (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--color-line-2)] p-3">
          <input
            type="checkbox"
            checked={alsoAssignFutureHires}
            disabled={futureLoadFailed}
            onChange={(event) =>
              setAlsoAssignFutureHires?.(event.target.checked)
            }
            className="mt-1 size-4 accent-[var(--color-brand-600)]"
          />
          <span>
            <span className="block text-sm font-semibold text-[var(--color-ink)]">
              {isEs
                ? "Asignar también a futuros ingresos"
                : "Also assign to future hires"}
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-[var(--color-ink-2)]">
              {isEs
                ? "Las personas nuevas que coincidan se agregarán automáticamente."
                : "New people who match are added automatically when they join or change role."}
            </span>
            {futureLoadFailed ? (
              <span className="mt-1 block text-xs font-medium text-[var(--color-warn-ink)]">
                {isEs
                  ? "No se pudo cargar este ajuste, así que no cambiará. Cierra y vuelve a abrir para intentarlo de nuevo."
                  : "This setting could not be loaded, so it will not change. Close and open this window to try again."}
              </span>
            ) : futureChangeFrom ? (
              <span className="mt-1 block text-xs font-medium text-[var(--color-warn-ink)]">
                {isEs
                  ? `Ahora: ${futureChangeFrom}. Al guardar se reemplaza por lo que elegiste.`
                  : `On now: ${futureChangeFrom}. Saving replaces it with what you picked.`}
              </span>
            ) : null}
          </span>
        </label>
      ) : (
        <p className="rounded-xl border border-[var(--color-line)] px-3 py-2 text-xs text-[var(--color-ink-2)]">
          {isEs
            ? "Asignación única para las personas seleccionadas."
            : "One-time assignment for the people you select."}
        </p>
      )}

      {showRequiredOption && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--color-line-2)] p-3">
          <input
            type="checkbox"
            checked={isRequired}
            onChange={(event) => setIsRequired(event.target.checked)}
            className="mt-1 size-4 accent-[var(--color-brand-600)]"
          />
          <span>
            <span className="block text-sm font-semibold text-[var(--color-ink)]">
              {isEs ? "Marcar como obligatorio" : "Mark as required"}
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-[var(--color-ink-2)]">
              {isEs
                ? "Verán la etiqueta Obligatorio en este curso."
                : "People will see a Required label on this course."}
            </span>
          </span>
        </label>
      )}

      {/* Due date picker with standard width and quick presets */}
      <div
        className="border-t border-[var(--color-line)]"
        style={{ paddingTop: "8px", marginTop: "8px" }}
      >
        <Label
          htmlFor="main-due-at"
          className="text-xs font-semibold text-[var(--color-ink)]"
          style={{ marginBottom: "4px", display: "block" }}
        >
          {isEs ? "Días para completar" : "Days to complete"}
        </Label>

        <div className="flex flex-wrap items-center" style={{ gap: "10px" }}>
          <Input
            id="main-due-at"
            type="number"
            value={dueAt}
            min={1}
            step={1}
            onChange={(e) => setDueAt(e.target.value)}
            style={{
              width: "100px",
              height: "36px",
              paddingLeft: "10px",
              paddingRight: "10px",
            }}
            className="text-xs border-[var(--color-line-2)] rounded-[var(--radius-md)] bg-[var(--color-surface)] text-[var(--color-ink)]"
          />

          <span className="text-xs text-[var(--color-ink-2)]">
            {isEs
              ? "desde que se asigna a cada empleado"
              : "from each employee’s assignment date"}
          </span>
        </div>
      </div>
    </div>
  );
}
