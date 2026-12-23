"use client";

import * as React from "react";
import Link from "next/link";
import {
  LuBriefcase,
  LuCheck,
  LuCopy,
  LuShieldAlert,
  LuUser,
} from "react-icons/lu";
import { IconTile } from "@/components/ui/icon-tile";
import { ChipStack } from "@/components/admin/chip-stack";
import { formatSystemRole } from "@/lib/rbac";
import type { AdminEmployee } from "@/lib/types";
import { DetailItem } from "./employee-detail-helpers";

interface EmployeeDetailOverviewTabProps {
  employee: AdminEmployee | null;
  locale: string;
  isEs: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
  roleLabels: string[];
  stationLabels: string[];
  resolvedLocationName: string;
  reportTargets: Array<{ id: string; name: string }>;
  joinedLabel: string;
  emailCopied: boolean;
  onCopyEmail: () => void;
  canViewConfidential: boolean;
}

export function EmployeeDetailOverviewTab({
  employee,
  locale,
  isEs,
  t,
  roleLabels,
  stationLabels,
  resolvedLocationName,
  reportTargets,
  joinedLabel,
  emailCopied,
  onCopyEmail,
  canViewConfidential,
}: EmployeeDetailOverviewTabProps): React.ReactElement {
  return (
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
                {resolvedLocationName || (isEs ? "No establecido" : "Not set")}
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
                        onClick={onCopyEmail}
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
              <DetailItem label={isEs ? "Rol en el sistema" : "System role"}>
                {formatSystemRole(employee?.role, isEs)}
              </DetailItem>
              <DetailItem label={isEs ? "Idioma" : "Language"}>
                {employee?.languagePref === "es"
                  ? "Español (ES)"
                  : "English (EN)"}
              </DetailItem>
              <DetailItem label={isEs ? "Código de empleado" : "Employee code"}>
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
            <DetailItem label={isEs ? "Código de empleado" : "Employee code"}>
              <span className="font-mono">{employee?.employeeCode || "—"}</span>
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
                    onClick={onCopyEmail}
                    aria-label={isEs ? "Copiar correo" : "Copy email"}
                    title={isEs ? "Copiar correo" : "Copy email"}
                    className="inline-flex min-h-8 shrink-0 items-center justify-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-600)] cursor-pointer"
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
            <DetailItem label={isEs ? "Fecha de nacimiento" : "Date of birth"}>
              {employee?.dateOfBirth
                ? new Date(employee.dateOfBirth).toLocaleDateString(locale, {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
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
  );
}
