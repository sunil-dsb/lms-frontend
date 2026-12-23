"use client";

import * as React from "react";
import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  LuBriefcase,
  LuCalendar,
  LuCheck,
  LuClock,
  LuCopy,
  LuPencil,
  LuPlus,
  LuShieldAlert,
  LuTrash2,
  LuUser,
  LuUsers,
} from "react-icons/lu";
import { BackLink } from "@/components/admin/back-link";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import {
  CountBadge,
  StatusPill,
  type StatusTone,
} from "@/components/ui/status-pill";
import { Meter } from "@/components/ui/meter";
import { IconTile } from "@/components/ui/icon-tile";
import { ChipStack } from "@/components/admin/chip-stack";
import { FormSection } from "@/components/admin/form-section";
import {
  summariseTraining,
  trainingStatusTone,
} from "@/components/admin/training-summary";
import { EmployeeRowActions } from "../employee-row-actions";
import { AssignCourseModal } from "./assign-course-modal";
import { ManageSubordinatesModal } from "./manage-subordinates-modal";
import { ConfirmModal } from "@/components/ui/confirm-modal";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchEmployeeById,
  fetchEmployeeTraining,
  updateEmployeeSubordinates,
} from "@/services/employees/api";
import { unassignCourseApi } from "@/services/courses/api";
import { ChangeDueDateModal } from "@/components/admin/change-due-date-modal";

import { useMe } from "@/services/auth/hooks";
import {
  canAssignCourses,
  formatSystemRole,
  isManager,
  isSuperAdmin,
  isSupervisor,
} from "@/lib/rbac";
import { EMPLOYEES_UPDATED_EVENT } from "@/services/employees/types";
import type {
  AdminEmployee,
  Procedure,
  TrainingAssignmentRow,
  TrainingAssignmentStatus,
} from "@/lib/types";

interface EmployeeDetailClientProps {
  locale: string;
  id?: string;
}

export function EmployeeDetailClient({
  locale,
  id: propId,
}: EmployeeDetailClientProps): React.ReactElement {
  const params = useParams<{ id: string }>();
  const id = propId ?? params.id;
  const router = useRouter();
  const t = useTranslations("admin");
  const isEs = locale === "es";
  const { employee: me } = useMe();

  // The detail API is the ONE source for this page — called client-side
  // so the request is visible in the Network tab. React Query dedupes
  // StrictMode's double-mount into a single request and caches the
  // result for the session. Always live data: the backend returns the
  // active `inviteUrl` for pending employees, merged here so the banner
  // below can offer it for copy.
  const queryClient = useQueryClient();
  const employeeQuery = useQuery({
    queryKey: ["employee", id],
    enabled: Boolean(id),
    queryFn: async (): Promise<AdminEmployee> => {
      const res = await fetchEmployeeById(id);
      if (res.employee) {
        return res.inviteUrl
          ? { ...res.employee, inviteUrl: res.inviteUrl }
          : res.employee;
      }
      throw new Error("Employee not found");
    },
  });
  const employee = employeeQuery.data ?? null;

  const targetRole = employee?.role?.toLowerCase();
  const isSuper = isSuperAdmin(me?.role);
  const isMgr = isManager(me?.role);
  const isSuperv = isSupervisor(me?.role);

  // Can view confidential HR and payroll details (Date of birth, Address, Father's Name, Hourly Rate, SIN Number):
  // Super Admin and Manager only. Supervisors on kitchen floor do not manage payroll or personal files.
  const canViewConfidential = isSuper || isMgr;

  // Can manage subordinates for this supervisor/manager:
  // - Super Admin: can manage any supervisor or manager
  // - Manager: can manage subordinates for supervisors in their location
  const canManageSubordinates = useMemo(() => {
    if (!employee || !me) return false;
    if (isSuper) {
      return targetRole === "supervisor" || targetRole === "manager";
    }
    if (isMgr) {
      if (targetRole === "supervisor") {
        if (!me.locationId || !employee.locationId) return true;
        return me.locationId === employee.locationId;
      }
    }
    return false;
  }, [employee, me, isSuper, isMgr, targetRole]);

  // Can edit this employee:
  // 1. Super Admin: can edit all employees
  // 2. Manager: can only edit subordinates (supervisors and employees) in their assigned location.
  //    Cannot edit other managers, cannot edit themselves from here.
  // 3. Supervisor / Employee: cannot edit anyone (view-only).
  const canEditThisEmployee = useMemo(() => {
    if (!employee || !me) return false;
    if (isSuper) return true;
    if (isMgr) {
      if (employee.id === me.id) return false;
      if (
        targetRole === "manager" ||
        targetRole === "super_admin" ||
        targetRole === "admin"
      )
        return false;
      if (
        me.locationId &&
        employee.locationId &&
        me.locationId !== employee.locationId
      )
        return false;
      return true;
    }
    return false;
  }, [employee, me, isSuper, isMgr, targetRole]);

  // Can assign courses to this employee:
  // 1. Super Admin: can assign courses to anyone
  // 2. Manager: can assign to subordinates in their location (cannot assign to themselves or other managers)
  // 3. Supervisor: can assign to subordinates in their shift
  const canAssignToThisEmployee = useMemo(() => {
    if (!employee || !me) return false;
    if (!canAssignCourses(me.role)) return false;
    // Temporary: there is no training-assignment flow for managers yet, so
    // never offer Assign Course / due-date / unassign controls on a manager.
    // (Kept as a guard instead of deleting the buttons so this is easy to
    // re-enable once the manager flow exists.)
    if (
      targetRole === "manager" ||
      targetRole === "super_admin" ||
      targetRole === "admin"
    )
      return false;
    if (isSuper) return true;
    if (isMgr) {
      if (employee.id === me.id) return false;
      if (
        targetRole === "manager" ||
        targetRole === "super_admin" ||
        targetRole === "admin"
      )
        return false;
      if (
        me.locationId &&
        employee.locationId &&
        me.locationId !== employee.locationId
      )
        return false;
      return true;
    }
    if (isSuperv) {
      if (employee.id === me.id) return false;
      if (
        targetRole === "supervisor" ||
        targetRole === "manager" ||
        targetRole === "super_admin" ||
        targetRole === "admin"
      )
        return false;
      return true;
    }
    return false;
  }, [employee, me, isSuper, isMgr, isSuperv, targetRole]);

  React.useEffect(() => {
    if (!id) return;
    const refresh = (): void => {
      void queryClient.invalidateQueries({ queryKey: ["employee", id] });
      void queryClient.invalidateQueries({
        queryKey: ["employee", "training", id],
      });
    };
    window.addEventListener("storage", refresh);
    window.addEventListener(EMPLOYEES_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(EMPLOYEES_UPDATED_EVENT, refresh);
    };
  }, [id, queryClient]);

  // Label + edit-modal catalogs come from the shared TanStack Query cache
  // (staleTime 0, always fresh): concurrent views still share one in-flight
  // jobs/stations/locations call, and every mount refetches so the data is
  // never stale.

  const [assignCourseOpen, setAssignCourseOpen] = useState(false);
  const [manageSubordinatesOpen, setManageSubordinatesOpen] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [unassigningCourse, setUnassigningCourse] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isUnassigning, setIsUnassigning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [changeDueDate, setChangeDueDate] = useState<{
    courseId: string;
    courseTitle: string;
    dueDate: string;
  } | null>(null);

  function openEdit(): void {
    if (!employee || !canEditThisEmployee) return;
    router.push(`/${locale}/admin/employees/${employee.id}/edit`);
  }

  async function copyInvite(): Promise<void> {
    if (!employee?.inviteUrl) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(employee.inviteUrl);
      ok = true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = employee.inviteUrl;
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch {
        ok = false;
      }
    }
    setCopied(ok);
  }

  const [emailCopied, setEmailCopied] = useState(false);

  async function copyEmailAddress(): Promise<void> {
    if (!employee?.email) return;
    try {
      await navigator.clipboard.writeText(employee.email);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
      toast.success(isEs ? "Correo copiado." : "Email copied.");
    } catch {
      toast.error(
        isEs ? "No se pudo copiar el correo." : "Failed to copy email.",
      );
    }
  }

  const [roleLabels, stationLabels] = useMemo(() => {
    if (!employee) return [[], []];
    const denormJobs = Array.isArray(employee.jobs) ? employee.jobs : [];
    const denormStations = Array.isArray(employee.stations)
      ? employee.stations
      : [];
    return [
      denormJobs.map((j) => j.name).filter(Boolean),
      denormStations.map((s) => s.name).filter(Boolean),
    ];
  }, [employee]);

  const resolvedLocationName = employee?.locationName ?? "";

  const [activeTab, setActiveTab] = useState<"overview" | "team" | "training">(
    "overview",
  );

  // Training for this person — dedicated admin endpoint
  // (GET /api/v1/employees/:id/training). Separate query from the employee
  // record so it refetches independently and stays cached keyed by id.
  // Managers do not have assigned trainings.
  const trainingQuery = useQuery({
    queryKey: ["employee", "training", id],
    enabled: Boolean(id) && employee?.role !== "manager",
    queryFn: () => fetchEmployeeTraining(id),
  });

  // The API returns one raw row per assigned course; the view consumes the
  // shared TrainingAssignmentRow shape (same picking logic as the employee
  // list), so adapt here. Only course title + chapter counts are rendered —
  // the rest of the Procedure surface is not part of this view, hence the
  // narrowed cast.
  const trainingRows: TrainingAssignmentRow[] = useMemo(() => {
    return (trainingQuery.data ?? []).map((row) => ({
      assignment: {
        id: row.assignmentId,
        courseId: row.courseId,
        employeeId: id ?? "",
        assignedAt: row.assignedAt,
        dueAt: row.dueDate,
        status:
          row.status === "complete"
            ? "complete"
            : row.status === "in_progress"
              ? "in_progress"
              : row.status === "not_started"
                ? "not_started"
                : "due",
        completedStepIds: [],
        quizPassedAt: null,
        acknowledgedAt: row.courseCompletedAt,
        isOverridden: row.isOverridden,
      },
      course: {
        id: row.courseId,
        titleEn: row.titleEn,
        titleEs: row.titleEs,
        purposeEn: row.purposeEn,
        purposeEs: row.purposeEs,
        chapterCount: row.chapterCount,
        completedChapterCount: row.completedChapterCount,
      } as unknown as Procedure,
      effectiveStatus: row.status,
    }));
  }, [trainingQuery.data, id]);
  const trainingSummary = summariseTraining(trainingRows);

  async function handleUnassign(): Promise<void> {
    if (!id || !unassigningCourse) return;
    setIsUnassigning(true);
    try {
      await unassignCourseApi(unassigningCourse.id, [id]);
      await queryClient.invalidateQueries({
        queryKey: ["employee", "training", id],
      });
      setUnassigningCourse(null);
    } catch (err) {
      console.error("Failed to unassign course:", err);
    } finally {
      setIsUnassigning(false);
    }
  }

  async function handleRemoveTeamMember(memberId: string): Promise<void> {
    if (!employee || !canManageSubordinates) return;
    const currentIds = employee.subordinates?.map((sub) => sub.id) ?? [];
    const nextIds = currentIds.filter((currentId) => currentId !== memberId);
    setRemovingMemberId(memberId);
    try {
      await updateEmployeeSubordinates(employee.id, nextIds);
      await queryClient.invalidateQueries({ queryKey: ["employee", id] });
      toast.success(
        isEs
          ? "Miembro del equipo eliminado."
          : "Team member removed from the team.",
      );
    } catch (err) {
      const fallback = isEs
        ? "No se pudo quitar al miembro del equipo."
        : "Failed to remove the team member.";
      toast.error(err instanceof Error && err.message ? err.message : fallback);
    } finally {
      setRemovingMemberId(null);
    }
  }

  const statusTone: StatusTone =
    employee?.status === "active"
      ? "ok"
      : employee?.status === "pending"
        ? "warn"
        : "bad";

  const joinedLabel = employee?.createdAt
    ? new Date(employee.createdAt).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  const managerSupervisorCount = employee?.subordinates?.length ?? 0;
  const managerDirectEmployeeCount = employee?.directEmployees?.length ?? 0;
  const teamMemberCount =
    employee?.role === "manager"
      ? managerSupervisorCount + managerDirectEmployeeCount
      : employee?.role === "supervisor"
        ? managerSupervisorCount
        : 0;

  const reportTargets =
    employee?.role === "employee"
      ? (employee.supervisors?.length ?? 0) > 0
        ? (employee.supervisors ?? [])
        : (employee.managers ?? [])
      : [];

  const nextTrainingDue = (() => {
    const nextDue = trainingRows
      .filter((row) => row.effectiveStatus !== "complete")
      .map((row) => row.assignment.dueAt)
      .filter((due): due is string => Boolean(due))
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
    if (!nextDue) {
      return {
        label: isEs ? "Sin fecha límite" : "None",
        tone: "default" as const,
      };
    }
    const diffDays =
      (new Date(nextDue).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return {
      label: new Date(nextDue).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      tone:
        diffDays < 0
          ? ("bad" as const)
          : diffDays <= 3
            ? ("warn" as const)
            : ("default" as const),
    };
  })();

  const headerStats: Array<{
    label: string;
    value: string;
    tone?: "default" | "warn" | "bad";
    meterPercent?: number;
  }> = [];
  if (employee) {
    if (employee.role === "manager") {
      headerStats.push({
        label: isEs ? "Supervisores" : "Supervisors",
        value: String(managerSupervisorCount),
      });
      headerStats.push({
        label: isEs ? "Empleados directos" : "Direct employees",
        value: String(managerDirectEmployeeCount),
      });
    } else if (employee.role === "supervisor") {
      headerStats.push({
        label: isEs ? "Empleados" : "Employees",
        value: String(managerSupervisorCount),
      });
      headerStats.push({
        label: isEs ? "Progreso de capacitación" : "Training completion",
        value: trainingSummary.total > 0 ? `${trainingSummary.share}%` : "—",
        meterPercent:
          trainingSummary.total > 0 ? trainingSummary.share : undefined,
      });
    } else if (employee.role === "employee") {
      headerStats.push({
        label: isEs ? "Capacitación" : "Training",
        value: isEs
          ? `${trainingSummary.complete} de ${trainingSummary.total} hechos`
          : `${trainingSummary.complete} of ${trainingSummary.total} done`,
        meterPercent: trainingSummary.total > 0 ? trainingSummary.share : 0,
      });
      headerStats.push({
        label: isEs ? "Se unió" : "Joined",
        value: joinedLabel,
      });
    } else {
      headerStats.push({
        label: isEs ? "Progreso de capacitación" : "Training completion",
        value: trainingSummary.total > 0 ? `${trainingSummary.share}%` : "—",
        meterPercent:
          trainingSummary.total > 0 ? trainingSummary.share : undefined,
      });
    }
  }
  const headerStatsGridClass = "grid-cols-2";

  if (employeeQuery.isError) {
    const errorMsg =
      employeeQuery.error instanceof Error
        ? employeeQuery.error.message
        : isEs
          ? "No tienes permiso para ver a este empleado o no existe."
          : "You do not have permission to view this employee or they do not exist.";

    return (
      <div className="mx-auto max-w-page space-y-6 pb-12">
        <BackLink href={`/${locale}/admin/employees`}>
          {t("backToList")}
        </BackLink>
        <Card className="p-8 text-center max-w-note mx-auto">
          <div className="flex flex-col items-center gap-3">
            <div className="size-12 rounded-full bg-[var(--color-bad-tint)] flex items-center justify-center text-[var(--color-bad)]">
              <LuShieldAlert className="size-6" />
            </div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {isEs ? "Acceso Restringido" : "Access Restricted"}
            </h2>
            <p className="text-sm text-[var(--color-ink-2)]">{errorMsg}</p>
            <Button
              type="button"
              variant="primary"
              onClick={() => router.push(`/${locale}/admin/employees`)}
              className="mt-2"
            >
              {t("backToList")}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-page space-y-6 pb-12">
      {/* Top navigation chrome: back link on the left, Assign Course on the right */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink href={`/${locale}/admin/employees`}>
          {t("backToList")}
        </BackLink>
        {canAssignToThisEmployee && (
          <Button
            type="button"
            variant="primary"
            onClick={() => setAssignCourseOpen(true)}
            icon={LuPlus}
            disabled={!employee}
          >
            <span>{isEs ? "Asignar curso" : "Assign course"}</span>
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start gap-4">
            <Avatar
              initials={employee?.name ? initials(employee.name) : "—"}
              size="md"
              className="bg-[var(--color-brand-tint)] text-[var(--color-brand-700)]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-[family-name:var(--font-ui)] text-xl font-semibold leading-heading tracking-tight text-[var(--color-ink)]">
                  {employee?.name ?? ""}
                </h1>
                {employee?.status && (
                  <StatusPill tone={statusTone} withDot>
                    {t(statusKey(employee.status))}
                  </StatusPill>
                )}
              </div>
              <p className="mt-1 min-h-[20px] text-sm text-[var(--color-ink-2)]">
                {employee
                  ? [
                      formatSystemRole(employee.role, isEs),
                      resolvedLocationName,
                      employee.email,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"
                  : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {canEditThisEmployee ? (
                <Button
                  type="button"
                  variant="surface"
                  onClick={() => void openEdit()}
                  icon={LuPencil}
                  disabled={!employee}
                >
                  {isEs ? "Editar perfil" : "Edit profile"}
                </Button>
              ) : null}
              {employee && (
                <EmployeeRowActions
                  locale={locale}
                  employee={employee}
                  hideEdit
                />
              )}
            </div>
          </div>
          {headerStats.length > 0 && (
            <dl
              className={`mt-5 grid ${headerStatsGridClass} gap-4 border-t border-[var(--color-line)] pt-4`}
            >
              {headerStats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] p-3"
                >
                  {typeof stat.meterPercent === "number" ? (
                    <Meter
                      value={stat.meterPercent}
                      total={100}
                      size={50}
                      stroke={4}
                      label={`${stat.meterPercent}%`}
                    />
                  ) : (
                    <IconTile
                      icon={LuCalendar}
                      tone="neutral"
                      size="md"
                      className="bg-[var(--color-brand-tint)] text-[var(--color-brand-700)]"
                    />
                  )}
                  <div className="min-w-0">
                    <dt className="text-xs font-medium text-[var(--color-ink-3)]">
                      {stat.label}
                    </dt>
                    <dd className="mt-0_5 font-[family-name:var(--font-ui)] text-base font-semibold leading-heading text-[var(--color-ink)]">
                      {stat.value}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>

      {/* Pending invite — the backend returns the active magic-link
          `inviteUrl` for pending employees. Offer it for copy for the
          kitchens where email delivery is unreliable. */}
      {employee?.status === "pending" && employee?.inviteUrl ? (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-4">
          <p className="text-sm font-semibold text-[var(--color-ink)]">
            {t("inviteCreatedHeading")}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            {t("inviteEmailSent")}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 break-all rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-panel)] px-3 py-2 text-xs text-[var(--color-ink-2)]">
              {employee.inviteUrl}
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void copyInvite()}
              icon={copied ? LuCheck : LuCopy}
            >
              {copied ? t("copied") : t("copyUrl")}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Navigation Tabs */}
      {employee ? (
        <div className="flex items-center gap-1 border-b border-[var(--color-line-2)]">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "overview"
                ? "border-[var(--color-brand-500)] text-[var(--color-ink)]"
                : "border-transparent text-[var(--color-ink-3)] hover:text-[var(--color-ink)]"
            }`}
          >
            {isEs ? "Resumen" : "Overview"}
          </button>
          {(employee.role === "manager" || employee.role === "supervisor") && (
            <button
              type="button"
              onClick={() => setActiveTab("team")}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === "team"
                  ? "border-[var(--color-brand-500)] text-[var(--color-ink)]"
                  : "border-transparent text-[var(--color-ink-3)] hover:text-[var(--color-ink)]"
              }`}
            >
              <span>{isEs ? "Equipo" : "Team"}</span>
              <CountBadge tone="neutral">{teamMemberCount}</CountBadge>
            </button>
          )}
          {employee.role !== "manager" && (
            <button
              type="button"
              onClick={() => setActiveTab("training")}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === "training"
                  ? "border-[var(--color-brand-500)] text-[var(--color-ink)]"
                  : "border-transparent text-[var(--color-ink-3)] hover:text-[var(--color-ink)]"
              }`}
            >
              <span>{isEs ? "Capacitación" : "Training"}</span>
              {trainingRows.length > 0 && (
                <CountBadge tone="neutral">{trainingRows.length}</CountBadge>
              )}
            </button>
          )}
        </div>
      ) : null}

      {activeTab === "overview" && (
        <div className="space-y-4">
          {employee?.role === "employee" ? (
            <>
              <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-6">
                <div className="flex items-center gap-3">
                  <IconTile
                    icon={LuBriefcase}
                    tone="quiet"
                    size="sm"
                    className="bg-[var(--color-brand-tint)] text-[var(--color-brand-700)]"
                  />
                  <h2 className="font-[family-name:var(--font-ui)] text-lg font-semibold text-[var(--color-ink)]">
                    {isEs ? "Trabajo" : "Work"}
                  </h2>
                </div>
                <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm font-medium text-[var(--color-ink-3)]">
                      {t("detailFactJobRole")}
                    </dt>
                    <dd className="mt-1 min-w-0">
                      {roleLabels.length === 1 ? (
                        <span className="text-sm font-semibold text-[var(--color-ink)]">
                          {roleLabels[0]}
                        </span>
                      ) : (
                        <ChipStack
                          items={roleLabels}
                          emptyText={employee ? t("jobRolesEmpty") : "—"}
                        />
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-[var(--color-ink-3)]">
                      {t("detailFactStation")}
                    </dt>
                    <dd className="mt-1 min-w-0">
                      {stationLabels.length === 1 ? (
                        <span className="text-sm font-semibold text-[var(--color-ink)]">
                          {stationLabels[0]}
                        </span>
                      ) : (
                        <ChipStack
                          items={stationLabels}
                          tone="station"
                          emptyText={employee ? t("stationsEmpty") : "—"}
                        />
                      )}
                    </dd>
                  </div>
                  <DetailItem label={t("detailFactLocation")}>
                    {resolvedLocationName ||
                      (isEs ? "No establecido" : "Not set")}
                  </DetailItem>
                  <div>
                    <dt className="text-sm font-medium text-[var(--color-ink-3)]">
                      {isEs ? "Reporta a" : "Reports to"}
                    </dt>
                    <dd className="mt-1 min-w-0">
                      {reportTargets.length > 0 ? (
                        <div className="flex flex-wrap gap-3">
                          {reportTargets.map((person) => (
                            <Link
                              key={person.id}
                              href={`/${locale}/admin/employees/${person.id}`}
                              className="text-sm font-semibold text-[var(--color-ink)] underline decoration-[var(--color-line-hover)] underline-offset-2 hover:decoration-[var(--color-ink)]"
                            >
                              {person.name}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <span className="text-sm text-[var(--color-ink-3)]">
                          {isEs ? "Ninguno asignado" : "None assigned"}
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-6">
                <div className="flex items-center gap-3">
                  <IconTile
                    icon={LuUser}
                    tone="quiet"
                    size="sm"
                    className="bg-[var(--color-brand-tint)] text-[var(--color-brand-700)]"
                  />
                  <h2 className="font-[family-name:var(--font-ui)] text-lg font-semibold text-[var(--color-ink)]">
                    {isEs ? "Cuenta" : "Account"}
                  </h2>
                </div>
                <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-medium text-[var(--color-ink-3)]">
                      {t("detailFactEmail")}
                    </dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-2">
                      {employee?.email ? (
                        <>
                          <a
                            href={`mailto:${employee.email}`}
                            className="break-all text-sm font-semibold text-[var(--color-brand-600)] underline-offset-2 hover:underline"
                          >
                            {employee.email}
                          </a>
                          <button
                            type="button"
                            onClick={() => void copyEmailAddress()}
                            aria-label={isEs ? "Copiar correo" : "Copy email"}
                            title={isEs ? "Copiar correo" : "Copy email"}
                            className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)] cursor-pointer"
                          >
                            {emailCopied ? (
                              <>
                                <LuCheck
                                  aria-hidden="true"
                                  className="size-4 text-[var(--color-ok)]"
                                />
                                <span className="text-[var(--color-ok)]">
                                  {isEs ? "Copiado" : "Copied"}
                                </span>
                              </>
                            ) : (
                              <LuCopy aria-hidden="true" className="size-4" />
                            )}
                          </button>
                        </>
                      ) : (
                        <span className="text-sm text-[var(--color-ink-3)]">
                          {isEs ? "No establecido" : "Not set"}
                        </span>
                      )}
                    </dd>
                  </div>
                  <DetailItem
                    label={isEs ? "Rol en el sistema" : "System role"}
                  >
                    {formatSystemRole(employee?.role, isEs)}
                  </DetailItem>
                  <DetailItem label={isEs ? "Idioma" : "Language"}>
                    {employee?.languagePref === "es"
                      ? "Español (ES)"
                      : "English (EN)"}
                  </DetailItem>
                  <DetailItem
                    label={isEs ? "Código de empleado" : "Employee code"}
                  >
                    {employee?.employeeCode ? (
                      <span className="font-mono">{employee.employeeCode}</span>
                    ) : (
                      <span className="font-normal text-[var(--color-ink-3)]">
                        {isEs ? "No establecido" : "Not set"}
                      </span>
                    )}
                  </DetailItem>
                  <DetailItem label={isEs ? "Se unió" : "Joined"}>
                    {joinedLabel}
                  </DetailItem>
                  <DetailItem label={isEs ? "Teléfono móvil" : "Phone"}>
                    {employee?.phoneNumber ? (
                      <a
                        href={`tel:${employee.phoneNumber}`}
                        className="hover:underline"
                      >
                        {employee.phoneNumber}
                      </a>
                    ) : (
                      "—"
                    )}
                  </DetailItem>
                </dl>
              </section>
            </>
          ) : (
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-6">
              <h2 className="font-[family-name:var(--font-ui)] text-lg font-semibold text-[var(--color-ink)]">
                {isEs ? "Detalles" : "Details"}
              </h2>
              <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                <DetailItem label={isEs ? "Rol en el sistema" : "System role"}>
                  {formatSystemRole(employee?.role, isEs)}
                </DetailItem>
                <DetailItem label={t("detailFactLocation")}>
                  {resolvedLocationName || "—"}
                </DetailItem>
                <DetailItem
                  label={isEs ? "Código de empleado" : "Employee code"}
                >
                  <span className="font-mono">
                    {employee?.employeeCode || "—"}
                  </span>
                </DetailItem>
                <DetailItem label={isEs ? "Idioma" : "Language"}>
                  {employee?.languagePref === "es"
                    ? "Español (ES)"
                    : "English (EN)"}
                </DetailItem>
                <DetailItem label={t("detailFactEmail")}>
                  {employee?.email ? (
                    <span className="flex flex-wrap items-center gap-3">
                      <a
                        href={`mailto:${employee.email}`}
                        className="break-all text-[var(--color-brand-600)] underline-offset-2 hover:underline"
                      >
                        {employee.email}
                      </a>
                      <button
                        type="button"
                        onClick={() => void copyEmailAddress()}
                        aria-label={isEs ? "Copiar correo" : "Copy email"}
                        title={isEs ? "Copiar correo" : "Copy email"}
                        className="inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-600)]"
                      >
                        {emailCopied ? (
                          <>
                            <LuCheck
                              aria-hidden="true"
                              className="size-4 text-[var(--color-ok)]"
                            />
                            <span className="text-[var(--color-ok)]">
                              {isEs ? "Copiado" : "Copied"}
                            </span>
                          </>
                        ) : (
                          <LuCopy aria-hidden="true" className="size-4" />
                        )}
                      </button>
                    </span>
                  ) : (
                    "—"
                  )}
                </DetailItem>
                <DetailItem label={isEs ? "Teléfono móvil" : "Phone"}>
                  {employee?.phoneNumber ? (
                    <a
                      href={`tel:${employee.phoneNumber}`}
                      className="hover:underline"
                    >
                      {employee.phoneNumber}
                    </a>
                  ) : (
                    "—"
                  )}
                </DetailItem>
                {employee?.role === "supervisor" ? (
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-medium text-[var(--color-ink-3)]">
                      {isEs ? "Gerente responsable" : "Responsible manager"}
                    </dt>
                    <dd className="mt-1 min-w-0">
                      {(employee.managers ?? []).length > 0 ? (
                        <div className="flex flex-wrap gap-3">
                          {(employee.managers ?? []).map((manager) => (
                            <Link
                              key={manager.id}
                              href={`/${locale}/admin/employees/${manager.id}`}
                              className="text-sm font-semibold text-[var(--color-ink)] underline decoration-[var(--color-line-hover)] underline-offset-2 hover:decoration-[var(--color-ink)]"
                            >
                              {manager.name}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <span className="text-sm text-[var(--color-ink-3)]">
                          {isEs ? "Ninguno asignado" : "None assigned"}
                        </span>
                      )}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>
          )}

          {canViewConfidential && (
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-6">
              <div className="flex items-center gap-3">
                <IconTile
                  icon={LuShieldAlert}
                  tone="quiet"
                  size="sm"
                  className="bg-[var(--color-brand-tint)] text-[var(--color-brand-700)]"
                />
                <h2 className="font-[family-name:var(--font-ui)] text-lg font-semibold text-[var(--color-ink)]">
                  {isEs ? "Datos personales" : "Personal details"}
                </h2>
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                <DetailItem
                  label={isEs ? "Fecha de nacimiento" : "Date of birth"}
                >
                  {employee?.dateOfBirth
                    ? new Date(employee.dateOfBirth).toLocaleDateString(
                        locale,
                        {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        },
                      )
                    : "—"}
                </DetailItem>
                <DetailItem label={isEs ? "Dirección" : "Address"}>
                  {employee?.address || "—"}
                </DetailItem>
                <DetailItem label={isEs ? "Género" : "Gender"}>
                  <span className="capitalize">{employee?.gender || "—"}</span>
                </DetailItem>
                <DetailItem label={isEs ? "Nombre del padre" : "Father's name"}>
                  {employee?.fathersName || "—"}
                </DetailItem>
              </dl>
            </section>
          )}
        </div>
      )}

      {activeTab === "team" &&
        employee &&
        (employee.role === "manager" || employee.role === "supervisor") && (
          <div className="space-y-4">
            {employee.role === "manager" ? (
              <>
                <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-[family-name:var(--font-ui)] text-lg font-semibold text-[var(--color-ink)]">
                        {isEs
                          ? `Supervisores (${managerSupervisorCount})`
                          : `Supervisors (${managerSupervisorCount})`}
                      </h2>
                      <p className="mt-1 text-sm text-[var(--color-ink-3)]">
                        {isEs
                          ? "Supervisores que reportan a este gerente."
                          : "Supervisors who report to this manager."}
                      </p>
                    </div>
                    {canManageSubordinates && (
                      <Button
                        type="button"
                        variant="primary"
                        onClick={() => setManageSubordinatesOpen(true)}
                        icon={LuUsers}
                      >
                        {isEs ? "Asignar supervisores" : "Assign supervisors"}
                      </Button>
                    )}
                  </div>
                  <div className="mt-4 border-t border-[var(--color-line)] pt-1">
                    {employee.subordinates &&
                    employee.subordinates.length > 0 ? (
                      <ul className="divide-y divide-[var(--color-line)]">
                        {employee.subordinates.map((subordinate) => (
                          <li
                            key={subordinate.id}
                            className="flex flex-wrap items-center gap-3 py-3"
                          >
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel)] text-xs font-semibold text-[var(--color-ink-2)]">
                              {initials(subordinate.name)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/${locale}/admin/employees/${subordinate.id}`}
                                className="block truncate text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-brand-600)] hover:underline"
                              >
                                {subordinate.name}
                              </Link>
                              {subordinate.email && (
                                <p className="truncate text-xs text-[var(--color-ink-3)]">
                                  {subordinate.email}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {subordinate.stationNames?.map((stationName) => (
                                <span
                                  key={stationName}
                                  className="rounded-full border border-[var(--color-line-2)] bg-[var(--color-panel)] px-2 py-1 text-xs font-medium text-[var(--color-ink-2)]"
                                >
                                  {stationName}
                                </span>
                              ))}
                              <span className="rounded-full border border-[var(--color-line-2)] bg-[var(--color-panel)] px-2 py-1 text-xs font-medium text-[var(--color-ink-2)]">
                                {subordinate.employeeCount ?? 0}{" "}
                                {isEs
                                  ? (subordinate.employeeCount ?? 0) === 1
                                    ? "empleado"
                                    : "empleados"
                                  : (subordinate.employeeCount ?? 0) === 1
                                    ? "employee"
                                    : "employees"}
                              </span>
                              {canManageSubordinates && (
                                <Button
                                  type="button"
                                  variant="neutral"
                                  size="sm"
                                  onClick={() =>
                                    void handleRemoveTeamMember(subordinate.id)
                                  }
                                  disabled={removingMemberId === subordinate.id}
                                >
                                  {removingMemberId === subordinate.id
                                    ? isEs
                                      ? "Quitando..."
                                      : "Removing..."
                                    : isEs
                                      ? "Quitar"
                                      : "Remove"}
                                </Button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="py-4 text-sm text-[var(--color-ink-3)]">
                        {isEs
                          ? "No hay supervisores asignados a este gerente todavía."
                          : "No supervisors assigned to this manager yet."}
                      </p>
                    )}
                  </div>
                </section>

                <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-[family-name:var(--font-ui)] text-lg font-semibold text-[var(--color-ink)]">
                        {isEs
                          ? `Empleados directos (${managerDirectEmployeeCount})`
                          : `Direct employees (${managerDirectEmployeeCount})`}
                      </h2>
                      <p className="mt-1 text-sm text-[var(--color-ink-3)]">
                        {isEs
                          ? "Empleados asignados directamente a este gerente sin supervisor."
                          : "Employees assigned directly to this manager without a supervisor."}
                      </p>
                    </div>
                    {employee.status === "active" && (isSuper || isMgr) && (
                      <Link
                        href={`/${locale}/admin/employees/new?managerId=${encodeURIComponent(employee.id)}${
                          employee.locationId
                            ? `&locationId=${encodeURIComponent(employee.locationId)}`
                            : ""
                        }`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-surface)] px-3 py-2 text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-panel)]"
                      >
                        <span aria-hidden="true">+</span>
                        {isEs
                          ? "Invitar empleado directo"
                          : "Invite Direct Employee"}
                      </Link>
                    )}
                  </div>
                  <div className="mt-4 border-t border-[var(--color-line)] pt-1">
                    {employee.directEmployees &&
                    employee.directEmployees.length > 0 ? (
                      <ul className="divide-y divide-[var(--color-line)]">
                        {employee.directEmployees.map((directEmployee) => (
                          <li
                            key={directEmployee.id}
                            className="flex flex-wrap items-center gap-3 py-3"
                          >
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel)] text-xs font-semibold text-[var(--color-ink-2)]">
                              {initials(directEmployee.name)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/${locale}/admin/employees/${directEmployee.id}`}
                                className="block truncate text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-brand-600)] hover:underline"
                              >
                                {directEmployee.name}
                              </Link>
                              {directEmployee.email && (
                                <p className="truncate text-xs text-[var(--color-ink-3)]">
                                  {directEmployee.email}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {directEmployee.stationNames?.map(
                                (stationName) => (
                                  <span
                                    key={stationName}
                                    className="rounded-full border border-[var(--color-line-2)] bg-[var(--color-panel)] px-2 py-1 text-xs font-medium text-[var(--color-ink-2)]"
                                  >
                                    {stationName}
                                  </span>
                                ),
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="py-4 text-sm text-[var(--color-ink-3)]">
                        {isEs
                          ? "Nadie reporta directamente a este gerente. La mayoría de los empleados reportan a un supervisor."
                          : "No one reports directly to this manager. Most employees report to a supervisor."}
                      </p>
                    )}
                  </div>
                </section>
              </>
            ) : (
              <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-[family-name:var(--font-ui)] text-lg font-semibold text-[var(--color-ink)]">
                      {isEs
                        ? `Empleados (${managerSupervisorCount})`
                        : `Employees (${managerSupervisorCount})`}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--color-ink-3)]">
                      {isEs
                        ? "Empleados que reportan a este supervisor."
                        : "Employees reporting to this supervisor."}
                    </p>
                  </div>
                  {canManageSubordinates && (
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => setManageSubordinatesOpen(true)}
                      icon={LuUsers}
                    >
                      {isEs ? "Asignar empleados" : "Assign employees"}
                    </Button>
                  )}
                </div>
                <div className="mt-4 border-t border-[var(--color-line)] pt-1">
                  {employee.subordinates && employee.subordinates.length > 0 ? (
                    <ul className="divide-y divide-[var(--color-line)]">
                      {employee.subordinates.map((subordinate) => (
                        <li
                          key={subordinate.id}
                          className="flex flex-wrap items-center gap-3 py-3"
                        >
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel)] text-xs font-semibold text-[var(--color-ink-2)]">
                            {initials(subordinate.name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/${locale}/admin/employees/${subordinate.id}`}
                              className="block truncate text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-brand-600)] hover:underline"
                            >
                              {subordinate.name}
                            </Link>
                            {subordinate.email && (
                              <p className="truncate text-xs text-[var(--color-ink-3)]">
                                {subordinate.email}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {subordinate.stationNames?.map((stationName) => (
                              <span
                                key={stationName}
                                className="rounded-full border border-[var(--color-line-2)] bg-[var(--color-panel)] px-2 py-1 text-xs font-medium text-[var(--color-ink-2)]"
                              >
                                {stationName}
                              </span>
                            ))}
                            {canManageSubordinates && (
                              <Button
                                type="button"
                                variant="neutral"
                                size="sm"
                                onClick={() =>
                                  void handleRemoveTeamMember(subordinate.id)
                                }
                                disabled={removingMemberId === subordinate.id}
                              >
                                {removingMemberId === subordinate.id
                                  ? isEs
                                    ? "Quitando..."
                                    : "Removing..."
                                  : isEs
                                    ? "Quitar"
                                    : "Remove"}
                              </Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-4 text-sm text-[var(--color-ink-3)]">
                      {isEs
                        ? "No hay empleados asignados a este supervisor todavía."
                        : "No employees assigned to this supervisor yet."}
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

      {activeTab === "training" && employee && employee.role !== "manager" && (
        <div className="space-y-6">
          <FormSection
            icon={LuCheck}
            title={t("detailTrainingHeading")}
            subtitle={
              trainingSummary.total > 0
                ? t("detailTrainingCount", {
                    done: trainingSummary.complete,
                    total: trainingSummary.total,
                  })
                : t("detailTrainingHint")
            }
          >
            {trainingSummary.total === 0 ? (
              trainingQuery.isLoading ? (
                <p className="text-sm text-[var(--color-ink-3)]">…</p>
              ) : (
                <p className="text-sm text-[var(--color-ink-2)]">
                  {t("detailTrainingEmpty")}
                </p>
              )
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-6">
                  <Meter
                    value={trainingSummary.complete}
                    total={trainingSummary.total}
                    size={70}
                    stroke={7}
                    tone={trainingSummary.overdue > 0 ? "warn" : "ok"}
                    label={`${trainingSummary.share}%`}
                  />
                  <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
                    <TrainingCount
                      label={t("detailTrainingCompleted")}
                      value={trainingSummary.complete}
                      tone="ok"
                    />
                    <TrainingCount
                      label={t("detailTrainingInProgress")}
                      value={trainingSummary.inProgress}
                      tone="neutral"
                    />
                    <TrainingCount
                      label={t("detailTrainingNotStarted")}
                      value={trainingSummary.notStarted}
                      tone="neutral"
                    />
                    <TrainingCount
                      label={t("detailTrainingOverdue")}
                      value={trainingSummary.overdue}
                      tone="bad"
                    />
                  </dl>
                </div>
              </>
            )}
          </FormSection>

          <FormSection
            icon={LuClock}
            title={t("detailAssignedHeading")}
            subtitle={t("detailAssignedHint")}
            headerAction={
              canAssignToThisEmployee ? (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  icon={LuPlus}
                  onClick={() => setAssignCourseOpen(true)}
                  className="gap-2"
                >
                  <span>{isEs ? "Asignar curso" : "Assign course"}</span>
                </Button>
              ) : null
            }
          >
            {trainingRows.length === 0 ? (
              trainingQuery.isLoading ? (
                <p className="text-sm text-[var(--color-ink-3)]">…</p>
              ) : (
                <div className="py-6 text-center">
                  <p className="text-sm text-[var(--color-ink-2)]">
                    {t("detailAssignedEmpty")}
                  </p>
                  {canAssignToThisEmployee && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={LuPlus}
                      onClick={() => setAssignCourseOpen(true)}
                      className="mt-3 gap-2"
                    >
                      <span>
                        {isEs ? "Asignar primer curso" : "Assign First Course"}
                      </span>
                    </Button>
                  )}
                </div>
              )
            ) : (
              <ul className="divide-y divide-[var(--color-line)]">
                {trainingRows.map((row) => {
                  const chapterCount =
                    (row.course as { chapterCount?: number }).chapterCount ?? 0;
                  const completedCount =
                    (row.course as { completedChapterCount?: number })
                      .completedChapterCount ?? 0;
                  const subtitle =
                    row.effectiveStatus === "complete"
                      ? t("detailAssignedCompleted", {
                          when: formatDate(
                            row.assignment.acknowledgedAt ??
                              row.assignment.dueAt,
                            locale,
                          ),
                        })
                      : [
                          chapterCount > 0
                            ? t("detailAssignedProgress", {
                                done: completedCount,
                                total: chapterCount,
                              })
                            : null,
                          t("detailAssignedDueAt", {
                            when: formatDate(row.assignment.dueAt, locale),
                          }),
                        ]
                          .filter(Boolean)
                          .join(" · ");
                  const courseTitle =
                    isEs && (row.course as any).titleEs
                      ? (row.course as any).titleEs
                      : row.course.titleEn;

                  return (
                    <li
                      key={row.assignment.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-[family-name:var(--font-ui)] text-base font-semibold text-[var(--color-ink)]">
                          {courseTitle}
                        </p>
                        <p className="mt-1 text-sm text-[var(--color-ink-3)]">
                          {subtitle}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusPill
                          tone={trainingStatusTone(row.effectiveStatus)}
                        >
                          {t(trainingStatusKey(row.effectiveStatus))}
                        </StatusPill>
                        {canAssignToThisEmployee && (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setChangeDueDate({
                                  courseId: row.assignment.courseId,
                                  courseTitle: courseTitle,
                                  dueDate: row.assignment.dueAt,
                                })
                              }
                              title={
                                isEs
                                  ? "Cambiar fecha de vencimiento"
                                  : "Change due date"
                              }
                              className="text-[var(--color-ink-3)] hover:bg-[var(--color-brand-tint)] hover:text-[var(--color-brand-600)]"
                              aria-label={
                                isEs
                                  ? `Cambiar fecha de ${courseTitle}`
                                  : `Change due date for ${courseTitle}`
                              }
                            >
                              <LuCalendar className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setUnassigningCourse({
                                  id: row.assignment.courseId,
                                  title: courseTitle,
                                })
                              }
                              title={
                                isEs ? "Desasignar curso" : "Unassign course"
                              }
                              className="text-[var(--color-ink-3)] hover:bg-[var(--color-bad-tint)] hover:text-[var(--color-bad)]"
                              aria-label={
                                isEs
                                  ? `Desasignar ${courseTitle}`
                                  : `Unassign ${courseTitle}`
                              }
                            >
                              <LuTrash2 className="size-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </FormSection>
        </div>
      )}

      {/* Temporary override is not enabled in this flow yet. Keep this
          commented until the feature is available.
      {employee && (
        <GrantOverrideModal
          open={overrideModalOpen}
          onClose={() => setOverrideModalOpen(false)}
          employeeId={id}
          employeeName={employee.name}
          onSuccess={async () => {
            setOverrideModalOpen(false);
            await queryClient.invalidateQueries({
              queryKey: ["employee", "training", id],
            });
          }}
        />
      )} */}

      {/* Assign Course Modal */}
      {employee && (
        <AssignCourseModal
          open={assignCourseOpen}
          onClose={() => setAssignCourseOpen(false)}
          employeeId={id}
          employeeName={employee.name}
          alreadyAssignedCourseIds={trainingRows.map(
            (r) => r.assignment.courseId,
          )}
          locale={locale}
          onAssigned={() => {
            void queryClient.invalidateQueries({
              queryKey: ["employee", "training", id],
            });
            void queryClient.invalidateQueries({
              queryKey: ["admin-training-progress"],
            });
            router.refresh();
          }}
        />
      )}

      {/* Manage Subordinates Modal */}
      {employee &&
        (targetRole === "supervisor" || targetRole === "manager") && (
          <ManageSubordinatesModal
            isOpen={manageSubordinatesOpen}
            onClose={() => setManageSubordinatesOpen(false)}
            targetEmployee={employee}
            locale={locale}
            onSuccess={() => {
              void queryClient.invalidateQueries({
                queryKey: ["employee", id],
              });
            }}
          />
        )}

      {/* Unassign Course Confirm Modal */}
      {employee && (
        <ConfirmModal
          open={Boolean(unassigningCourse)}
          onClose={() => setUnassigningCourse(null)}
          onConfirm={() => void handleUnassign()}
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
      )}

      {/* Change Due Date Modal */}
      {employee && changeDueDate && (
        <ChangeDueDateModal
          open={true}
          onClose={() => setChangeDueDate(null)}
          courseId={changeDueDate.courseId}
          courseTitle={changeDueDate.courseTitle}
          employeeIds={[id]}
          employeeName={employee.name}
          currentDueDate={changeDueDate.dueDate}
          onSuccess={() => {
            void queryClient.invalidateQueries({
              queryKey: ["employee", "training", id],
            });
            void queryClient.invalidateQueries({
              queryKey: ["admin-training-progress"],
            });
            setChangeDueDate(null);
          }}
        />
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Small helpers local to the detail page.
// ----------------------------------------------------------------------------

function statusKey(status: AdminEmployee["status"] | undefined): string {
  if (status === "active") return "statusActive";
  if (status === "pending") return "statusPending";
  return "statusDeactivated";
}

function trainingStatusKey(status: TrainingAssignmentStatus): string {
  switch (status) {
    case "complete":
      return "detailAssignedStatusComplete";
    case "in_progress":
      return "detailAssignedStatusInProgress";
    case "due":
    case "due_soon":
      return "detailAssignedStatusDue";
    case "overdue":
      return "detailAssignedStatusOverdue";
    case "not_started":
    default:
      return "detailAssignedStatusDue";
  }
}

function initials(name?: string | null): string {
  if (!name) return "—";
  const words = name.trim().split(/\s+/).slice(0, 2);
  return words.map((w) => w.charAt(0).toUpperCase()).join("") || "—";
}

function formatDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div>
      <dt className="text-sm font-medium text-[var(--color-ink-3)]">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-[var(--color-ink)]">
        {children}
      </dd>
    </div>
  );
}

function TrainingCount({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "ok" | "bad" | "neutral";
}): React.ReactElement {
  const valueClass =
    tone === "ok"
      ? "text-[var(--color-ok)]"
      : tone === "bad"
        ? "text-[var(--color-bad)]"
        : "text-[var(--color-ink-2)]";
  return (
    <div>
      <dt className="text-sm text-[var(--color-ink-3)]">{label}</dt>
      <dd className={`mt-1 text-md font-semibold tabular-nums ${valueClass}`}>
        {value}
      </dd>
    </div>
  );
}
