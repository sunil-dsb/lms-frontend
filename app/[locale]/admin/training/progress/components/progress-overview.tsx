"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  LuCircleCheck,
  LuDownload,
  LuFileText,
  LuFilter,
  LuGraduationCap,
  LuLoader,
  LuSearch,
  LuX,
} from "react-icons/lu";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/admin/page-header";
import { LockedSupervisorBanner } from "@/components/admin/locked-supervisor-banner";
import { Button } from "@/components/ui/button";
import { CapsuleTabs } from "@/components/ui/capsule-tabs";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { ProgressTableSkeleton } from "@/components/admin/progress-skeletons";
import type { TrainingProgressData } from "@/lib/types";
import { CourseProgressTable } from "./course-progress-table";
import { EmployeeProgressTable } from "./employee-progress-table";
// import { ProgressLegendNote } from "./progress-breakdown";
import { ProgressStatStrip } from "./progress-stat-strip";
import {
  fetchTrainingProgressApi,
  downloadTrainingProgressCsvApi,
} from "@/services/courses/api";
import { downloadCompliancePdfFile } from "@/services/courses/pdf-report";

type GroupBy = "employee" | "course";
type StatusFilter =
  "all" | "not_started" | "in_progress" | "due_soon" | "complete" | "overdue";
const PAGE_SIZE = 10;
const PDF_STATUS_KEY = {
  not_started: "statusNotStarted",
  in_progress: "statusInProgress",
  due_soon: "statusDueSoon",
  complete: "statusDone",
  overdue: "statusOverdue",
} as const;

interface ProgressOverviewProps {
  locale: string;
  data: TrainingProgressData;
  isLocked?: boolean;
  initialStatus?: StatusFilter;
  initialGroupBy?: GroupBy;
}

/**
 * The admin Progress tab: who has finished their training and who is behind.
 *
 * `data` arrives from `fetchTrainingProgress()` on the server.
 * Fully responsive: adapts segmented tabs and table/card presentation
 * seamlessly across mobile, tablet, and desktop viewports.
 */
export function ProgressOverview({
  locale,
  data,
  isLocked = false,
  initialStatus = "all",
  initialGroupBy = "employee",
}: ProgressOverviewProps): React.ReactElement {
  const t = useTranslations("admin.training.progress");
  const tTraining = useTranslations("admin.training");
  const tAdmin = useTranslations("admin");

  const searchParams = useSearchParams();
  const urlStatus =
    (searchParams?.get("status") as StatusFilter) || initialStatus;
  const urlGroupBy =
    (searchParams?.get("groupBy") as GroupBy) || initialGroupBy;

  const [groupBy, setGroupBy] = React.useState<GroupBy>(urlGroupBy);
  const [statusFilter, setStatusFilter] =
    React.useState<StatusFilter>(urlStatus);
  const [page, setPage] = React.useState(1);
  const [employeeSearch, setEmployeeSearch] = React.useState("");
  const [courseSearch, setCourseSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [isExporting, setIsExporting] = React.useState(false);
  const [isExportingPdf, setIsExportingPdf] = React.useState(false);

  React.useEffect(() => {
    if (!searchParams) return;
    const s = searchParams.get("status") as StatusFilter | null;
    if (s && s !== statusFilter) {
      setStatusFilter(s);
      setPage(1);
    }
    const g = searchParams.get("groupBy") as GroupBy | null;
    if (g && g !== groupBy) {
      setGroupBy(g);
      setPage(1);
    }
  }, [searchParams]);

  const updateUrl = (newGroup: GroupBy, newStatus: StatusFilter) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (newGroup !== "employee") url.searchParams.set("groupBy", newGroup);
    else url.searchParams.delete("groupBy");
    if (newStatus !== "all") url.searchParams.set("status", newStatus);
    else url.searchParams.delete("status");
    window.history.replaceState(null, "", url.toString());
  };

  async function handleExportCsv(): Promise<void> {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await downloadTrainingProgressCsvApi({
        status: statusFilter,
        groupBy,
        search: debouncedSearch || undefined,
      });
    } catch (err) {
      console.error("Failed to export progress CSV:", err);
    } finally {
      setIsExporting(false);
    }
  }

  // The PDF needs every row with its assignments, not just the visible
  // page — fetch the full, unpaginated set with the same filters.
  async function handleExportPdf(): Promise<void> {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const status = statusFilter === "all" ? undefined : statusFilter;
      const search = debouncedSearch || undefined;
      const full = await fetchTrainingProgressApi({
        includeAssignments: true,
        ...(groupBy === "employee" ? { status, search } : {}),
      });
      let courseIds: string[] | undefined;
      if (groupBy === "course" && (status || search)) {
        // No groupBy = unpaginated, with status/search applied.
        const filtered = await fetchTrainingProgressApi({ status, search });
        courseIds = filtered.courses.map((c) => c.course.id);
      }
      const scope = [
        statusFilter !== "all" ? t(PDF_STATUS_KEY[statusFilter]) : null,
        search ? `“${search}”` : null,
      ]
        .filter(Boolean)
        .join(" · ");
      downloadCompliancePdfFile({
        locale,
        groupBy,
        employees: full.employees,
        ...(courseIds ? { courseIds } : {}),
        ...(scope ? { scopeLabel: scope } : {}),
      });
    } catch (err) {
      console.error("Failed to build progress PDF:", err);
    } finally {
      setIsExportingPdf(false);
    }
  }

  const search = groupBy === "employee" ? employeeSearch : courseSearch;
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const queryOptions = {
    status: statusFilter === "all" ? undefined : statusFilter,
    groupBy,
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    includeAssignments: false,
  } as const;
  const progressQuery = useQuery({
    queryKey: ["admin-training-progress", queryOptions],
    queryFn: () => fetchTrainingProgressApi(queryOptions),
    initialData:
      groupBy === (initialGroupBy || "employee") &&
      statusFilter === (initialStatus || "all") &&
      page === 1 &&
      debouncedSearch === ""
        ? data
        : undefined,
    placeholderData: (previous, previousQuery) => {
      const previousOptions = previousQuery?.queryKey[1] as
        { groupBy?: GroupBy } | undefined;
      return previousOptions?.groupBy === groupBy ? previous : undefined;
    },
    enabled: !isLocked,
  });
  const progressData = progressQuery.data ??
    data ?? {
      summary: { completed: 0, inProgress: 0, overdue: 0 },
      counts: { employees: 0, courses: 0 },
      employees: [],
      courses: [],
      pagination: { page, limit: PAGE_SIZE, total: 0, totalPages: 0 },
    };

  const visibleEmployeeRows = progressData.employees ?? [];
  const visibleCourseRows = progressData.courses ?? [];
  const pagination = progressData.pagination;
  const visibleCount =
    pagination?.total ??
    (groupBy === "employee"
      ? (progressData.counts?.employees ?? visibleEmployeeRows.length)
      : (progressData.counts?.courses ?? visibleCourseRows.length));
  const totalPages =
    pagination?.totalPages ?? Math.max(1, Math.ceil(visibleCount / PAGE_SIZE));
  const displayedPage = pagination?.page ?? page;
  const rangeStart =
    visibleCount === 0 ? 0 : (displayedPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(displayedPage * PAGE_SIZE, visibleCount);

  const setGroup = (value: string): void => {
    const nextGroup = value as GroupBy;
    setGroupBy(nextGroup);
    setPage(1);
    setDebouncedSearch(
      (nextGroup === "employee" ? employeeSearch : courseSearch).trim(),
    );
    updateUrl(nextGroup, statusFilter);
  };
  const setStatus = (value: string): void => {
    const nextStatus = value as StatusFilter;
    setStatusFilter(nextStatus);
    setPage(1);
    updateUrl(groupBy, nextStatus);
  };
  const clearFilters = (): void => {
    setStatus("all");
    setEmployeeSearch("");
    setCourseSearch("");
    setDebouncedSearch("");
  };
  const hasActiveFilters = statusFilter !== "all" || search.trim().length > 0;
  const statusOptions = [
    { value: "all", label: t("filterAll") },
    { value: "overdue", label: t("filterHasOverdue") },
    { value: "due_soon", label: t("filterDueSoon") },
    { value: "in_progress", label: t("filterInProgress") },
    { value: "not_started", label: t("filterNotStarted") },
    { value: "complete", label: t("filterCompleted") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tTraining("pageEyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          !isLocked ? (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                type="button"
                variant="surface"
                size="sm"
                icon={isExporting ? LuLoader : LuDownload}
                disabled={isExporting}
                onClick={handleExportCsv}
                title={t("exportHint")}
              >
                {t("exportCsv")}
              </Button>
              <Button
                type="button"
                variant="surface"
                size="sm"
                icon={isExportingPdf ? LuLoader : LuFileText}
                disabled={isExportingPdf}
                onClick={() => void handleExportPdf()}
                title={t("exportHint")}
              >
                {t("exportPdf")}
              </Button>
            </div>
          ) : undefined
        }
      />

      {isLocked && <LockedSupervisorBanner locale={locale} />}
      <div
        className="space-y-4"
        style={
          isLocked
            ? { filter: "blur(4px)", pointerEvents: "none", userSelect: "none" }
            : undefined
        }
      >
        {/* Single clean toolbar: View switch (left) + Search & Status filter (right) */}
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <CapsuleTabs
            ariaLabel={t("groupBy")}
            value={groupBy}
            onChange={setGroup}
            tabs={[
              {
                value: "employee",
                label: t("byEmployee"),
                count: progressData.counts?.employees,
              },
              {
                value: "course",
                label: t("byCourse"),
                count: progressData.counts?.courses,
              },
            ]}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center print:hidden">
            <div className="relative w-full sm:w-[260px]">
              <LuSearch
                aria-hidden="true"
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-3)]"
              />
              <Input
                type="text"
                value={search}
                onChange={(event) => {
                  if (groupBy === "employee") {
                    setEmployeeSearch(event.target.value);
                  } else {
                    setCourseSearch(event.target.value);
                  }
                }}
                aria-label={
                  groupBy === "employee"
                    ? t("searchEmployeesLabel")
                    : t("searchCoursesLabel")
                }
                placeholder={
                  groupBy === "employee"
                    ? t("searchEmployeesPlaceholder")
                    : t("searchCoursesPlaceholder")
                }
                className="h-10 w-full !pl-10 !pr-10"
              />
              {search && (
                <button
                  type="button"
                  aria-label={t("clearSearch")}
                  onClick={() => {
                    if (groupBy === "employee") {
                      setEmployeeSearch("");
                    } else {
                      setCourseSearch("");
                    }
                  }}
                  className="absolute right-0 top-0 flex size-10 items-center justify-center rounded-full text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                >
                  <LuX aria-hidden="true" size={16} />
                </button>
              )}
            </div>

            <div className="w-full shrink-0 sm:w-[200px]">
              <span id="progress-status-filter-label" className="sr-only">
                {t("statusFilter")}
              </span>
              <CustomSelect
                ariaLabelledBy="progress-status-filter-label"
                value={statusFilter}
                onChange={setStatus}
                options={statusOptions}
                leadingIcon={LuFilter}
              />
            </div>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={LuX}
                onClick={clearFilters}
              >
                {t("clearFilters")}
              </Button>
            ) : null}
          </div>
        </div>

        <ProgressStatStrip
          summary={progressData.summary}
          locale={locale}
          activeFilter={statusFilter}
          onSelectFilter={setStatus}
        />
        {/* <ProgressLegendNote /> */}

        <p role="status" className="sr-only">
          {progressQuery.isFetching ? t("loadingProgress") : ""}
        </p>

        {progressQuery.isPending && !progressQuery.data ? (
          <ProgressTableSkeleton columns={3} rows={PAGE_SIZE} />
        ) : progressQuery.isError && !progressQuery.data ? (
          <EmptyState
            icon={LuGraduationCap}
            title={t("loadErrorHeading")}
            body={t("loadErrorBody")}
            action={
              <Button
                type="button"
                variant="secondary"
                onClick={() => void progressQuery.refetch()}
              >
                {t("retry")}
              </Button>
            }
          />
        ) : visibleCount === 0 ? (
          debouncedSearch ? (
            <EmptyState
              icon={LuSearch}
              title={t("noSearchResultsHeading")}
              body={
                groupBy === "employee"
                  ? t("noEmployeeSearchResultsBody", { query: debouncedSearch })
                  : t("noCourseSearchResultsBody", { query: debouncedSearch })
              }
              action={
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (groupBy === "employee") setEmployeeSearch("");
                    else setCourseSearch("");
                  }}
                >
                  {t("clearSearch")}
                </Button>
              }
            />
          ) : statusFilter !== "all" ? (
            <EmptyState
              icon={
                statusFilter === "complete" ? LuCircleCheck : LuGraduationCap
              }
              title={
                statusFilter === "overdue"
                  ? t("noOverdueHeading")
                  : t("noStatusResultsHeading")
              }
              body={
                statusFilter === "overdue"
                  ? t("noOverdueBody")
                  : t("noStatusResultsBody")
              }
              action={
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStatus("all")}
                >
                  {tAdmin("clearFilter")}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={LuGraduationCap}
              title={t("emptyHeading")}
              body={t("emptyBody")}
            />
          )
        ) : groupBy === "employee" ? (
          <div
            aria-busy={progressQuery.isFetching}
            className={cn(
              "transition-opacity duration-200",
              progressQuery.isFetching && "pointer-events-none opacity-60",
            )}
          >
            <EmployeeProgressTable locale={locale} rows={visibleEmployeeRows} />
          </div>
        ) : (
          <div
            aria-busy={progressQuery.isFetching}
            className={cn(
              "transition-opacity duration-200",
              progressQuery.isFetching && "pointer-events-none opacity-60",
            )}
          >
            <CourseProgressTable locale={locale} rows={visibleCourseRows} />
          </div>
        )}

        {visibleCount > 0 ? (
          <div className="pt-2 print:hidden">
            <Pagination
              page={displayedPage}
              totalPages={totalPages}
              totalItems={visibleCount}
              pageSize={PAGE_SIZE}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              isEs={locale === "es"}
              itemLabel={
                groupBy === "employee"
                  ? locale === "es"
                    ? "empleados"
                    : "employees"
                  : locale === "es"
                    ? "cursos"
                    : "courses"
              }
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
