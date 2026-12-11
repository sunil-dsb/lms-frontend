import { redirect } from "next/navigation";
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

/** Server-side route guard for supervisor-only gated areas. */
export function redirectIfSupervisorPortalLocked(
  locale: string,
  employee: SupervisorGateEmployee,
): void {
  if (isSupervisorPortalLocked(employee)) {
    redirect(`/${locale}/admin/my-training`);
  }
}
