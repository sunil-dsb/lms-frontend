"use client";

import * as React from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { LuLoader, LuX } from "react-icons/lu";
import type { Procedure } from "@/lib/types";
import type { MockEmployee } from "@/lib/mock-training";
import type { FutureScope } from "@/services/courses/types";
import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/ui/loading-button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useMe } from "@/services/auth/hooks";
import { isSuperAdmin, isSupervisor } from "@/lib/rbac";
import { AssignMainSummaryStrip } from "./assign-main-summary-strip";
import { AssignMainQuickCheck } from "./assign-main-quick-check";
import { AssignMainStationScope } from "./assign-main-station-scope";
import { AssignMainEveryoneScope } from "./assign-main-everyone-scope";
import { AssignMainSettingsStep } from "./assign-main-settings-step";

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
  /** Automatic assignment that is on now, one line per saved setting. */
  futureSettings?: Array<{ scope: FutureScope; label: string }>;
  onStopFuture?: (scope: FutureScope) => void;
  futureLoadFailed?: boolean;
  futureChangeFrom?: string | null;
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
  futureSettings = [],
  onStopFuture,
  futureLoadFailed = false,
  futureChangeFrom = null,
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
        ? `${selectedPeopleCount} ${selectedPeopleCount === 1 ? "persona seleccionada" : "personas seleccionadas"}`
        : `${selectedPeopleCount} ${selectedPeopleCount === 1 ? "person" : "people"} selected`
      : scope === "everyone"
        ? `${everyoneRoleFilter === "supervisors" ? (isEs ? "Supervisores" : "Supervisors") : isEs ? "Todos" : "Everyone"}${locationSuffix}`
        : `${selectedRuleLabels.length > 0 ? selectedRuleLabels.join(" or ") : isEs ? "Todos los roles, cualquier estación" : "All roles, any station"}${locationSuffix}`;

  const summaryStrip = (
    <AssignMainSummaryStrip
      audienceSummary={audienceSummary}
      isEs={isEs}
      targetEmployeeCount={targetEmployeeCount}
      matchedAssignedCount={matchedAssignedCount}
      isFilteringPeople={isFilteringPeople}
    />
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
              disabled={isSubmitting}
              className="-mr-2 -mt-1 inline-flex h-tap-admin w-tap-admin shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--color-ink-2)] transition-colors hover:bg-[var(--color-wash)] hover:text-[var(--color-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-600)]/40 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label={isEs ? "Cerrar" : "Close"}
            >
              <LuX aria-hidden="true" className="size-5" />
            </button>
          </div>

          {/* Quick check clean list */}
          <div className={cn("space-y-2 pt-1", step === 2 && "hidden")}>
            <AssignMainQuickCheck
              isEs={isEs}
              isLoadingData={isLoadingData}
              chapterCount={chapterCount}
              linkedSopsCount={linkedSopsCount}
              hasQuiz={hasQuiz}
              hasMissingQuizQuestions={hasMissingQuizQuestions}
              missingChapterNumbers={missingChapterNumbers}
              canManageCourses={canManageCourses}
              isRedirecting={isRedirecting}
              setIsRedirecting={setIsRedirecting}
              courseId={course.id}
              locale={locale}
              onStartRedirect={onStartRedirect}
              onEditMissingChapter={onEditMissingChapter}
            />
          </div>

          <div
            className={
              step === 1 ? "flex min-h-0 flex-1 flex-col gap-3" : "hidden"
            }
          >
            {futureSettings.length > 0 && (
              <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--color-brand-600)]/20 bg-[var(--color-brand-tint)] px-4 py-3">
                <p className="text-xs font-semibold text-[var(--color-brand-700)]">
                  {isEs
                    ? "Las personas nuevas reciben este curso automáticamente"
                    : "New people get this course automatically"}
                </p>
                {futureSettings.map((setting) => (
                  <div
                    key={setting.scope}
                    className="flex items-center justify-between gap-3"
                  >
                    <p className="min-w-0 break-words text-sm text-[var(--color-ink)]">
                      {setting.label}
                    </p>
                    <button
                      type="button"
                      onClick={() => onStopFuture?.(setting.scope)}
                      className="shrink-0 cursor-pointer text-xs font-semibold text-[var(--color-brand-700)] underline"
                    >
                      {isEs ? "Desactivar" : "Turn off"}
                    </button>
                  </div>
                ))}
              </div>
            )}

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
                    "flex-1 h-tap-admin px-2 text-sm font-medium rounded-full transition-all duration-150 text-center cursor-pointer truncate",
                    scope === "everyone"
                      ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm ring-1 ring-[var(--color-line)] font-semibold"
                      : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
                  )}
                >
                  {isEs ? "Todos" : "Everyone"}
                </button>

                <button
                  type="button"
                  onClick={() => setScope("station")}
                  className={cn(
                    "flex-1 h-tap-admin px-2 text-sm font-medium rounded-full transition-all duration-150 text-center cursor-pointer truncate",
                    scope === "station"
                      ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm ring-1 ring-[var(--color-line)] font-semibold"
                      : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
                  )}
                >
                  {isEs ? "Por rol y estación" : "By role & station"}
                </button>

                <button
                  type="button"
                  onClick={() => setScope("people")}
                  className={cn(
                    "flex-1 h-tap-admin px-2 text-sm font-medium rounded-full transition-all duration-150 text-center cursor-pointer truncate",
                    scope === "people"
                      ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm ring-1 ring-[var(--color-line)] font-semibold"
                      : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
                  )}
                >
                  {isEs ? "Personas" : "People"}
                </button>
              </div>
            </div>

            <div className="mt-1 flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-wash)]/50 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
                  {scope === "people"
                    ? audienceSummary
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
              <span className="shrink-0 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-brand-600)]/20 bg-[var(--color-brand-tint)] px-2 py-0_5 text-xs font-semibold text-[var(--color-brand-700)]">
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
              <AssignMainStationScope
                isEs={isEs}
                showLocationFilter={showLocationFilter}
                locationsList={locationsList}
                selectedLocations={selectedLocations}
                toggleLocation={toggleLocation}
                jobsList={jobsList}
                selectedJobs={selectedJobs}
                toggleJob={toggleJob}
                cleanStations={cleanStations}
                selectedStations={selectedStations}
                toggleStation={toggleStation}
                onSelectAllStations={onSelectAllStations}
                onDeselectAllStations={onDeselectAllStations}
                stationEmployeeCounts={stationEmployeeCounts}
                stationEmployees={stationEmployees}
                allEmployees={allEmployees}
                assignedEmployeeIds={assignedEmployeeIds}
                isFilteringPeople={isFilteringPeople}
                locale={locale}
              />
            ) : scope === "everyone" ? (
              <AssignMainEveryoneScope
                isEs={isEs}
                showLocationFilter={showLocationFilter}
                locationsList={locationsList}
                selectedLocations={selectedLocations}
                toggleLocation={toggleLocation}
                showEveryoneRoleFilter={showEveryoneRoleFilter}
                everyoneRoleFilter={everyoneRoleFilter}
                setEveryoneRoleFilter={setEveryoneRoleFilter}
                allEmployees={allEmployees}
                assignedEmployeeIds={assignedEmployeeIds}
              />
            ) : scope === "people" ? (
              peopleContent
            ) : null}
          </div>
        </div>
      </div>

      {step === 2 && (
        <fieldset disabled={isSubmitting} className="contents">
          <AssignMainSettingsStep
            isEs={isEs}
            summaryStrip={summaryStrip}
            scope={scope}
            alsoAssignFutureHires={alsoAssignFutureHires}
            setAlsoAssignFutureHires={setAlsoAssignFutureHires}
            futureLoadFailed={futureLoadFailed}
            futureChangeFrom={futureChangeFrom}
            updatedCount={matchedAssignedCount}
            isRequired={isRequired}
            setIsRequired={setIsRequired}
            showRequiredOption={!isSupervisor(me?.role)}
            dueAt={dueAt}
            setDueAt={setDueAt}
          />
        </fieldset>
      )}

      {/* Pinned Footer Actions */}
      <div className="mt-auto shrink-0 flex items-center justify-between gap-2 sm:gap-3 border-t border-[var(--color-line)] bg-[var(--color-wash)]/80 px-3 sm:px-6 py-2 sm:py-3 rounded-b-[var(--radius-xl)]">
        {step === 2 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setStep(1)}
            disabled={isSubmitting}
            className="text-xs sm:text-sm text-[var(--color-ink-2)] hover:text-[var(--color-ink)] px-3"
          >
            {isEs ? "Volver" : "Back"}
          </Button>
        ) : (
          <span />
        )}
        <LoadingButton
          type="button"
          variant="primary"
          size="sm"
          loading={isSubmitting}
          loadingLabel={
            targetEmployeeCount === 0
              ? isEs
                ? "Guardando..."
                : "Saving..."
              : isEs
                ? "Asignando..."
                : "Assigning..."
          }
          disabled={step === 1 ? !canContinue : !canAssign}
          onClick={step === 1 ? () => setStep(2) : onExecuteAssign}
          title={
            hasMissingQuizQuestions
              ? isEs
                ? "Agrega preguntas a cada capítulo para poder asignar el curso"
                : "Add quiz questions to each chapter to assign this course"
              : undefined
          }
          className="text-xs sm:text-sm font-semibold px-4 sm:px-5 py-2 sm:py-2 rounded-full shadow-xs cursor-pointer flex-1 sm:flex-none justify-center disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {step === 1
            ? isEs
              ? "Siguiente"
              : "Next"
            : isLoadingData
              ? isEs
                ? "Cargando..."
                : "Loading..."
              : hasMissingQuizQuestions
                ? isEs
                  ? "Preguntas requeridas"
                  : "Questions required"
                : targetEmployeeCount === 0
                  ? isEs
                    ? "Guardar cambios"
                    : "Save changes"
                  : `${isEs ? "Asignar a " : "Assign to "}${targetEmployeeCount} ${targetEmployeeCount === 1 ? (isEs ? "persona" : "person") : isEs ? "personas" : "people"}`}
        </LoadingButton>
      </div>
    </div>
  );
}
