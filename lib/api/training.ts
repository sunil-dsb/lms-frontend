import type { AdminEmployee } from "../types";
import type { CourseAssignmentRow } from "@/services/courses/types";
import type { MockEmployee } from "../mock-training";
import {
  assignCourseApi,
  unassignCourseApi,
  fetchCourseAssignmentsApi,
} from "@/services/courses/api";
import { fetchEmployees } from "@/services/employees/api";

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
  scope?: "everyone" | "station" | "people";
  isRequired?: boolean;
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
export async function fetchAssignableEmployees(): Promise<TrainingEmployeesResponse> {
  try {
    const res = await fetchEmployees();
    // The backend accepts both `active` and `pending` employees in one
    // assign batch (only `deactivated` is rejected), so new hires who have
    // not activated their account yet get pre-assigned training and see it
    // the moment they log in.
    const assignable = (res?.employees || []).filter(
      (emp) => emp.status !== "deactivated",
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
        role: emp.role === "manager" ? "manager" : "employee",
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
    payload.dueAt,
    "add",
    payload.isRequired ?? false,
    payload.stationIds,
    payload.locationIds,
    payload.jobIds,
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
    const res = await fetch(
      `/api/v1/courses/${courseId}/assignment-readiness`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeIds }),
      },
    );
    if (!res.ok) {
      return { hasMismatches: false, warnings: [] };
    }
    const json = await res.json();
    return json.data || { hasMismatches: false, warnings: [] };
  } catch (err) {
    console.error("Failed to check assignment readiness:", err);
    return { hasMismatches: false, warnings: [] };
  }
}
