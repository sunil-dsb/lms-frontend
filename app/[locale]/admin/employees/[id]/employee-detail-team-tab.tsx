"use client";

import * as React from "react";
import Link from "next/link";
import { LuPlus, LuUserMinus, LuUsers } from "react-icons/lu";
import { Button, buttonClassName } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import type { AdminEmployee } from "@/lib/types";
import { initials } from "./employee-detail-helpers";

interface EmployeeDetailTeamTabProps {
  employee: AdminEmployee;
  locale: string;
  isEs: boolean;
  managerSupervisorCount: number;
  managerDirectEmployeeCount: number;
  canManageSubordinates: boolean;
  isSuper: boolean;
  isMgr: boolean;
  removingMemberId: string | null;
  onOpenManageSubordinates: () => void;
  onRemoveTeamMember: (memberId: string) => void;
}

export function EmployeeDetailTeamTab({
  employee,
  locale,
  isEs,
  managerSupervisorCount,
  managerDirectEmployeeCount,
  canManageSubordinates,
  isSuper,
  isMgr,
  removingMemberId,
  onOpenManageSubordinates,
  onRemoveTeamMember,
}: EmployeeDetailTeamTabProps): React.ReactElement {
  return (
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
                  onClick={onOpenManageSubordinates}
                  icon={LuUsers}
                >
                  {isEs ? "Asignar supervisores" : "Assign supervisors"}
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
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel)] text-xs font-semibold text-[var(--color-ink-2)]">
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
                          <StatusPill key={stationName} tone="neutral">
                            {stationName}
                          </StatusPill>
                        ))}
                        <StatusPill tone="neutral">
                          {subordinate.employeeCount ?? 0}{" "}
                          {isEs
                            ? (subordinate.employeeCount ?? 0) === 1
                              ? "empleado"
                              : "empleados"
                            : (subordinate.employeeCount ?? 0) === 1
                              ? "employee"
                              : "employees"}
                        </StatusPill>
                        {canManageSubordinates && (
                          <Button
                            type="button"
                            variant="surface"
                            size="sm"
                            icon={LuUserMinus}
                            onClick={() => onRemoveTeamMember(subordinate.id)}
                            disabled={removingMemberId === subordinate.id}
                            className="text-[var(--color-bad)] hover:border-[var(--color-bad)]/40 hover:bg-[var(--color-bad-tint)]"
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
                  className={buttonClassName({
                    variant: "secondary",
                    size: "default",
                  })}
                >
                  <LuPlus className="size-4" aria-hidden="true" />
                  <span>
                    {isEs
                      ? "Invitar empleado directo"
                      : "Invite Direct Employee"}
                  </span>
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
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel)] text-xs font-semibold text-[var(--color-ink-2)]">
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
                        {directEmployee.stationNames?.map((stationName) => (
                          <StatusPill key={stationName} tone="neutral">
                            {stationName}
                          </StatusPill>
                        ))}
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
                onClick={onOpenManageSubordinates}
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
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel)] text-xs font-semibold text-[var(--color-ink-2)]">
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
                        <StatusPill key={stationName} tone="neutral">
                          {stationName}
                        </StatusPill>
                      ))}
                      {canManageSubordinates && (
                        <Button
                          type="button"
                          variant="surface"
                          size="sm"
                          icon={LuUserMinus}
                          onClick={() => onRemoveTeamMember(subordinate.id)}
                          disabled={removingMemberId === subordinate.id}
                          className="text-[var(--color-bad)] hover:border-[var(--color-bad)]/40 hover:bg-[var(--color-bad-tint)]"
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
  );
}
