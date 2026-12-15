import type { AccessLevel } from "@/lib/types";

export interface FieldErrors {
  name?: string;
  email?: string;
  locationId?: string;
  accessLevel?: string;
  roleIds?: string;
  stationIds?: string;
  employeeCode?: string;
  languagePref?: string;
  startDate?: string;
  hourlyRate?: string;
  supervisorIds?: string;
  managerIds?: string;
}

export interface FormState {
  name: string;
  email: string;
  locationId: string;
  accessLevel: AccessLevel | undefined;
  roleIds: string[];
  stationIds: string[];
  employeeCode: string;
  languagePref: "en" | "es";
  startDate: string;
  hourlyRate: string;
  // Dynamic Reporting
  supervisorIds: string[];
  managerIds: string[];
  subordinateIds: string[];
}

export const MAX_NAME_LENGTH = 100;
export const MIN_NAME_LENGTH = 2;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const SIN_REGEX = /^\d{9}$/;
export const MASKED_SIN_REGEX = /^\*{3}-?\*{3}-?\d{3}$/;

export function isMaskedSin(val: string): boolean {
  return MASKED_SIN_REGEX.test(val.trim());
}
export const HOURLY_RATE_REGEX = /^\d{1,4}(\.\d{1,2})?$/;

/**
 * Validates international / North American phone numbers:
 * - 10 to 15 digits
 * - Allows optional leading + and separators: spaces, hyphens, parentheses, dots
 * - Rejects non-phone symbols and repeating dummy digits (e.g. 0000000000)
 */
export function isValidPhoneNumber(val: string): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!/^\+?[0-9\s\-().]{10,25}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  return true;
}

/**
 * Validates calendar date string in YYYY-MM-DD format (checks real calendar days, e.g. Feb 31 invalid)
 */
export function isValidDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const parts = dateStr.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return false;
  const d = new Date(year, month - 1, day);
  return (
    d.getFullYear() === year &&
    d.getMonth() === month - 1 &&
    d.getDate() === day
  );
}

export function validateEmployeeForm(
  form: FormState,
  t: (key: string) => string,
): {
  isValid: boolean;
  errors: FieldErrors;
  firstError: string | null;
} {
  const errs: FieldErrors = {};
  let firstErr: string | null = null;

  const setErr = (field: keyof FieldErrors, msg: string) => {
    errs[field] = msg;
    if (!firstErr) firstErr = msg;
  };

  // 1. Employee Details
  const trimmedName = form.name.trim();
  if (!trimmedName) {
    setErr("name", t("errorNeedName") || "Employee name is required");
  } else if (
    trimmedName.length < MIN_NAME_LENGTH ||
    trimmedName.length > MAX_NAME_LENGTH
  ) {
    setErr(
      "name",
      t("errorNameLength") ||
        `Employee name must be between ${MIN_NAME_LENGTH} and ${MAX_NAME_LENGTH} characters.`,
    );
  } else if (!/^[\p{L}\s.'-]+$/u.test(trimmedName)) {
    setErr(
      "name",
      "Employee name can only contain letters, spaces, hyphens, apostrophes, and periods.",
    );
  }

  const trimmedEmail = form.email.trim();
  if (!trimmedEmail) {
    setErr("email", t("errorNeedEmail") || "Email address is required");
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    setErr(
      "email",
      t("errorInvalidEmail") || "Please enter a valid email address",
    );
  }

  if (!form.locationId) {
    setErr(
      "locationId",
      t("errorNeedLocation") || "Location selection is required",
    );
  }

  // 2. Role & Hierarchy
  if (!form.accessLevel) {
    setErr(
      "accessLevel",
      t("errorNeedAccessLevel") || "Role level is required",
    );
  }

  // Job roles and stations are only relevant and required for kitchen employees
  if (form.accessLevel === "employee") {
    if (form.roleIds.length === 0) {
      setErr(
        "roleIds",
        t("errorNeedJobRole") || "At least one job role is required",
      );
    }

    if (form.stationIds.length === 0) {
      setErr("stationIds", "At least one kitchen station is required");
    }

    const hasSupervisors = form.supervisorIds.length > 0;
    const hasManagers = form.managerIds.length > 0;
    if (!hasSupervisors && !hasManagers) {
      setErr(
        "supervisorIds",
        "At least one reporting supervisor or manager is required for employees",
      );
    }
    if (hasSupervisors && hasManagers) {
      setErr(
        "managerIds",
        "An employee cannot have both direct supervisors and direct managers",
      );
    }
  }

  if (form.accessLevel === "supervisor" && form.managerIds.length === 0) {
    setErr(
      "managerIds",
      "At least one reporting manager is required for supervisors",
    );
  }

  // 3. Employment Details (Admin fields)
  const trimmedStartDate = form.startDate.trim();
  if (!trimmedStartDate) {
    setErr("startDate", "Start / joining date is required");
  } else if (!isValidDate(trimmedStartDate)) {
    setErr("startDate", "Start date must be a valid date in YYYY-MM-DD format");
  }

  // 4. Employee Code - OPTIONAL FIELD
  const trimmedCode = form.employeeCode.trim();
  if (trimmedCode && trimmedCode.length !== 6) {
    setErr(
      "employeeCode",
      t("errorNeedCode") || "Employee code must be exactly 6 characters",
    );
  }

  return {
    isValid: Object.keys(errs).length === 0,
    errors: errs,
    firstError: firstErr,
  };
}
