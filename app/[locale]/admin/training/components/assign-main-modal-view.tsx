"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LuCheck, LuEye, LuLoader, LuTriangleAlert, LuX } from "react-icons/lu";
import type { Procedure } from "@/lib/types";
import type { MockEmployee } from "@/lib/mock-training";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type AssignScope = "everyone" | "station" | "people";

interface AssignMainModalViewProps {
  course: Procedure;
  locale: string;
  scope: AssignScope;
  setScope: (scope: AssignScope) => void;
  selectedStations: Set<string>;
  toggleStation: (station: string) => void;
  availableStations: string[];
  locationsList?: Array<{ id: string; name: string }>;
  selectedLocations?: Set<string>;
  toggleLocation?: (id: string) => void;
  jobsList?: Array<{ id: string; name: string }>;
  selectedJobs?: Set<string>;
  toggleJob?: (id: string) => void;
  dueAt: string;
  setDueAt: (dueAt: string) => void;
  isRequired: boolean;
  setIsRequired: (required: boolean) => void;
  targetEmployeeCount: number;
  existingAssignedCount: number;
  selectedPeopleCount?: number;
  chapterCount: number;
  linkedSopsCount: number;
  hasQuiz: boolean;
  hasMissingQuizQuestions?: boolean;
  missingChapterNumbers?: number[];
  isLoadingData?: boolean;
  canAssign: boolean;
  canManageCourses?: boolean;
  isSubmitting: boolean;
  onOpenPeopleView: () => void;
  onClose: () => void;
  onExecuteAssign: () => void;
  stationEmployeeCounts?: Record<string, number>;
  stationEmployees?: Record<string, MockEmployee[]>;
  allEmployees?: MockEmployee[];
  assignedEmployeeIds?: Set<string>;
  everyoneRoleFilter: "all" | "supervisors";
  setEveryoneRoleFilter: (filter: "all" | "supervisors") => void;
  onSelectAllStations?: () => void;
  onDeselectAllStations?: () => void;
  onEditMissingChapter?: (chapterNumber: number) => void;
  onStartRedirect?: () => void;
}

export function AssignMainModalView({
  course,
  locale,
  scope,
  setScope,
  selectedStations,
  toggleStation,
  availableStations,
  locationsList = [],
  selectedLocations = new Set(),
  toggleLocation,
  jobsList = [],
  selectedJobs = new Set(),
  toggleJob,
  dueAt,
  setDueAt,
  isRequired,
  setIsRequired,
  targetEmployeeCount,
  existingAssignedCount,
  selectedPeopleCount = 0,
  chapterCount,
  linkedSopsCount,
  hasQuiz,
  hasMissingQuizQuestions = false,
  missingChapterNumbers = [],
  isLoadingData = false,
  canAssign,
  canManageCourses = true,
  isSubmitting,
  onOpenPeopleView,
  onClose,
  onExecuteAssign,
  stationEmployeeCounts,
  stationEmployees,
  allEmployees,
  assignedEmployeeIds = new Set(),
  everyoneRoleFilter,
  setEveryoneRoleFilter,
  onSelectAllStations,
  onDeselectAllStations,
  onEditMissingChapter,
  onStartRedirect,
}: AssignMainModalViewProps): React.ReactElement {
  const router = useRouter();
  const tForm = useTranslations("admin.training.form");
  const isEs = locale === "es";
  const title = (isEs ? course.titleEs : course.titleEn) || course.slug;
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  // Filter out any legacy or invalid stations like "Saucier"
  const cleanStations = availableStations.filter(
    (st) => st.toLowerCase() !== "saucier",
  );

  return (
    <div className="relative flex flex-col h-full justify-between">
      {/* Subtle blur overlay that disables clicks while redirecting */}
      {isRedirecting &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] backdrop-blur-[2px] bg-black/5 cursor-wait select-none pointer-events-auto" />,
          document.body,
        )}

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <h2 className="font-[family-name:var(--font-ui)] text-base sm:text-lg md:text-xl font-bold tracking-tight text-[var(--color-ink)] leading-snug break-words">
              {isEs ? `Asignar ${title}` : `Assign ${title}`}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-ink-2)] leading-relaxed">
              {isEs
                ? "Los empleados lo ven en cuanto se asigna. Puedes seguir editándolo después."
                : "Employees see it as soon as you assign it. You can keep editing afterwards."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 sm:p-2 text-[var(--color-ink-3)] hover:bg-[var(--color-wash)] hover:text-[var(--color-ink)] transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <LuX className="text-lg sm:text-xl" />
          </button>
        </div>

        {/* Quick check clean list */}
        <div className="space-y-2 pt-1">
          <p className="text-sm font-semibold text-[var(--color-ink)]">
            {isEs ? "Revisión rápida" : "Quick check"}
          </p>

          {isLoadingData ? (
            <div className="space-y-3 py-1">
              <div className="flex items-center gap-3 text-sm text-[var(--color-ink-2)]">
                <LuLoader className="animate-spin text-sm text-[var(--color-brand-600)] shrink-0" />
                <span>
                  {isEs
                    ? "Verificando capítulos y preguntas..."
                    : "Checking chapters & questions..."}
                </span>
              </div>
              <div className="h-4 w-44 rounded-md bg-[var(--color-wash)] animate-pulse" />
            </div>
          ) : (
            <>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-3 text-[var(--color-ink)]">
                  <LuCheck
                    aria-hidden="true"
                    size={18}
                    className="mr-1 shrink-0 text-[var(--color-ok)]"
                    style={{ strokeWidth: 3 }}
                  />
                  <span>
                    {chapterCount}{" "}
                    {chapterCount === 1
                      ? isEs
                        ? "capítulo"
                        : "chapter"
                      : isEs
                        ? "capítulos"
                        : "chapters"}
                    {linkedSopsCount > 0
                      ? `, ${linkedSopsCount} ${
                          isEs ? "SOPs vinculados" : "procedures linked"
                        }`
                      : ""}
                  </span>
                </li>

                {hasQuiz && !hasMissingQuizQuestions && (
                  <li className="flex items-center gap-3 text-[var(--color-ink)]">
                    <LuCheck
                      aria-hidden="true"
                      size={18}
                      className="mr-1 shrink-0 text-[var(--color-ok)]"
                      style={{ strokeWidth: 3 }}
                    />
                    <span>
                      {chapterCount === 1
                        ? isEs
                          ? "Cuestionario incluido"
                          : "Quiz included"
                        : isEs
                          ? "Cuestionario de prueba incluido"
                          : "Chapters have a quiz"}
                    </span>
                  </li>
                )}
              </ul>

              {hasMissingQuizQuestions && (
                <div className="mt-2 rounded-2xl border border-[var(--color-warn-tint-2)] bg-[var(--color-warn-tint)] p-4 sm:p-5 space-y-1 shadow-xs">
                  <div className="flex items-start gap-3">
                    <LuTriangleAlert className="w-5 h-5 text-[var(--color-warn)] shrink-0 mt-0.5" />
                    <div className="space-y-1 flex-1">
                      <h4 className="text-sm font-bold text-[var(--color-warn-ink)]">
                        {isEs
                          ? "Se requiere al menos una pregunta por capítulo"
                          : "At least one quiz question required per chapter"}
                      </h4>
                      <p className="text-xs text-[var(--color-warn-ink)] leading-relaxed">
                        {isEs
                          ? `No puedes asignar este curso porque ${
                              missingChapterNumbers.length === 1
                                ? `el capítulo ${missingChapterNumbers[0]} no tiene`
                                : `los capítulos ${missingChapterNumbers.join(", ")} no tienen`
                            } preguntas de cuestionario. Agrega al menos una pregunta por capítulo para poder verificar el progreso del empleado.`
                          : `Cannot assign course: ${
                              missingChapterNumbers.length === 1
                                ? `Chapter ${missingChapterNumbers[0]} does not have`
                                : `Chapters ${missingChapterNumbers.join(", ")} do not have`
                            } any quiz questions. Every chapter must have at least one question to track employee progress.`}
                      </p>
                    </div>
                  </div>
                  {canManageCourses ? (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        disabled={isRedirecting}
                        onClick={() => {
                          setIsRedirecting(true);
                          if (onStartRedirect) {
                            onStartRedirect();
                          }
                          if (onEditMissingChapter) {
                            const targetNum = missingChapterNumbers[0] || 1;
                            onEditMissingChapter(targetNum);
                          } else {
                            const targetUrl = `/${locale}/admin/training/${course.id}/edit?chapter=${missingChapterNumbers[0] || 1}&tab=quiz`;
                            window.location.href = targetUrl;
                          }
                        }}
                        className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-brand-600)] hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isRedirecting && (
                          <LuLoader className="size-3.5 animate-spin" />
                        )}
                        <span>
                          {isEs
                            ? "Agregar preguntas de evaluación →"
                            : "Add quiz questions →"}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="pt-1">
                      <p className="text-xs italic text-[var(--color-warn-ink)]/80">
                        {isEs
                          ? "Comunícate con un administrador o gerente para agregar preguntas de cuestionario a este curso antes de asignarlo."
                          : "Contact an admin or manager to add quiz questions to this course before it can be assigned."}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Assign to: Tabs [Everyone] [By station] [People] */}
        <div className="space-y-3 pt-1">
          <Label className="text-sm font-semibold text-[var(--color-ink)]">
            {isEs ? "Asignar a" : "Assign to"}
          </Label>

          {/* 3 Pill Tabs */}
          <div className="flex rounded-full bg-[var(--color-wash)] p-1 border border-[var(--color-line)] gap-1">
            <button
              type="button"
              onClick={() => setScope("everyone")}
              className={cn(
                "flex-1 py-1.5 sm:py-2 px-1 text-xs sm:text-sm font-medium rounded-full transition-all duration-150 text-center cursor-pointer truncate",
                scope === "everyone"
                  ? "bg-[var(--color-brand-600)] text-white shadow-xs font-semibold"
                  : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
              )}
            >
              {isEs ? "Todos" : "Everyone"}
            </button>

            <button
              type="button"
              onClick={() => setScope("station")}
              className={cn(
                "flex-1 py-1.5 sm:py-2 px-1 text-xs sm:text-sm font-medium rounded-full transition-all duration-150 text-center cursor-pointer truncate",
                scope === "station"
                  ? "bg-[var(--color-brand-600)] text-white shadow-xs font-semibold"
                  : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
              )}
            >
              {isEs ? "Por rol y estación" : "By role & station"}
            </button>

            <button
              type="button"
              onClick={onOpenPeopleView}
              className={cn(
                "flex-1 py-1.5 sm:py-2 px-1 text-xs sm:text-sm font-medium rounded-full transition-all duration-150 text-center cursor-pointer truncate",
                scope === "people"
                  ? "bg-[var(--color-brand-600)] text-white shadow-xs font-semibold"
                  : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
              )}
            >
              {isEs ? "Personas" : "People"}
            </button>
          </div>

          <p className="text-xs text-[var(--color-ink-2)]">
            {isEs
              ? `Asignados: ${existingAssignedCount}. Por asignar: ${targetEmployeeCount}.`
              : `Already assigned: ${existingAssignedCount}. This assignment will add: ${targetEmployeeCount}.`}
          </p>

          {/* Multi-rule cards when "By rules & station" is active */}
          {scope === "station" ? (
            <div className="space-y-3 pt-2 animate-in fade-in duration-150">
              {/* Location Rule Filter */}
              {locationsList.length > 0 && (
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
                            selectedLocations.forEach((id) =>
                              toggleLocation(id),
                            );
                          }
                        }}
                        className={cn(
                          "inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border transition-all cursor-pointer select-none",
                          selectedLocations.size === 0
                            ? "bg-[var(--color-brand-600)] text-white border-[var(--color-brand-600)] font-semibold shadow-xs"
                            : "bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-line)] hover:border-[var(--color-ink-2)]",
                        )}
                      >
                        {isEs ? "Todas las ubicaciones" : "All locations"}
                      </button>
                    )}
                    {locationsList.map((loc) => {
                      const isSel =
                        locationsList.length === 1 ||
                        selectedLocations.has(loc.id);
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
                              ? "bg-[var(--color-brand-600)] text-white border-[var(--color-brand-600)] font-semibold shadow-xs"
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
                      {isEs
                        ? "Puestos / Roles (opcional)"
                        : "Job roles (optional)"}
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
                              ? "bg-[var(--color-brand-600)] text-white border-[var(--color-brand-600)] font-semibold shadow-xs"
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
                className="grid grid-cols-1 sm:grid-cols-2 max-h-[200px] overflow-y-auto p-1"
                style={{ gap: "10px" }}
              >
                {cleanStations.map((st) => {
                  const isSelected = selectedStations.has(st);
                  const assignableCount = stationEmployeeCounts?.[st] ?? 0;
                  const totalCount = stationEmployees?.[st]?.length ?? 0;
                  const assignedCount = totalCount - assignableCount;
                  const isFullyAssigned =
                    totalCount > 0 && assignableCount === 0;
                  const isPartiallyAssigned =
                    assignedCount > 0 && assignableCount > 0;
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
                              {isEs
                                ? `${totalCount} ya asignado${totalCount === 1 ? "" : "s"}`
                                : `${totalCount} already assigned`}
                            </p>
                          </div>
                        </div>

                        {checked ? (
                          <span
                            style={{ padding: "3px 8px" }}
                            className="mr-1 text-xs font-bold rounded-full shrink-0 border bg-[var(--color-ok-tint)] text-[var(--color-ok)] border-[var(--color-ok)]/30"
                          >
                            {isEs ? "Asignado" : "Assigned"}
                          </span>
                        ) : null}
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
                          {isPartiallyAssigned ? (
                            <p className="text-xs text-[var(--color-ink-3)]">
                              {isEs
                                ? `${assignedCount} ya asignado${assignedCount === 1 ? "" : "s"}`
                                : `${assignedCount} already assigned`}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {/* Clean count badge */}
                      <span
                        style={{ padding: "3px 8px" }}
                        className={cn(
                          "mr-1 text-xs font-semibold rounded-full shrink-0 border transition-colors",
                          isSelected
                            ? "bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] border-[var(--color-brand-600)]/30 font-bold"
                            : "bg-[var(--color-wash)] text-[var(--color-ink-2)] border-[var(--color-line)]",
                        )}
                      >
                        {assignableCount}{" "}
                        {assignableCount === 1
                          ? isEs
                            ? "emp."
                            : "emp"
                          : isEs
                            ? "emps."
                            : "emps"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : scope === "everyone" ? (
            <div className="mt-2 space-y-3 animate-in fade-in duration-150">
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-wash)]/40 p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {isEs
                      ? "Asignar a todos los empleados"
                      : "Assign to all employees"}
                  </p>
                  <p className="text-xs text-[var(--color-ink-2)]">
                    {isLoadingData
                      ? isEs
                        ? "Cargando empleados disponibles..."
                        : "Loading available employees..."
                      : isEs
                        ? `Todos los empleados activos y pendientes recibir�n este curso.`
                        : `Everyone without an existing assignment will be added.`}
                  </p>
                </div>
                <span
                  style={{ padding: "6px 14px" }}
                  className="text-sm font-bold text-[var(--color-brand-700)] bg-[var(--color-brand-tint)] rounded-full border border-[var(--color-brand-600)]/20 shrink-0"
                >
                  {isLoadingData ? (
                    <LuLoader className="animate-spin text-sm" />
                  ) : (
                    `${targetEmployeeCount} ${isEs ? "por asignar" : "to add"}`
                  )}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(["all", "supervisors"] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setEveryoneRoleFilter(filter)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      everyoneRoleFilter === filter
                        ? "border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white font-semibold"
                        : "border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:bg-[var(--color-wash)]",
                    )}
                  >
                    {filter === "all"
                      ? isEs
                        ? "Todos"
                        : "Everyone"
                      : isEs
                        ? "Supervisores"
                        : "Supervisors"}
                  </button>
                ))}
              </div>
              <div className="max-h-[185px] overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] divide-y divide-[var(--color-line)]">
                {(allEmployees ?? [])
                  .filter(
                    (employee) =>
                      employee.role !== "manager" &&
                      (everyoneRoleFilter === "all" ||
                        employee.role === "supervisor"),
                  )
                  .map((employee) => {
                    const assigned = assignedEmployeeIds.has(employee.id);
                    return (
                      <div
                        key={employee.id}
                        className={cn(
                          "flex items-center gap-3 px-4 py-2.5",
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
                            {employee.station ||
                              (isEs ? "Sin estaci�n" : "Unassigned")}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full border px-2 py-1 text-xs font-semibold",
                            assigned
                              ? "border-[var(--color-line)] text-[var(--color-ink-3)]"
                              : employee.status === "pending"
                                ? "border-[var(--color-warn)]/30 bg-[var(--color-warn-tint)] text-[var(--color-warn-ink)]"
                                : "border-[var(--color-ok)]/30 bg-[var(--color-ok-tint)] text-[var(--color-ok)]",
                          )}
                        >
                          {assigned
                            ? isEs
                              ? "Asignado"
                              : "Assigned"
                            : employee.status === "pending"
                              ? isEs
                                ? "Pendiente"
                                : "Pending"
                              : isEs
                                ? "Activo"
                                : "Active"}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : scope === "people" ? (
            <div className="mt-2 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-wash)]/40 p-4 flex items-center justify-between gap-4 animate-in fade-in duration-150">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--color-ink)]">
                  {isEs ? "Asignación individual" : "Assign to specific people"}
                </p>
                <p className="text-xs text-[var(--color-ink-2)]">
                  {selectedPeopleCount && selectedPeopleCount > 0
                    ? isEs
                      ? `${selectedPeopleCount} ${selectedPeopleCount === 1 ? "persona seleccionada" : "personas seleccionadas"}.`
                      : `${selectedPeopleCount} ${selectedPeopleCount === 1 ? "person" : "people"} selected.`
                    : isEs
                      ? "Selecciona empleados específicos para este curso."
                      : "Select specific employees to assign this course."}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPeopleView}
                style={{ padding: "6px 14px" }}
                className="text-xs font-semibold rounded-full border border-[var(--color-brand-600)] text-[var(--color-brand-700)] bg-[var(--color-brand-tint)] hover:bg-[var(--color-brand-tint-2)] cursor-pointer transition-colors shrink-0"
              >
                {selectedPeopleCount && selectedPeopleCount > 0
                  ? isEs
                    ? "Editar selección"
                    : "Edit selection"
                  : isEs
                    ? "Seleccionar personas"
                    : "Select people"}
              </button>
            </div>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--color-line-2)] p-3">
          <input
            type="checkbox"
            checked={isRequired}
            onChange={(event) => setIsRequired(event.target.checked)}
            className="mt-1 size-4 accent-[var(--color-brand-600)]"
          />
          <span>
            <span className="block text-sm font-semibold text-[var(--color-ink)]">
              {isEs ? "Capacitacion obligatoria" : "Required training"}
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-[var(--color-ink-2)]">
              {isEs
                ? "Estos empleados deben completar el curso antes de abrir otros cursos o procedimientos."
                : "These employees must complete this course before opening other courses or procedures."}
            </span>
          </span>
        </label>

        {/* Due date picker with standard width and quick presets */}
        <div
          className="border-t border-[var(--color-line)]"
          style={{ paddingTop: "14px", marginTop: "14px" }}
        >
          <Label
            htmlFor="main-due-at"
            className="text-xs font-semibold text-[var(--color-ink)]"
            style={{ marginBottom: "8px", display: "block" }}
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

      {/* Pinned Footer Actions */}
      <div className="shrink-0 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 border-t border-[var(--color-line)] bg-[var(--color-wash)]/80 px-3 sm:px-6 py-2.5 sm:py-3.5 rounded-b-[var(--radius-xl)]">
        <Button
          type="button"
          variant="surface"
          size="sm"
          onClick={() => router.push(`/${locale}/admin/training/${course.id}`)}
          className="text-xs font-medium bg-[var(--color-surface)] border border-[var(--color-line)] rounded-full px-3 py-1.5 sm:px-4 sm:py-2 shadow-2xs hover:bg-[var(--color-wash)] cursor-pointer justify-center"
        >
          <LuEye className="mr-1.5 text-sm" />
          {isEs ? "Vista previa" : "Preview as employee"}
        </Button>

        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-xs sm:text-sm text-[var(--color-ink-2)] hover:text-[var(--color-ink)] cursor-pointer px-2.5 sm:px-3"
          >
            {tForm("cancel")}
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!canAssign}
            onClick={onExecuteAssign}
            title={
              hasMissingQuizQuestions
                ? isEs
                  ? "Agrega preguntas a cada capítulo para poder asignar el curso"
                  : "Add quiz questions to each chapter to assign this course"
                : undefined
            }
            className="text-xs sm:text-sm font-semibold px-4 sm:px-5 py-1.5 sm:py-2 rounded-full shadow-xs cursor-pointer flex-1 sm:flex-none justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting
              ? isEs
                ? "Asignando..."
                : "Assigning..."
              : isLoadingData
                ? isEs
                  ? "Cargando..."
                  : "Loading..."
                : hasMissingQuizQuestions
                  ? isEs
                    ? "Preguntas requeridas"
                    : "Questions required"
                  : isEs
                    ? "Asignar curso"
                    : "Assign course"}
          </Button>
        </div>
      </div>
    </div>
  );
}
