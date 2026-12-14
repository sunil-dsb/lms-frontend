import type { AdminEmployee } from "../types";
import type { CourseAssignmentRow } from "@/services/courses/types";
import type { MockEmployee } from "../mock-training";
import {
  assignCourseApi,
  unassignCourseApi,
  fetchCourseAssignmentsApi,
} from "@/services/courses/api";
import { COURSES_ENDPOINTS } from "@/services/courses/endpoints";
import { fetchEmployees } from "@/services/employees/api";
import type { EmployeeFilterOptions } from "@/services/employees/types";
import http from "../http";

export const TRAINING_ENDPOINTS = {
  COURSES: "/training/courses",
  COURSE_ASSIGNMENTS: (courseId: string) =>
    `/training/courses/${courseId}/assignments`,
  ASSIGN: "/training/assignments",
  EMPLOYEES: "/training/employees",
} as const;

export interface AssignCoursePayload {
  courseId: string;
  employeeIds: string[];
  stationIds?: string[];
  locationIds?: string[];
  jobIds?: string[];
  dueAt?: string;
  dueDays?: number;
  scope?: "everyone" | "station" | "people";
  isRequired?: boolean;
  alsoAssignFutureHires?: boolean;
  futureScope?: "everyone" | "supervisors_only" | "role_station";
  mode?: "add" | "replace";
}

export interface AssignCourseResponse {
  success: boolean;
  message?: string;
  data: {
    courseId: string;
    assignedCount: number;
    assignments: CourseAssignmentRow[];
  };
}

export interface UnassignCoursePayload {
  courseId: string;
  employeeIds: string[];
}

export interface UnassignCourseResponse {
  success: boolean;
  message?: string;
  data: {
    courseId: string;
    unassignedCount: number;
    remainingCount: number;
  };
}

export interface TrainingEmployeesResponse {
  success: boolean;
  data: MockEmployee[];
}

export interface CourseAssignmentsResponse {
  success: boolean;
  data: CourseAssignmentRow[];
}

/**
 * Fetch assignments for a specific training course from live database.
 */
export async function fetchCourseAssignments(
  courseId: string,
): Promise<CourseAssignmentsResponse> {
  try {
    const data = await fetchCourseAssignmentsApi(courseId);
    return {
      success: true,
      data: Array.isArray(data) ? data : [],
    };
  } catch (err) {
    console.error("Backend course assignments error:", err);
    return {
      success: false,
      data: [],
    };
  }
}

interface AssignableEmployeeItem extends AdminEmployee {
  stations?: Array<{ id: string; name: string }>;
  resolvedStations?: Array<{ id: string; name: string }>;
  avatar?: string;
  jobIds?: string[];
  jobs?: Array<{ id: string; name: string }>;
}

/**
 * Fetch assignable employees for training from live database.
 */
export async function fetchAssignableEmployees(
  filters: EmployeeFilterOptions = {},
): Promise<TrainingEmployeesResponse> {
  try {
    const pageSize = 100;
    const firstPage = await fetchEmployees({
      ...filters,
      page: 1,
      limit: pageSize,
    });
    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.max(0, firstPage.meta.totalPages - 1) },
        (_, index) =>
          fetchEmployees({ ...filters, page: index + 2, limit: pageSize }),
      ),
    );
    // The backend accepts both `active` and `pending` employees in one
    // assign batch (only `deactivated` is rejected), so new hires who have
    // not activated their account yet get pre-assigned training and see it
    // the moment they log in.
    //
    // Managers are excluded on purpose: there is no training-assignment flow
    // for them yet, so they must not show up in the Everyone / station /
    // People pickers either.
    const assignable = [firstPage, ...remainingPages]
      .flatMap((res) => res?.employees || [])
      .filter(
        (emp) =>
          emp.status !== "deactivated" &&
          emp.role !== "manager" &&
          emp.role !== "super_admin",
      );

    const liveEmployees: MockEmployee[] = assignable.map((emp) => {
      const stationList: Array<{ id: string; name: string }> =
        (emp as AssignableEmployeeItem).stations ||
        (emp as AssignableEmployeeItem).resolvedStations ||
        [];
      const stationNames = stationList
        .map((s) => s.name.trim())
        .filter(Boolean);
      const displayStation =
        stationNames.length > 0 ? stationNames.join(", ") : "Unassigned";

      return {
        id: emp.id,
        name: emp.name,
        role:
          emp.role === "supervisor"
            ? "supervisor"
            : emp.role === "manager" || emp.role === "super_admin"
              ? "manager"
              : "employee",
        status: (emp.status === "pending" ? "pending" : "active") as
          "active" | "pending",
        station: displayStation,
        stations: stationNames,
        locationId: emp.locationId || "loc-roma",
        jobIds:
          (emp as AssignableEmployeeItem).jobIds ||
          (emp as AssignableEmployeeItem).jobs?.map((j) => j.id) ||
          [],
        avatar: (emp as AssignableEmployeeItem).avatar,
      };
    });

    return {
      success: true,
      data: liveEmployees,
    };
  } catch (err) {
    console.error("Failed to fetch assignable employees:", err);
    return {
      success: false,
      data: [],
    };
  }
}

/**
 * Assign a course to employees with due date.
 */
export async function assignCourse(
  payload: AssignCoursePayload,
): Promise<AssignCourseResponse> {
  const result = await assignCourseApi(
    payload.courseId,
    payload.employeeIds,
    undefined,
    payload.mode ?? "add",
    payload.isRequired ?? false,
    payload.stationIds,
    payload.locationIds,
    payload.jobIds,
    payload.dueDays,
    payload.alsoAssignFutureHires,
    payload.futureScope,
  );

  return {
    success: true,
    message: `Successfully assigned course to ${result.assignedCount} employees`,
    data: {
      courseId: payload.courseId,
      assignedCount: result.assignedCount,
      assignments: [],
    },
  };
}

/**
 * Unassign employees from a training course.
 */
export async function unassignCourse(
  payload: UnassignCoursePayload,
): Promise<UnassignCourseResponse> {
  const result = await unassignCourseApi(payload.courseId, payload.employeeIds);

  return {
    success: true,
    message: `Successfully unassigned ${result.unassignedCount} employee(s)`,
    data: result,
  };
}

export interface AssignmentWarning {
  employeeId: string;
  employeeName: string;
  procedureId: string;
  procedureTitle: string;
  requiredStationIds: string[];
}

export interface AssignmentReadinessResponse {
  hasMismatches: boolean;
  warnings: AssignmentWarning[];
}

/**
 * Validates course assignment against procedure station requirements.
 */
export async function checkAssignmentReadiness(
  courseId: string,
  employeeIds: string[],
): Promise<AssignmentReadinessResponse> {
  try {
    // NOTE: must go through the shared `http` client (baseURL = NEXT_PUBLIC_API_BASE,
    // e.g. http://localhost:8000). A relative fetch("/api/v1/...") resolves against the
    // Next.js origin (localhost:3000) where no /api/v1 proxy exists, so it always 404'd
    // and the fail-soft branch below silently reported "no mismatches".
    const { data } = await http.post<{
      success: boolean;
      message: string;
      data: AssignmentReadinessResponse;
    }>(COURSES_ENDPOINTS.ASSIGNMENT_READINESS(courseId), { employeeIds });
    return data.data || { hasMismatches: false, warnings: [] };
  } catch (err) {
    console.error("Failed to check assignment readiness:", err);
    return { hasMismatches: false, warnings: [] };
  }
}
