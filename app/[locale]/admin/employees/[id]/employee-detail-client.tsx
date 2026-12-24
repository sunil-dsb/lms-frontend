"use client";

import * as React from "react";
import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  LuCalendar,
  LuCheck,
  LuCopy,
  LuPencil,
  LuPlus,
  LuShieldAlert,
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
import { summariseTraining } from "@/components/admin/training-summary";
import { EmployeeRowActions } from "../employee-row-actions";
import { initials, statusKey } from "./employee-detail-helpers";
import { EmployeeDetailTrainingTab } from "./employee-detail-training-tab";
import { EmployeeDetailTeamTab } from "./employee-detail-team-tab";
import { EmployeeDetailOverviewTab } from "./employee-detail-overview-tab";
import { EmployeeDetailModals } from "./employee-detail-modals";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchEmployeeById,
  fetchEmployeeTraining,
  updateEmployeeSubordinates,
} from "@/services/employees/api";
import { unassignCourseApi } from "@/services/courses/api";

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
            className={`inline-flex h-10 items-center border-b-2 px-4 text-sm font-medium transition-colors ${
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
              className={`inline-flex h-10 items-center gap-2 border-b-2 px-4 text-sm font-medium transition-colors ${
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
              className={`inline-flex h-10 items-center gap-2 border-b-2 px-4 text-sm font-medium transition-colors ${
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
        <EmployeeDetailOverviewTab
          employee={employee}
          locale={locale}
          isEs={isEs}
          t={t}
          roleLabels={roleLabels}
          stationLabels={stationLabels}
          resolvedLocationName={resolvedLocationName}
          reportTargets={reportTargets}
          joinedLabel={joinedLabel}
          emailCopied={emailCopied}
          onCopyEmail={() => void copyEmailAddress()}
          canViewConfidential={canViewConfidential}
        />
      )}

      {activeTab === "team" &&
        employee &&
        (employee.role === "manager" || employee.role === "supervisor") && (
          <EmployeeDetailTeamTab
            employee={employee}
            locale={locale}
            isEs={isEs}
            managerSupervisorCount={managerSupervisorCount}
            managerDirectEmployeeCount={managerDirectEmployeeCount}
            canManageSubordinates={canManageSubordinates}
            isSuper={isSuper}
            isMgr={isMgr}
            removingMemberId={removingMemberId}
            onOpenManageSubordinates={() => setManageSubordinatesOpen(true)}
            onRemoveTeamMember={(id) => void handleRemoveTeamMember(id)}
          />
        )}

      {activeTab === "training" && employee && employee.role !== "manager" && (
        <EmployeeDetailTrainingTab
          locale={locale}
          isEs={isEs}
          t={t}
          trainingSummary={trainingSummary}
          trainingRows={trainingRows}
          isLoading={trainingQuery.isLoading}
          canAssignToThisEmployee={canAssignToThisEmployee}
          onOpenAssignCourse={() => setAssignCourseOpen(true)}
          onChangeDueDate={setChangeDueDate}
          onUnassignCourse={setUnassigningCourse}
        />
      )}

      {employee && (
        <EmployeeDetailModals
          employee={employee}
          employeeId={id}
          targetRole={targetRole}
          locale={locale}
          isEs={isEs}
          alreadyAssignedCourseIds={trainingRows.map(
            (r) => r.assignment.courseId,
          )}
          assignCourseOpen={assignCourseOpen}
          onCloseAssignCourse={() => setAssignCourseOpen(false)}
          manageSubordinatesOpen={manageSubordinatesOpen}
          onCloseManageSubordinates={() => setManageSubordinatesOpen(false)}
          unassigningCourse={unassigningCourse}
          onCloseUnassign={() => setUnassigningCourse(null)}
          onConfirmUnassign={() => void handleUnassign()}
          isUnassigning={isUnassigning}
          changeDueDate={changeDueDate}
          onCloseChangeDueDate={() => setChangeDueDate(null)}
        />
      )}
    </div>
  );
}
