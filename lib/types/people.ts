export const ROLES = [
  "super_admin",
  "manager",
  "supervisor",
  "employee",
] as const;
export type SystemRole = (typeof ROLES)[number];
export type EmployeeRole = (typeof ROLES)[number] | "admin";
export type ClearanceLevel = "general" | "station" | "confidential" | "master";
export type LanguagePref = "en" | "es";
export type EmployeeStatus = "pending" | "active" | "deactivated";
export type AccessLevel = "employee" | "supervisor" | "manager";
export type Gender = "male" | "female" | "other" | "prefer_not_to_say";

export interface Employee {
  id: string;
  name: string;
  email?: string | null;
  locationId: string;
  employeeCode?: string | null;
  locationName?: string | null;
  accessLevel?: AccessLevel;
  roleIds: string[];
  jobIds?: string[];
  stationIds: string[];
  role: EmployeeRole;
  languagePref: LanguagePref;
  status?: EmployeeStatus;
  profileCompleted?: boolean;
  roleClearance?: ClearanceLevel | null;
  createdAt?: string;
  dateOfBirth?: string | null;
  fathersName?: string | null;
  gender?: Gender | null;
  address?: string | null;
  phoneNumber?: string | null;
  emergencyContactName?: string | null;
  emergencyContactRelation?: string | null;
  emergencyContactPhone?: string | null;
  startDate?: string | null;
  sinNumber?: string | null;
  hourlyRate?: string | number | null;
  supervisors?: Array<{ id: string; name: string; email?: string | null }>;
  managers?: Array<{ id: string; name: string; email?: string | null }>;
  supervisorIds?: string[];
  managerIds?: string[];
  subordinates?: Array<{
    id: string;
    name: string;
    email?: string | null;
    role?: string;
    status?: string;
    stationNames?: string[];
    employeeCount?: number;
  }>;
  subordinateIds?: string[];
  directEmployees?: Array<{
    id: string;
    name: string;
    email?: string | null;
    role?: string;
    status?: string;
    stationNames?: string[];
  }>;
  directEmployeeIds?: string[];
  /** Denormalised names from GET /api/auth/me � prefer these over extra lookups. */
  stations?: Array<{ id: string; name: string }>;
  jobs?: Array<{ id: string; name: string }>;
  /**
   * Supervisors start locked and unlock team/course-assignment access after
   * completing their assigned training. Managers/admins are always treated
   * as unlocked. Omitted in older payloads ? treated as locked.
   */
  supervisorPortalUnlocked?: boolean;
}
export interface Role {
  id: string;
  name: string;
  clearanceLevel: ClearanceLevel;
  stationIds: string[];
  createdAt: string;
}

export interface Station {
  id: string;
  name: string;
  // Backend `stations` rows carry only `{ id, name }` � no location scoping,
  // sort order, or archive flag. The extras below are legacy UI-only fields
  // kept optional so older call sites still compile; new code must not rely
  // on them (fetchStations no longer fabricates them).
  locationId?: string;
  sortOrder?: number;
  isArchived?: boolean;
}

export interface Location {
  id: string;
  name: string;
}

export interface InviteResult {
  url: string;
  code: string;
  expiresAt: string;
}

export interface AdminEmployee extends Employee {
  employeeCode: string | null;
  status: EmployeeStatus;
  createdAt: string;
  deactivatedAt: string | null;
  locationName: string | null;
  /** Billed email. Optional because the create flow in
   *  `lib/api.ts ? createEmployee` accepts an optional email � records
   *  seeded by the legacy mock layer carry no email until the next edit.
   *  The list page renders the value as a plain address when present and
   *  "No email on file" italic otherwise; the detail page falls back to `�`. */
  email?: string | null;
  /** Highest clearance level across all assigned job roles, surfaced in
   *  the admin list. `null` when the employee has no job roles. */
  roleClearance: ClearanceLevel | null;
  /** Active magic-link invite URL. Returned by the backend for `pending`
   *  employees (GET detail + PUT when an email change re-invites). */
  inviteUrl?: string;
  hasOverdueTraining?: boolean;
  overdueCourses?: Array<{
    id: string;
    titleEn: string;
    titleEs: string;
    dueDate: string;
  }>;
}

export interface CreateEmployeeInput {
  name: string;
  email?: string | null;
  locationId: string;
  /** LMS access tier. Required. 'manager' or 'supervisor' implies elevated permissions;
   *  'admin' is not assignable through the employee invite flow. */
  accessLevel: AccessLevel;
  role?: EmployeeRole;
  /** One or more job roles (Line Cook, Prep Cook, ...). The first entry
   *  is treated as the employee's primary role. */
  roleIds: string[];
  /** Zero or more station ids. Stations are scoped to `locationId`. */
  stationIds?: string[];
  employeeCode?: string | null;
  languagePref?: LanguagePref;
  dateOfBirth?: string | null;
  fathersName?: string | null;
  gender?: Gender | null;
  address?: string | null;
  phoneNumber?: string | null;
  emergencyContactName?: string | null;
  emergencyContactRelation?: string | null;
  emergencyContactPhone?: string | null;
  startDate?: string | null;
  sinNumber?: string | null;
  hourlyRate?: string | number | null;
  supervisorIds?: string[];
  managerIds?: string[];
  subordinateIds?: string[];
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    lockedUntil?: string;
    /** Per-field validation details (paths + messages) returned by the
     *  backend on `INVALID_INPUT`. */
    details?: { path: string; message: string }[];
  };
}

// ============================================================================
// Settings CRUD inputs (mirror backend service input shapes)
// ============================================================================

export interface CreateStationInput {
  name: string;
  // Legacy UI-only extras � stripped before POST (backend accepts `{ name }`).
  locationId?: string;
  sortOrder?: number;
}

export interface UpdateStationInput {
  name?: string;
  // Legacy UI-only extras � never sent (backend PATCH accepts `{ name }`).
  sortOrder?: number;
  isArchived?: boolean;
}

export interface CreateRoleInput {
  name: string;
  // No backend equivalent (`jobs` carry `stationIds`, not a clearance tier).
  // Kept optional for backward compatibility; new code sends `stationIds`.
  clearanceLevel?: ClearanceLevel;
  /** Stations this role works on. Empty array = "any station". */
  stationIds?: string[];
}

export interface UpdateRoleInput {
  name?: string;
  clearanceLevel?: ClearanceLevel;
  stationIds?: string[];
}

export interface CreateLocationInput {
  name: string;
}

export interface UpdateLocationInput {
  name: string;
}

// ============================================================================
// Library � procedures (SOPs, recipes, training chapters)
// ============================================================================
