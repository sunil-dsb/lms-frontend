"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { ChangeDueDateModal } from "@/components/admin/change-due-date-modal";
import type { AdminEmployee } from "@/lib/types";
import { AssignCourseModal } from "./assign-course-modal";
import { ManageSubordinatesModal } from "./manage-subordinates-modal";

interface EmployeeDetailModalsProps {
  employee: AdminEmployee;
  employeeId: string;
  targetRole: string | undefined;
  locale: string;
  isEs: boolean;
  alreadyAssignedCourseIds: string[];
  assignCourseOpen: boolean;
  onCloseAssignCourse: () => void;
  manageSubordinatesOpen: boolean;
  onCloseManageSubordinates: () => void;
  unassigningCourse: { id: string; title: string } | null;
  onCloseUnassign: () => void;
  onConfirmUnassign: () => void;
  isUnassigning: boolean;
  changeDueDate: {
    courseId: string;
    courseTitle: string;
    dueDate: string;
  } | null;
  onCloseChangeDueDate: () => void;
}

export function EmployeeDetailModals({
  employee,
  employeeId,
  targetRole,
  locale,
  isEs,
  alreadyAssignedCourseIds,
  assignCourseOpen,
  onCloseAssignCourse,
  manageSubordinatesOpen,
  onCloseManageSubordinates,
  unassigningCourse,
  onCloseUnassign,
  onConfirmUnassign,
  isUnassigning,
  changeDueDate,
  onCloseChangeDueDate,
}: EmployeeDetailModalsProps): React.ReactElement {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <>
      <AssignCourseModal
        open={assignCourseOpen}
        onClose={onCloseAssignCourse}
        employeeId={employeeId}
        employeeName={employee.name}
        alreadyAssignedCourseIds={alreadyAssignedCourseIds}
        locale={locale}
        onAssigned={() => {
          void queryClient.invalidateQueries({
            queryKey: ["employee", "training", employeeId],
          });
          void queryClient.invalidateQueries({
            queryKey: ["admin-training-progress"],
          });
          router.refresh();
        }}
      />

      {(targetRole === "supervisor" || targetRole === "manager") && (
        <ManageSubordinatesModal
          isOpen={manageSubordinatesOpen}
          onClose={onCloseManageSubordinates}
          targetEmployee={employee}
          locale={locale}
          onSuccess={() => {
            void queryClient.invalidateQueries({
              queryKey: ["employee", employeeId],
            });
          }}
        />
      )}

      <ConfirmModal
        open={Boolean(unassigningCourse)}
        onClose={onCloseUnassign}
        onConfirm={onConfirmUnassign}
        isLoading={isUnassigning}
        title={isEs ? "Desasignar curso" : "Unassign Course"}
        description={
          isEs
            ? `¿Estás seguro de que deseas desasignar "${unassigningCourse?.title ?? ""}" de ${employee.name}? El progreso del curso ya no estará activo para este empleado.`
            : `Are you sure you want to unassign "${unassigningCourse?.title ?? ""}" from ${employee.name}? Their progress will no longer be tracked.`
        }
        confirmLabel={isEs ? "Desasignar" : "Unassign"}
        variant="destructive"
      />

      {changeDueDate && (
        <ChangeDueDateModal
          open={true}
          onClose={onCloseChangeDueDate}
          courseId={changeDueDate.courseId}
          courseTitle={changeDueDate.courseTitle}
          employeeIds={[employeeId]}
          employeeName={employee.name}
          currentDueDate={changeDueDate.dueDate}
          onSuccess={() => {
            void queryClient.invalidateQueries({
              queryKey: ["employee", "training", employeeId],
            });
            void queryClient.invalidateQueries({
              queryKey: ["admin-training-progress"],
            });
            onCloseChangeDueDate();
          }}
        />
      )}
    </>
  );
}
