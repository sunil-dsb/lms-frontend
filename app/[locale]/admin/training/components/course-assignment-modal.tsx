"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { LuLoader } from "react-icons/lu";
import type { Procedure, TrainingAssignment } from "@/lib/types";
import { Modal } from "@/components/ui/modal";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { getQuizById, isQuizQuestionAuthored } from "@/lib/api";
import type { MockEmployee } from "@/lib/mock-training";
import type {
  CourseAssignmentRow,
  FutureAssignment,
  FutureScope,
} from "@/services/courses/types";
import { getChapterDefinitions } from "@/lib/course-chapters-data";
import {
  fetchCourseById,
  fetchFutureAssignments,
  stopFutureAssignment,
} from "@/services/courses/api";
import { toast } from "@/components/ui/toast";
import type { BackendCourse } from "@/services/courses/types";
import { fetchStations } from "@/services/stations/api";
import { fetchLocations } from "@/services/locations/api";
import { fetchJobs } from "@/services/jobs/api";
import {
  assignCourse,
  unassignCourse,
  fetchAssignableEmployees,
  fetchCourseAssignments,
  checkAssignmentReadiness,
  type AssignmentWarning,
} from "@/lib/api/training";
import { useMe } from "@/services/auth/hooks";
import { canManageCourses, isSuperAdmin } from "@/lib/rbac";
import {
  AssignMainModalView,
  type AssignScope,
} from "./assign-main-modal-view";
import { AssignPeopleTabContent } from "./assign-people-tab-content";
import {
  describeFutureAssignment,
  isSameFutureAssignment,
} from "./future-assignment";

interface CourseAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  locale: string;
  course: Procedure | null;
  onAssigned?: (countAssigned: number) => void;
  onEditMissingChapter?: (chapterNumber: number) => void;
}

function defaultDueDate(): string {
  return "7";
}

/** The choices of one tab. Kept so each tab shows its own saved setting. */
interface AssignChoices {
  stations: Set<string>;
  jobs: Set<string>;
  locations: Set<string>;
  isRequired: boolean;
  dueAt: string;
}

type ChoicesKey = FutureScope | "people";

function futureScopeOf(
  scope: AssignScope,
  roleFilter: "all" | "supervisors",
): FutureScope | null {
  if (scope === "people") return null;
  if (scope === "station") return "role_station";
  return roleFilter === "supervisors" ? "supervisors_only" : "everyone";
}

export function CourseAssignmentModal({
  open,
  onClose,
  locale,
  course,
  onAssigned,
  onEditMissingChapter,
}: CourseAssignmentModalProps): React.ReactElement | null {
  const { employee: me } = useMe();
  const canManage = canManageCourses(me?.role);
  const showLocationFilter = isSuperAdmin(me?.role);

  // API Data States
  const [employees, setEmployees] = React.useState<MockEmployee[]>([]);
  const [scopeEmployees, setScopeEmployees] = React.useState<MockEmployee[]>(
    [],
  );
  const [isFilteringPeople, setIsFilteringPeople] = React.useState(false);
  const [stationList, setStationList] = React.useState<
    Array<{ id: string; name: string }>
  >([]);
  const [locationsList, setLocationsList] = React.useState<
    Array<{ id: string; name: string }>
  >([]);
  const [jobsList, setJobsList] = React.useState<
    Array<{ id: string; name: string }>
  >([]);
  const [dbStations, setDbStations] = React.useState<string[]>([]);
  const [existingAssignments, setExistingAssignments] = React.useState<
    CourseAssignmentRow[]
  >([]);
  const [courseDetail, setCourseDetail] = React.useState<BackendCourse | null>(
    null,
  );
  const [isLoadingData, setIsLoadingData] = React.useState(false);
  const [hasLoadedAssignmentData, setHasLoadedAssignmentData] =
    React.useState(false);
  const [isPageRedirecting, setIsPageRedirecting] = React.useState(false);
  const skipInitialScopeRequest = React.useRef(true);

  // Main modal state
  const [scope, setScope] = React.useState<AssignScope>("everyone");
  const [everyoneRoleFilter, setEveryoneRoleFilter] = React.useState<
    "all" | "supervisors"
  >("all");
  const [selectedStations, setSelectedStations] = React.useState<Set<string>>(
    new Set(),
  );
  const [selectedLocations, setSelectedLocations] = React.useState<Set<string>>(
    new Set(),
  );
  const [selectedJobs, setSelectedJobs] = React.useState<Set<string>>(
    new Set(),
  );

  // People modal state
  const [selectedPeopleIds, setSelectedPeopleIds] = React.useState<Set<string>>(
    new Set(),
  );
  const [peopleSearch, setPeopleSearch] = React.useState("");
  const [stationFilter, setStationFilter] = React.useState<string>("all");

  // Due date & submission
  const [dueAt, setDueAt] = React.useState<string>(defaultDueDate());
  const [isRequired, setIsRequired] = React.useState(false);
  // What is saved now. Null when it could not be loaded.
  const [futureSettings, setFutureSettings] = React.useState<
    FutureAssignment[] | null
  >([]);
  // Boxes ticked or unticked in this window; other tabs show what is saved.
  const [futureTicks, setFutureTicks] = React.useState<
    Partial<Record<FutureScope, boolean>>
  >({});
  const [confirmStopFuture, setConfirmStopFuture] =
    React.useState<FutureScope | null>(null);
  const [isStoppingFuture, setIsStoppingFuture] = React.useState(false);
  const savedChoices = React.useRef<Partial<Record<ChoicesKey, AssignChoices>>>(
    {},
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [unassigningEmployeeId, setUnassigningEmployeeId] = React.useState<
    string | null
  >(null);
  const [stationWarnings, setStationWarnings] = React.useState<
    AssignmentWarning[]
  >([]);
  const [confirmStationMismatch, setConfirmStationMismatch] =
    React.useState(false);
  const [confirmUnassignPerson, setConfirmUnassignPerson] = React.useState<{
    employeeId: string;
    name: string;
  } | null>(null);

  const futureScope = futureScopeOf(scope, everyoneRoleFilter);
  const savedFuture =
    futureSettings?.find((setting) => setting.scope === futureScope) ?? null;
  const alsoAssignFutureHires = futureScope
    ? (futureTicks[futureScope] ?? savedFuture !== null)
    : false;

  // Available unique stations from backend stations API and active employees
  const availableStations = React.useMemo(() => {
    const set = new Set<string>(dbStations);
    for (const e of employees) {
      if (e.stations && Array.isArray(e.stations)) {
        e.stations.forEach((s) => set.add(s));
      } else if (e.station) {
        set.add(e.station);
      }
    }
    return Array.from(set).filter(
      (st) => Boolean(st) && st.toLowerCase() !== "saucier",
    );
  }, [dbStations, employees]);

  // Load API data whenever modal opens
  React.useEffect(() => {
    if (!open || !course) return;

    let isMounted = true;
    setIsLoadingData(true);
    setHasLoadedAssignmentData(false);
    skipInitialScopeRequest.current = true;

    Promise.all([
      fetchAssignableEmployees(),
      fetchCourseAssignments(course.id),
      fetchCourseById(course.id).catch(() => null),
      fetchStations().catch(() => ({ stations: [] })),
      fetchLocations().catch(() => ({ locations: [] })),
      fetchJobs().catch(() => ({ jobs: [] })),
      fetchFutureAssignments(course.id).catch(() => null),
    ])
      .then(
        ([
          empRes,
          assignRes,
          detailRes,
          stationsRes,
          locRes,
          jobsRes,
          settings,
        ]) => {
          if (!isMounted) return;
          if (empRes.success) {
            setEmployees(empRes.data);
          }
          if (assignRes.success) {
            setExistingAssignments(assignRes.data);
          }
          if (detailRes) {
            setCourseDetail(detailRes);
            if (detailRes.locationIds && Array.isArray(detailRes.locationIds)) {
              setSelectedLocations(new Set(detailRes.locationIds));
            }
            if (detailRes.jobIds && Array.isArray(detailRes.jobIds)) {
              setSelectedJobs(new Set(detailRes.jobIds));
            }
          }

          const rawStations = stationsRes?.stations || [];
          setStationList(rawStations);
          const realStations = rawStations
            .map((s) => s.name.trim())
            .filter(Boolean);
          setDbStations(realStations);

          const rawLocs = locRes?.locations || [];
          setLocationsList(rawLocs);
          setJobsList(jobsRes?.jobs || []);

          // If there is only 1 location, select it by default
          if (rawLocs.length === 1) {
            setSelectedLocations(new Set([rawLocs[0].id]));
          } else if (
            detailRes?.locationIds &&
            Array.isArray(detailRes.locationIds) &&
            detailRes.locationIds.length > 0
          ) {
            setSelectedLocations(new Set(detailRes.locationIds));
          }

          // When the course already has assignments, pre-select the stations
          // that currently have assigned employees; otherwise pre-select all.
          const assignedIds = new Set(
            assignRes.success ? assignRes.data.map((a) => a.employeeId) : [],
          );
          const initialStations = new Set<string>();
          const empList = empRes.success ? empRes.data : [];
          for (const st of realStations) {
            if (assignedIds.size > 0) {
              const emps = empList.filter(
                (e) => e.station === st || e.stations?.includes(st),
              );
              if (emps.some((e) => assignedIds.has(e.id))) {
                initialStations.add(st);
              }
            }
          }
          setSelectedStations(initialStations);

          // The save applies one "required" value to everyone it matches, so
          // start from what the people who have the course already have.
          const assignedRows = assignRes.success ? assignRes.data : [];
          const allRequired =
            assignedRows.length > 0 && assignedRows.every((a) => a.isRequired);
          setIsRequired(allRequired);

          setFutureSettings(settings);
          if (settings && settings.length > 0) {
            const base: AssignChoices = {
              stations: initialStations,
              jobs: new Set(),
              locations: new Set(rawLocs.length === 1 ? [rawLocs[0].id] : []),
              isRequired: allRequired,
              dueAt: defaultDueDate(),
            };
            const choices: Partial<Record<ChoicesKey, AssignChoices>> = {
              everyone: base,
              supervisors_only: base,
              role_station: base,
              people: base,
            };
            for (const setting of settings) {
              choices[setting.scope] = {
                stations: new Set(
                  rawStations
                    .filter((s) => setting.stationIds.includes(s.id))
                    .map((s) => s.name.trim()),
                ),
                jobs: new Set(setting.jobIds),
                locations: new Set(setting.locationIds),
                isRequired: setting.isRequired,
                dueAt: String(setting.daysToComplete),
              };
            }
            savedChoices.current = choices;

            // Open on what is already set up.
            const first =
              settings.find((s) => s.scope === "everyone") ?? settings[0];
            setScope(first.scope === "role_station" ? "station" : "everyone");
            setEveryoneRoleFilter(
              first.scope === "supervisors_only" ? "supervisors" : "all",
            );
            applyChoices(choices[first.scope]);
          }
        },
      )
      .finally(() => {
        if (isMounted) {
          setIsLoadingData(false);
          setHasLoadedAssignmentData(true);
        }
      });

    // Reset interaction state
    setScope("everyone");
    setEveryoneRoleFilter("all");
    setSelectedPeopleIds(new Set());
    setSelectedLocations(new Set());
    setSelectedJobs(new Set());
    setPeopleSearch("");
    setStationFilter("all");
    setDueAt(defaultDueDate());
    setIsRequired(false);
    setFutureSettings([]);
    setFutureTicks({});
    setConfirmStopFuture(null);
    savedChoices.current = {};
    setCourseDetail(null);
    setDbStations([]);
    setIsSubmitting(false);
    setUnassigningEmployeeId(null);

    return () => {
      isMounted = false;
    };
  }, [open, course?.id]);

  const assignedEmployeeIds = React.useMemo(() => {
    return new Set(existingAssignments.map((a) => a.employeeId));
  }, [existingAssignments]);
  // Unassigned employees available for assignment
  const unassignedEmployees = React.useMemo(() => {
    return employees.filter((e) => !assignedEmployeeIds.has(e.id));
  }, [employees, assignedEmployeeIds]);

  // Filtered employees for People modal: Show ALL employees matching station and search
  const filteredPeople = scopeEmployees;

  // Calculate target employees based on scope in Main Modal
  const mainScopeEmployeeIds = React.useMemo(() => {
    if (scope === "everyone") {
      return scopeEmployees
        .filter((employee) => !assignedEmployeeIds.has(employee.id))
        .map((employee) => employee.id);
    }
    if (scope === "station") {
      return scopeEmployees
        .filter((employee) => !assignedEmployeeIds.has(employee.id))
        .map((employee) => employee.id);
    }
    return Array.from(selectedPeopleIds);
  }, [
    scope,
    everyoneRoleFilter,
    scopeEmployees,
    assignedEmployeeIds,
    selectedPeopleIds,
  ]);

  function applyChoices(choices: AssignChoices | undefined): void {
    if (!choices) return;
    setSelectedStations(choices.stations);
    setSelectedJobs(choices.jobs);
    setSelectedLocations(choices.locations);
    setIsRequired(choices.isRequired);
    setDueAt(choices.dueAt);
  }

  // Each tab has its own saved setting, so swap the choices along with it.
  // Without any saved setting the tabs share their choices.
  function switchChoices(next: ChoicesKey): void {
    const current: ChoicesKey = futureScope ?? "people";
    if (next === current || !savedChoices.current[next]) return;
    savedChoices.current[current] = {
      stations: selectedStations,
      jobs: selectedJobs,
      locations: selectedLocations,
      isRequired,
      dueAt,
    };
    applyChoices(savedChoices.current[next]);
  }

  function toggleLocation(id: string): void {
    skipInitialScopeRequest.current = false;
    setSelectedLocations((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleJob(id: string): void {
    skipInitialScopeRequest.current = false;
    setSelectedJobs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Map of all employees belonging to each station (for preview and status counts)
  const stationEmployees = React.useMemo(() => {
    const map: Record<string, MockEmployee[]> = {};
    for (const st of availableStations) {
      map[st] = employees.filter((e) => {
        if (e.station === st) return true;
        if (e.stations?.includes(st)) return true;
        return false;
      });
    }
    return map;
  }, [availableStations, employees]);

  // Count of assignable (unassigned) employees per station
  const stationEmployeeCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const st of availableStations) {
      counts[st] = unassignedEmployees.filter((e) => {
        if (e.station === st) return true;
        if (e.stations?.includes(st)) return true;
        return false;
      }).length;
    }
    return counts;
  }, [availableStations, unassignedEmployees]);

  // Keep the visible people list backed by live employee API queries. For
  // role/station targeting, request each selected branch and merge by ID so
  // employees matching either a job or a station are included.
  React.useEffect(() => {
    if (!open || !course || !hasLoadedAssignmentData) return;

    if (skipInitialScopeRequest.current) {
      skipInitialScopeRequest.current = false;
      const selectedLocationIds = selectedLocations;
      const search = peopleSearch.trim().toLowerCase();
      setScopeEmployees(
        employees.filter((employee) => {
          if (scope === "everyone") {
            return (
              employee.role !== "manager" &&
              (everyoneRoleFilter === "all" ||
                employee.role === "supervisor") &&
              (selectedLocationIds.size === 0 ||
                selectedLocationIds.has(employee.locationId || ""))
            );
          }
          if (scope === "people") {
            return (
              (stationFilter === "all" ||
                employee.stations?.includes(stationFilter) ||
                employee.station === stationFilter) &&
              (!search ||
                `${employee.name} ${employee.station}`
                  .toLowerCase()
                  .includes(search))
            );
          }
          const inLocation =
            selectedLocationIds.size === 0 ||
            selectedLocationIds.has(employee.locationId || "");
          const hasJobFilter = selectedJobs.size > 0;
          const hasStationFilter = selectedStations.size > 0;
          if (!hasJobFilter && !hasStationFilter) return inLocation;
          const matchesJob =
            hasJobFilter && employee.jobIds?.some((id) => selectedJobs.has(id));
          const matchesStation =
            hasStationFilter &&
            (selectedStations.has(employee.station) ||
              employee.stations?.some((station) =>
                selectedStations.has(station),
              ));
          return inLocation && Boolean(matchesJob || matchesStation);
        }),
      );
      return;
    }

    let cancelled = false;
    setIsFilteringPeople(true);
    void (async () => {
      try {
        // Fetch once per filter change, then apply OR-based filters to that fresh result.
        const response = await fetchAssignableEmployees();
        if (cancelled) return;
        const filterLocations =
          (scope === "everyone" || scope === "station") &&
          locationsList.length > 1;
        const search = peopleSearch.trim().toLowerCase();
        const filtered = response.data.filter((employee) => {
          const inLocation =
            !filterLocations ||
            selectedLocations.size === 0 ||
            selectedLocations.has(employee.locationId || "");

          if (scope === "everyone") {
            return (
              employee.role !== "manager" &&
              (everyoneRoleFilter === "all" ||
                employee.role === "supervisor") &&
              inLocation
            );
          }
          if (scope === "people") {
            return (
              (stationFilter === "all" ||
                employee.stations?.includes(stationFilter) ||
                employee.station === stationFilter) &&
              (!search ||
                `${employee.name} ${employee.station}`
                  .toLowerCase()
                  .includes(search))
            );
          }

          if (!inLocation) return false;
          const hasJobFilter = selectedJobs.size > 0;
          const hasStationFilter = selectedStations.size > 0;
          if (!hasJobFilter && !hasStationFilter) return true;
          const matchesJob =
            hasJobFilter && employee.jobIds?.some((id) => selectedJobs.has(id));
          const matchesStation =
            hasStationFilter &&
            (selectedStations.has(employee.station) ||
              employee.stations?.some((station) =>
                selectedStations.has(station),
              ));
          return Boolean(matchesJob || matchesStation);
        });
        setScopeEmployees(filtered);
      } catch (error) {
        console.error("Failed to refresh course assignment people:", error);
        if (!cancelled) setScopeEmployees([]);
      } finally {
        if (!cancelled) setIsFilteringPeople(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    open,
    course?.id,
    hasLoadedAssignmentData,
    employees,
    scope,
    everyoneRoleFilter,
    selectedLocations,
    selectedJobs,
    selectedStations,
    stationFilter,
    peopleSearch,
    locationsList.length,
  ]);

  const registeredChapters = React.useMemo(
    () => (course ? getChapterDefinitions(course.id) : []),
    [course],
  );
  const chapterCount =
    courseDetail?.chapterCount ??
    courseDetail?.chapters?.length ??
    (course as unknown as { chapterCount?: number })?.chapterCount ??
    (registeredChapters?.length || 1);

  const linkedSopsCount =
    courseDetail?.chapters?.filter((ch) => Boolean(ch.procedureId)).length ?? 0;

  const hasQuiz = Boolean(
    // 1. From course summary metadata (from explore table)
    (course as unknown as { hasQuiz?: boolean })?.hasQuiz ||
    Boolean(
      Number((course as unknown as { quizCount?: number })?.quizCount ?? 0) > 0,
    ) ||
    course?.quizId === "attached-quiz" ||
    // 2. From real backend course detail with chapters & quizzes
    courseDetail?.hasQuiz ||
    Boolean(courseDetail?.quizCount && courseDetail.quizCount > 0) ||
    courseDetail?.chapters?.some(
      (ch) =>
        Boolean(ch.quizId) ||
        Boolean(
          ch.quiz &&
          (!Array.isArray(ch.quiz?.questions) || ch.quiz.questions.length > 0),
        ),
    ) ||
    // 3. From locally registered chapter definitions
    registeredChapters?.some((ch) => Boolean(ch.quizId || ch.quiz)) ||
    // 4. Standalone quiz lookup
    (course?.quizId && Boolean(getQuizById(course.quizId)?.questions?.length)),
  );

  // Check whether every chapter has at least one valid authored quiz question
  const chaptersWithoutQuestions = React.useMemo(() => {
    const chapters = courseDetail?.chapters ?? [];
    if (chapters.length > 0) {
      return chapters.filter((ch) => {
        const authored = (ch.quiz?.questions ?? []).filter(
          isQuizQuestionAuthored,
        );
        if (authored.length > 0) return false;
        if (ch.quizId) {
          const loadedQuiz = getQuizById(ch.quizId);
          if (
            (loadedQuiz?.questions ?? []).filter(isQuizQuestionAuthored)
              .length > 0
          ) {
            return false;
          }
        }
        return true;
      });
    }

    if (registeredChapters && registeredChapters.length > 0) {
      return registeredChapters.filter((ch) => {
        const authored = (ch.quiz?.questions ?? []).filter(
          isQuizQuestionAuthored,
        );
        if (authored.length > 0) return false;
        if (ch.quizId) {
          const loadedQuiz = getQuizById(ch.quizId);
          if (
            (loadedQuiz?.questions ?? []).filter(isQuizQuestionAuthored)
              .length > 0
          ) {
            return false;
          }
        }
        return true;
      });
    }

    if (!hasQuiz) {
      return [{ number: 1, titleEn: "Chapter 1", titleEs: "Capítulo 1" }];
    }

    return [];
  }, [courseDetail?.chapters, registeredChapters, hasQuiz]);

  // ---------------------------------------------------------------------------
  // Station-mismatch warning helpers.
  // The backend returns a flat employee×procedure list; group it by employee so
  // the dialog can show each person, the stations they hold today, and the
  // procedures whose required stations they are missing.
  // ---------------------------------------------------------------------------
  const stationNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const s of stationList) map.set(s.id, s.name);
    return map;
  }, [stationList]);

  const mismatchGroups = React.useMemo(() => {
    const byEmployee = new Map<
      string,
      {
        employeeName: string;
        currentStations: string[];
        procedures: Array<{
          procedureId: string;
          procedureTitle: string;
          requiredStations: string[];
        }>;
      }
    >();

    for (const w of stationWarnings) {
      const emp = employees.find((e) => e.id === w.employeeId);
      const currentStations = emp
        ? emp.stations && emp.stations.length > 0
          ? emp.stations
          : (emp.station || "")
              .split(",")
              .map((s) => s.trim())
              .filter((s) => Boolean(s) && s.toLowerCase() !== "unassigned")
        : [];

      let group = byEmployee.get(w.employeeId);
      if (!group) {
        group = {
          employeeName: w.employeeName,
          currentStations,
          procedures: [],
        };
        byEmployee.set(w.employeeId, group);
      }
      group.procedures.push({
        procedureId: w.procedureId,
        procedureTitle: w.procedureTitle,
        requiredStations: w.requiredStationIds.map(
          (id) => stationNameById.get(id) || id.slice(0, 8),
        ),
      });
    }

    return Array.from(byEmployee.entries()).map(([employeeId, group]) => ({
      employeeId,
      ...group,
    }));
  }, [stationWarnings, employees, stationNameById]);

  const hasMissingQuizQuestions = chaptersWithoutQuestions.length > 0;

  const isEs = locale === "es";
  if (!open || !course) return null;

  const selectedStationIdList = stationList
    .filter(
      (s) =>
        selectedStations.has(s.name) ||
        selectedStations.has(s.name.trim()) ||
        selectedStations.has(s.id),
    )
    .map((s) => s.id);
  // Someone who cannot pick locations must not widen a saved setting.
  const sendsLocations =
    selectedLocations.size > 0 &&
    ((scope === "station" &&
      (selectedStations.size > 0 || selectedJobs.size > 0)) ||
      (scope === "everyone" &&
        (showLocationFilter || Boolean(savedFuture?.locationIds.length))));

  const describeFuture = (setting: FutureAssignment): string =>
    describeFutureAssignment(setting, {
      stations: stationList,
      jobs: jobsList,
      locations: locationsList,
      isEs,
    });
  const futureWillChange =
    savedFuture !== null &&
    alsoAssignFutureHires &&
    !isSameFutureAssignment(savedFuture, {
      scope: savedFuture.scope,
      locationIds: sendsLocations ? Array.from(selectedLocations) : [],
      jobIds: scope === "station" ? Array.from(selectedJobs) : [],
      stationIds: scope === "station" ? selectedStationIdList : [],
      isRequired,
      daysToComplete: Number(dueAt),
    });

  function handleFutureTick(checked: boolean): void {
    if (!futureScope) return;
    // Turning off something that is saved takes effect right away, so ask.
    if (!checked && savedFuture) {
      setConfirmStopFuture(futureScope);
      return;
    }
    setFutureTicks((prev) => ({ ...prev, [futureScope]: checked }));
  }

  async function handleStopFuture(): Promise<void> {
    if (!course || !confirmStopFuture || isStoppingFuture) return;
    const stopped = confirmStopFuture;
    setIsStoppingFuture(true);
    try {
      await stopFutureAssignment(course.id, stopped);
      setFutureSettings(
        (prev) => prev?.filter((setting) => setting.scope !== stopped) ?? null,
      );
      setFutureTicks((prev) => ({ ...prev, [stopped]: false }));
      toast.success(
        isEs
          ? "La asignación automática está desactivada."
          : "Automatic assignment is off.",
      );
      setConfirmStopFuture(null);
    } catch (err) {
      console.error("Failed to stop automatic assignment:", err);
      toast.error(
        isEs
          ? "No se pudo desactivar. Inténtalo de nuevo."
          : "Could not turn it off. Please try again.",
      );
    } finally {
      setIsStoppingFuture(false);
    }
  }

  function toggleStation(st: string): void {
    skipInitialScopeRequest.current = false;
    setSelectedStations((prev) => {
      const next = new Set(prev);
      if (next.has(st)) next.delete(st);
      else next.add(st);
      return next;
    });
  }

  function handleSelectAllStations(): void {
    skipInitialScopeRequest.current = false;
    const assignable = availableStations.filter(
      (st) => (stationEmployeeCounts[st] ?? 0) > 0,
    );
    setSelectedStations(new Set(assignable));
  }

  function handleDeselectAllStations(): void {
    skipInitialScopeRequest.current = false;
    setSelectedStations(new Set());
  }

  function togglePerson(id: string): void {
    if (assignedEmployeeIds.has(id)) return; // Already assigned employees cannot be re-toggled
    setSelectedPeopleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleScopeChange(nextScope: AssignScope): void {
    skipInitialScopeRequest.current = false;
    switchChoices(futureScopeOf(nextScope, everyoneRoleFilter) ?? "people");
    setScope(nextScope);
  }

  function handleEveryoneRoleFilterChange(filter: "all" | "supervisors"): void {
    skipInitialScopeRequest.current = false;
    switchChoices(futureScopeOf(scope, filter) ?? "people");
    setEveryoneRoleFilter(filter);
  }

  function handlePeopleSearchChange(search: string): void {
    skipInitialScopeRequest.current = false;
    setPeopleSearch(search);
  }

  function handleStationFilterChange(station: string): void {
    skipInitialScopeRequest.current = false;
    setStationFilter(station);
  }

  // Visible unassigned employee IDs for the select-all action
  const unassignedVisibleIds = filteredPeople
    .filter((e) => !assignedEmployeeIds.has(e.id))
    .map((e) => e.id);

  function handleSelectAllVisiblePeople(): void {
    const allSelected =
      unassignedVisibleIds.length > 0 &&
      unassignedVisibleIds.every((id) => selectedPeopleIds.has(id));

    setSelectedPeopleIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        unassignedVisibleIds.forEach((id) => next.delete(id));
      } else {
        unassignedVisibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }

  async function executeAssignment(targetIds: string[]): Promise<void> {
    if (!course || isSubmitting) return;

    const selectedStationIds =
      scope === "station" && selectedStations.size > 0
        ? selectedStationIdList
        : undefined;

    const selectedLocationIds = sendsLocations
      ? Array.from(selectedLocations)
      : undefined;

    const selectedJobIds =
      scope === "station" && selectedJobs.size > 0
        ? Array.from(selectedJobs)
        : undefined;

    if (
      targetIds.length === 0 &&
      (!selectedStationIds || selectedStationIds.length === 0) &&
      (!selectedLocationIds || selectedLocationIds.length === 0) &&
      (!selectedJobIds || selectedJobIds.length === 0) &&
      !alsoAssignFutureHires
    ) {
      return;
    }

    // Check station readiness before assignment if not already acknowledged
    if (!confirmStationMismatch && targetIds.length > 0) {
      setIsSubmitting(true);
      try {
        const readiness = await checkAssignmentReadiness(course.id, targetIds);
        if (readiness.hasMismatches && readiness.warnings.length > 0) {
          setStationWarnings(readiness.warnings);
          setConfirmStationMismatch(true);
          setIsSubmitting(false);
          return;
        }
      } catch (err) {
        console.error("Readiness check error:", err);
      }
      setIsSubmitting(false);
    }

    setIsSubmitting(true);
    try {
      const response = await assignCourse({
        courseId: course.id,
        employeeIds: targetIds,
        stationIds: selectedStationIds,
        locationIds: selectedLocationIds,
        jobIds: selectedJobIds,
        dueDays: Number(dueAt),
        scope,
        isRequired,
        alsoAssignFutureHires: scope !== "people" && alsoAssignFutureHires,
        futureScope: futureScope ?? undefined,
        mode:
          scope === "station" && assignedEmployeeIds.size > 0
            ? "replace"
            : "add",
      });

      if (response.success) {
        if (onAssigned) {
          onAssigned(response.data.assignedCount);
        }
        onClose();
      }
    } catch (err) {
      console.error("Failed to assign course:", err);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUnassignPerson(employeeId: string): Promise<void> {
    if (!course || unassigningEmployeeId) return;

    setUnassigningEmployeeId(employeeId);
    try {
      const response = await unassignCourse({
        courseId: course.id,
        employeeIds: [employeeId],
      });

      if (response.success) {
        setExistingAssignments((prev) =>
          prev.filter((a) => a.employeeId !== employeeId),
        );
        if (onAssigned) {
          onAssigned(response.data.remainingCount);
        }
      }
    } catch (err) {
      console.error("Failed to unassign employee:", err);
    } finally {
      setUnassigningEmployeeId(null);
    }
  }

  return (
    <>
      {/* Subtle blur overlay that disables clicks while redirecting */}
      {isPageRedirecting &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] backdrop-blur-[2px] bg-black/5 cursor-wait select-none pointer-events-auto" />,
          document.body,
        )}

      <Modal
        open={open && !isPageRedirecting}
        onClose={() => {
          if (!isSubmitting) onClose();
        }}
        size="xl"
        className="p-0 overflow-hidden w-full max-w-[900px] h-[94vh] sm:h-[900px] max-h-[96vh] rounded-[var(--radius-xl)] shadow-xl flex flex-col border border-[var(--color-line)] bg-[var(--color-surface)]"
      >
        <div className="flex flex-col h-full overflow-hidden">
          <AssignMainModalView
            course={course}
            locale={locale}
            isOpen={open}
            canContinue={
              !isLoadingData &&
              !isFilteringPeople &&
              !hasMissingQuizQuestions &&
              (scope === "people"
                ? Array.from(selectedPeopleIds).some(
                    (id) => !assignedEmployeeIds.has(id),
                  )
                : scope === "station"
                  ? selectedJobs.size > 0 || selectedStations.size > 0
                  : mainScopeEmployeeIds.length > 0 || alsoAssignFutureHires)
            }
            scope={scope}
            setScope={handleScopeChange}
            selectedStations={selectedStations}
            toggleStation={toggleStation}
            availableStations={availableStations}
            dueAt={dueAt}
            setDueAt={setDueAt}
            isRequired={isRequired}
            setIsRequired={setIsRequired}
            alsoAssignFutureHires={alsoAssignFutureHires}
            setAlsoAssignFutureHires={handleFutureTick}
            futureSettings={(futureSettings ?? []).map((setting) => ({
              scope: setting.scope,
              label: describeFuture(setting),
            }))}
            onStopFuture={setConfirmStopFuture}
            futureLoadFailed={futureSettings === null}
            futureChangeFrom={
              futureWillChange && savedFuture
                ? describeFuture(savedFuture)
                : null
            }
            targetEmployeeCount={mainScopeEmployeeIds.length}
            matchedAssignedCount={
              scopeEmployees.filter((person) =>
                assignedEmployeeIds.has(person.id),
              ).length
            }
            selectedPeopleCount={selectedPeopleIds.size}
            peopleContent={
              <AssignPeopleTabContent
                people={filteredPeople}
                assignedEmployeeIds={assignedEmployeeIds}
                selectedPeopleIds={selectedPeopleIds}
                togglePerson={togglePerson}
                onSelectAllVisible={handleSelectAllVisiblePeople}
                peopleSearch={peopleSearch}
                setPeopleSearch={handlePeopleSearchChange}
                stationFilter={stationFilter}
                setStationFilter={handleStationFilterChange}
                availableStations={availableStations}
                isLoading={isFilteringPeople}
                locale={locale}
                onUnassignPerson={(employeeId, name) =>
                  setConfirmUnassignPerson({ employeeId, name: name || "" })
                }
                unassigningEmployeeId={unassigningEmployeeId}
              />
            }
            isFilteringPeople={isFilteringPeople}
            chapterCount={chapterCount}
            linkedSopsCount={linkedSopsCount}
            hasQuiz={hasQuiz}
            hasMissingQuizQuestions={hasMissingQuizQuestions}
            missingChapterNumbers={chaptersWithoutQuestions.map(
              (c) => c.number,
            )}
            isLoadingData={isLoadingData}
            canManageCourses={canManage}
            canAssign={
              ((scope === "people"
                ? selectedPeopleIds.size > 0
                : mainScopeEmployeeIds.length > 0) ||
                (scope === "station" &&
                  (selectedStations.size > 0 || selectedJobs.size > 0)) ||
                (scope !== "people" && alsoAssignFutureHires)) &&
              Number.isInteger(Number(dueAt)) &&
              Number(dueAt) >= 1 &&
              !hasMissingQuizQuestions &&
              !isSubmitting &&
              !isLoadingData &&
              !isFilteringPeople
            }
            isSubmitting={isSubmitting}
            stationEmployeeCounts={stationEmployeeCounts}
            stationEmployees={stationEmployees}
            allEmployees={scopeEmployees}
            assignedEmployeeIds={assignedEmployeeIds}
            everyoneRoleFilter={everyoneRoleFilter}
            setEveryoneRoleFilter={handleEveryoneRoleFilterChange}
            locationsList={locationsList}
            selectedLocations={selectedLocations}
            toggleLocation={toggleLocation}
            jobsList={jobsList}
            selectedJobs={selectedJobs}
            toggleJob={toggleJob}
            onSelectAllStations={handleSelectAllStations}
            onDeselectAllStations={handleDeselectAllStations}
            onStartRedirect={() => setIsPageRedirecting(true)}
            onEditMissingChapter={
              onEditMissingChapter
                ? (chNum) => {
                    setIsPageRedirecting(true);
                    onEditMissingChapter(chNum);
                  }
                : undefined
            }
            onClose={onClose}
            onExecuteAssign={() =>
              executeAssignment(
                scope === "people"
                  ? Array.from(selectedPeopleIds)
                  : mainScopeEmployeeIds,
              )
            }
          />
        </div>
      </Modal>

      <ConfirmModal
        open={confirmUnassignPerson !== null}
        title={isEs ? "Desasignar empleado" : "Unassign employee"}
        description={
          confirmUnassignPerson
            ? isEs
              ? `¿Seguro que deseas desasignar a ${confirmUnassignPerson.name}? Se eliminará su progreso actual.`
              : `Are you sure you want to unassign ${confirmUnassignPerson.name}? Their current training progress will be removed.`
            : ""
        }
        confirmLabel={isEs ? "Desasignar" : "Unassign"}
        cancelLabel={isEs ? "Cancelar" : "Cancel"}
        isLoading={unassigningEmployeeId !== null}
        onConfirm={async () => {
          if (!confirmUnassignPerson) return;
          await handleUnassignPerson(confirmUnassignPerson.employeeId);
          setConfirmUnassignPerson(null);
        }}
        onClose={() => {
          if (!unassigningEmployeeId) {
            setConfirmUnassignPerson(null);
          }
        }}
      />

      <ConfirmModal
        open={confirmStopFuture !== null}
        title={
          isEs
            ? "¿Dejar de asignar automáticamente?"
            : "Stop assigning automatically?"
        }
        description={
          isEs
            ? "Las personas nuevas ya no recibirán este curso. Quienes ya lo tienen lo conservan, con su progreso."
            : "New people will no longer get this course. People who already have it keep it, with their progress."
        }
        confirmLabel={isEs ? "Desactivar" : "Turn off"}
        cancelLabel={isEs ? "Cancelar" : "Cancel"}
        isLoading={isStoppingFuture}
        onConfirm={handleStopFuture}
        onClose={() => setConfirmStopFuture(null)}
      />

      <ConfirmModal
        open={confirmStationMismatch}
        size="md"
        title={isEs ? "Aviso de estación requerida" : "Station Access Warning"}
        description={
          isEs
            ? `Hay ${stationWarnings.length} caso(s) en los que un procedimiento vinculado a este curso solo está disponible para ciertas estaciones, y los empleados que estás por asignar no pertenecen a ellas. Puedes cancelar para cambiar las estaciones de los empleados, o continuar: completar el curso les dará acceso a esos procedimientos.`
            : `There ${stationWarnings.length === 1 ? "is" : "are"} ${stationWarnings.length} case(s) where a procedure linked to this course is only available to certain stations, and the employees you are about to assign do not belong to those stations. You can cancel and change the employees' stations first, or continue — completing this course will unlock those procedures for them.`
        }
        confirmLabel={isEs ? "Continuar y Asignar" : "Proceed & Assign"}
        cancelLabel={
          isEs ? "Cancelar y revisar estaciones" : "Cancel & review stations"
        }
        isLoading={isSubmitting}
        onConfirm={async () => {
          setConfirmStationMismatch(false);
          await executeAssignment(mainScopeEmployeeIds);
        }}
        onClose={() => setConfirmStationMismatch(false)}
      >
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-warn-ink)]">
            {isEs ? "Empleados afectados" : "Affected employees"}
          </p>

          <ul className="space-y-2">
            {mismatchGroups.map((group) => (
              <li
                key={group.employeeId}
                className="rounded-[var(--radius-md)] border border-[var(--color-warn)]/40 bg-[var(--color-warn-tint)] p-3"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-semibold text-[var(--color-ink)]">
                    {group.employeeName}
                  </span>
                  <span className="text-xs text-[var(--color-ink-2)]">
                    {isEs ? "Estaciones actuales:" : "Stations now:"}
                    {group.currentStations.length > 0
                      ? group.currentStations.join(", ")
                      : isEs
                        ? " ninguna asignada"
                        : " none assigned"}
                  </span>
                </div>

                <ul className="mt-2 space-y-2">
                  {group.procedures.map((proc) => (
                    <li
                      key={proc.procedureId}
                      className="flex flex-wrap items-baseline gap-x-2 gap-y-0_5 text-xs"
                    >
                      <span className="font-medium text-[var(--color-ink)]">
                        {proc.procedureTitle}
                      </span>
                      <span className="text-[var(--color-ink-2)]">
                        {isEs ? "Requiere:" : "Requires:"}{" "}
                        <span className="font-medium text-[var(--color-warn-ink)]">
                          {proc.requiredStations.join(", ")}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </ConfirmModal>
    </>
  );
}
