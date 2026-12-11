"use client";

import * as React from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { LuCheck, LuLoader, LuTriangleAlert, LuX } from "react-icons/lu";
import type { Procedure } from "@/lib/types";
import type { MockEmployee } from "@/lib/mock-training";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { AssignTargetPeopleList } from "./assign-target-people-list";
import { useMe } from "@/services/auth/hooks";
import { isSuperAdmin, isSupervisor } from "@/lib/rbac";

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
  alsoAssignFutureHires?: boolean;
  setAlsoAssignFutureHires?: (value: boolean) => void;
  targetEmployeeCount: number;
  matchedAssignedCount?: number;
  peopleContent?: ReactNode;
  isFilteringPeople?: boolean;
  selectedPeopleCount?: number;
  chapterCount: number;
  linkedSopsCount: number;
  hasQuiz: boolean;
  hasMissingQuizQuestions?: boolean;
  missingChapterNumbers?: number[];
  isLoadingData?: boolean;
  isOpen: boolean;
  canContinue: boolean;
  canAssign: boolean;
  canManageCourses?: boolean;
  isSubmitting: boolean;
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
  alsoAssignFutureHires = false,
  setAlsoAssignFutureHires,
  targetEmployeeCount,
  matchedAssignedCount = 0,
  peopleContent,
  isFilteringPeople = false,
  selectedPeopleCount = 0,
  chapterCount,
  linkedSopsCount,
  hasQuiz,
  hasMissingQuizQuestions = false,
  missingChapterNumbers = [],
  isLoadingData = false,
  isOpen,
  canContinue,
  canAssign,
  canManageCourses = true,
  isSubmitting,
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
  const { employee: me } = useMe();
  const showLocationFilter = isSuperAdmin(me?.role);
  const showEveryoneRoleFilter = !isSupervisor(me?.role);
  const isEs = locale === "es";
  const title = (isEs ? course.titleEs : course.titleEn) || course.slug;
  const [isRedirecting, setIsRedirecting] = React.useState(false);
  const [step, setStep] = React.useState<1 | 2>(1);

  React.useEffect(() => {
    if (isOpen) setStep(1);
  }, [isOpen, course.id]);

  // Filter out any legacy or invalid stations like "Saucier"
  const cleanStations = availableStations.filter(
    (st) => st.toLowerCase() !== "saucier",
  );

  const locationSummary =
    selectedLocations.size === 1
      ? locationsList.find((location) => selectedLocations.has(location.id))
          ?.name
      : selectedLocations.size === 0
        ? isEs
          ? "todas las ubicaciones"
          : "every location"
        : isEs
          ? `${selectedLocations.size} ubicaciones`
          : `${selectedLocations.size} locations`;
  const locationSuffix =
    showLocationFilter && locationSummary
      ? `${isEs ? " en " : " at "}${locationSummary}`
      : "";
  const selectedRuleLabels = [
    ...jobsList
      .filter((job) => selectedJobs.has(job.id))
      .map((job) => job.name),
    ...Array.from(selectedStations),
  ];
  const audienceSummary =
    scope === "people"
      ? isEs
        ? `${selectedPeopleCount} personas seleccionadas`
        : `${selectedPeopleCount} people selected`
      : scope === "everyone"
        ? `${everyoneRoleFilter === "supervisors" ? (isEs ? "Supervisores" : "Supervisors") : isEs ? "Todos" : "Everyone"}${locationSuffix}`
        : `${selectedRuleLabels.length > 0 ? selectedRuleLabels.join(" or ") : isEs ? "Todos los roles, cualquier estaciÃ³n" : "All roles, any station"}${locationSuffix}`;

  const summaryStrip = (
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
      <span className="shrink-0 rounded-full border border-[var(--color-brand-600)]/20 bg-[var(--color-brand-tint)] px-3 py-1 text-xs font-bold text-[var(--color-brand-700)]">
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

  return (
    <div className="relative flex flex-col h-full">
      {/* Subtle blur overlay that disables clicks while redirecting */}
      {isRedirecting &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] backdrop-blur-[2px] bg-black/5 cursor-wait select-none pointer-events-auto" />,
          document.body,
        )}

      {/* Scrollable Content Area */}
      <div
        className={cn(
          "flex min-h-0 flex-col px-4 sm:px-6 pt-3 pb-4 sm:pt-4 sm:pb-4 space-y-3 sm:space-y-4",
          step === 1 ? "flex-1 overflow-y-auto" : "flex-none overflow-hidden",
        )}
      >
        <div className="sticky top-0 z-20 -mx-4 space-y-3 border-b border-[var(--color-line)] bg-[var(--color-surface)] px-4 pb-3 sm:-mx-6 sm:px-6">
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
              <p className="pt-1 text-xs font-semibold text-[var(--color-brand-600)]">
                {step === 1
                  ? isEs
                    ? "Paso 1 de 2 · Personas"
                    : "Step 1 of 2 · Who gets this course"
                  : isEs
                    ? "Paso 2 de 2 · Configuración"
                    : "Step 2 of 2 · Settings"}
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
          <div className={cn("space-y-2 pt-1", step === 2 && "hidden")}>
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

          <div
            className={
              step === 1 ? "flex min-h-0 flex-1 flex-col gap-3" : "hidden"
            }
          >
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
                    "flex-1 py-1 sm:py-2 px-1 text-xs sm:text-sm font-medium rounded-full transition-all duration-150 text-center cursor-pointer truncate",
                    scope === "station"
                      ? "bg-[var(--color-brand-600)] text-white shadow-xs font-semibold"
                      : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
                  )}
                >
                  {isEs ? "Por rol y estación" : "By role & station"}
                </button>

                <button
                  type="button"
                  onClick={() => setScope("people")}
                  className={cn(
                    "flex-1 py-1 sm:py-2 px-1 text-xs sm:text-sm font-medium rounded-full transition-all duration-150 text-center cursor-pointer truncate",
                    scope === "people"
                      ? "bg-[var(--color-brand-600)] text-white shadow-xs font-semibold"
                      : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
                  )}
                >
                  {isEs ? "Personas" : "People"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-wash)]/50 px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
                  {scope === "people"
                    ? `${selectedPeopleCount} ${isEs ? "personas seleccionadas" : "people selected"}`
                    : scope === "everyone"
                      ? everyoneRoleFilter === "supervisors"
                        ? isEs
                          ? "Supervisores"
                          : "Supervisors"
                        : isEs
                          ? "Todos los empleados"
                          : "Everyone"
                      : isEs
                        ? "Personas que coinciden"
                        : "Matching people"}
                </p>
                <p className="text-xs text-[var(--color-ink-2)]">
                  {isEs
                    ? `${targetEmployeeCount + matchedAssignedCount} en total · ${matchedAssignedCount} ya lo tienen`
                    : `${targetEmployeeCount + matchedAssignedCount} in total · ${matchedAssignedCount} already have it`}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[var(--color-brand-600)]/20 bg-[var(--color-brand-tint)] px-3 py-1 text-xs font-bold text-[var(--color-brand-700)]">
                {isFilteringPeople ? (
                  <LuLoader className="size-4 animate-spin" />
                ) : targetEmployeeCount > 0 ? (
                  isEs ? (
                    `${targetEmployeeCount} nuevos`
                  ) : (
                    `${targetEmployeeCount} will get it now`
                  )
                ) : isEs ? (
                  "Nadie nuevo"
                ) : (
                  "No one new"
                )}
              </span>
            </div>

            {/* Multi-rule cards when "By rules & station" is active */}
            {scope === "station" ? (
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
                  className="grid grid-cols-1 sm:grid-cols-2 max-h-[220px] overflow-y-auto p-1"
                  style={{ gap: "10px" }}
                >
                  {cleanStations.map((st) => {
                    const isSelected = selectedStations.has(st);
                    const assignableCount = stationEmployeeCounts?.[st] ?? 0;
                    const totalCount = stationEmployees?.[st]?.length ?? 0;
                    const isFullyAssigned =
                      totalCount > 0 && assignableCount === 0;
                    const displayName =
                      st.charAt(0).toUpperCase() + st.slice(1);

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
            ) : scope === "everyone" ? (
              <div className="mt-2 flex min-h-0 flex-1 flex-col gap-3 animate-in fade-in duration-150">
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
                {showLocationFilter && locationsList.length > 1 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[var(--color-ink-2)]">
                      {isEs ? "¿Dónde trabajan?" : "Where do they work?"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          selectedLocations?.forEach((id) =>
                            toggleLocation?.(id),
                          );
                        }}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                          !selectedLocations || selectedLocations.size === 0
                            ? "border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white font-semibold"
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
                                ? "border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white font-semibold"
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
                              "shrink-0 rounded-full border px-2 py-1 text-[11px] font-semibold",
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
            ) : scope === "people" ? (
              peopleContent
            ) : null}
          </div>
        </div>
      </div>

      {step === 2 && (
        <div className="shrink-0 space-y-3 px-4 py-3 sm:px-6 border-t border-[var(--color-line)] bg-[var(--color-surface)]">
          {summaryStrip}
          {scope !== "people" ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--color-line-2)] p-3">
              <input
                type="checkbox"
                checked={alsoAssignFutureHires}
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
              </span>
            </label>
          ) : (
            <p className="rounded-xl border border-[var(--color-line)] px-3 py-2 text-xs text-[var(--color-ink-2)]">
              {isEs
                ? "Asignación única para las personas seleccionadas."
                : "One-time assignment for the people you select."}
            </p>
          )}

          {!isSupervisor(me?.role) && (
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

            <div
              className="flex flex-wrap items-center"
              style={{ gap: "10px" }}
            >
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
      )}

      {/* Pinned Footer Actions */}
      <div className="mt-auto shrink-0 flex items-center justify-between gap-2 sm:gap-3 border-t border-[var(--color-line)] bg-[var(--color-wash)]/80 px-3 sm:px-6 py-2 sm:py-3 rounded-b-[var(--radius-xl)]">
        {step === 2 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setStep(1)}
            className="text-xs sm:text-sm text-[var(--color-ink-2)] hover:text-[var(--color-ink)] px-3"
          >
            {isEs ? "Volver" : "Back"}
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={step === 1 ? !canContinue : !canAssign}
          onClick={step === 1 ? () => setStep(2) : onExecuteAssign}
          title={
            hasMissingQuizQuestions
              ? isEs
                ? "Agrega preguntas a cada capítulo para poder asignar el curso"
                : "Add quiz questions to each chapter to assign this course"
              : undefined
          }
          className="text-xs sm:text-sm font-semibold px-4 sm:px-5 py-1.5 sm:py-2 rounded-full shadow-xs cursor-pointer flex-1 sm:flex-none justify-center disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {step === 1
            ? isEs
              ? "Siguiente"
              : "Next"
            : isSubmitting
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
                  : `${isEs ? "Asignar a " : "Assign to "}${targetEmployeeCount} ${isEs ? "personas" : "people"}`}
        </Button>
      </div>
    </div>
  );
}
