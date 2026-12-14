import type { Employee } from "@/lib/types";

type SupervisorGateEmployee = Pick<
  Employee,
  "role" | "supervisorPortalUnlocked"
>;

/**
 * Supervisors are locked until they finish their own assigned training.
 * Missing/undefined flag is treated as locked so an older payload cannot
 * accidentally open the team and course-assignment areas.
 */
export function isSupervisorPortalLocked(
  employee: SupervisorGateEmployee,
): boolean {
  return (
    employee.role?.toLowerCase() === "supervisor" &&
    employee.supervisorPortalUnlocked !== true
  );
}
