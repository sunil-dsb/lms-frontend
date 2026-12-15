"use client";

import { useTranslations } from "next-intl";
import { LuLoader } from "react-icons/lu";
import type { ReactNode } from "react";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MultiSelectChips } from "@/components/ui/multi-select-chips";
import { SearchableStaffPicker } from "./searchable-staff-picker";
import { getAllowedInviteRoles } from "@/lib/rbac";
import type {
  AccessLevel,
  LanguagePref,
  Location,
  Role,
  Station,
} from "@/lib/types";
import type { FieldErrors, FormState } from "./new-employee-form";

function FormSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-6 shadow-e1 sm:p-8">
      <header className="mb-5">
        <h2 className="text-base font-semibold text-[var(--color-ink)]">
          {title}
        </h2>
        {hint ? (
          <p className="mt-1 text-sm text-[var(--color-ink-2)]">{hint}</p>
        ) : null}
      </header>
      {children}
    </section>
  );
}

const field = "flex flex-col gap-2";

export function EmployeeDetailsSection({
  form,
  fieldErrors,
  locations,
  isPending,
  isLoadingLocations,
  onUpdate,
  onLocationChange,
}: {
  form: FormState;
  fieldErrors: FieldErrors;
  locations: Location[];
  isPending: boolean;
  isLoadingLocations: boolean;
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  onLocationChange: (id: string) => void;
}) {
  const t = useTranslations("admin");
  return (
    <FormSection
      title={t("sectionEmployeeDetails")}
      hint={t("sectionEmployeeDetailsHint")}
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 items-start">
        <div className={field}>
          <div className="flex items-center justify-between min-h-5">
            <Label htmlFor="name">{t("nameLabel")}</Label>
            <span className="text-xs font-medium text-[var(--color-ink-3)]">
              {form.name.length}/50
            </span>
          </div>
          <Input
            id="name"
            required
            maxLength={50}
            value={form.name}
            onChange={(e) =>
              onUpdate(
                "name",
                e.target.value.replace(/[^\p{L}\s.'-]/gu, "").slice(0, 50),
              )
            }
            disabled={isPending}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "name-error" : undefined}
            className={
              fieldErrors.name
                ? "border-[var(--color-bad)] focus-visible:ring-[var(--color-bad)]"
                : ""
            }
          />
          {fieldErrors.name ? (
            <p
              id="name-error"
              role="alert"
              className="text-xs font-medium text-[var(--color-bad)]"
            >
              {fieldErrors.name}
            </p>
          ) : null}
        </div>
        <div className={field}>
          <Label htmlFor="email">{t("emailLabel")}</Label>
          <Input
            id="email"
            type="email"
            maxLength={200}
            placeholder={t("emailPlaceholder")}
            value={form.email}
            onChange={(e) => onUpdate("email", e.target.value)}
            disabled={isPending}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className={
              fieldErrors.email
                ? "border-[var(--color-bad)] focus-visible:ring-[var(--color-bad)]"
                : ""
            }
          />
          {fieldErrors.email ? (
            <p
              id="email-error"
              role="alert"
              className="text-xs font-medium text-[var(--color-bad)]"
            >
              {fieldErrors.email}
            </p>
          ) : null}
        </div>
        <div className={field}>
          <Label id="locationId-label" htmlFor="locationId">
            {t("locationLabel")}
          </Label>
          <CustomSelect
            id="locationId"
            ariaLabelledBy="locationId-label"
            value={form.locationId}
            onChange={onLocationChange}
            disabled={isPending || isLoadingLocations || locations.length <= 1}
            isLoading={isLoadingLocations}
            options={locations.map((location) => ({
              value: location.id,
              label: location.name,
            }))}
          />
          {fieldErrors.locationId ? (
            <p
              id="locationId-error"
              role="alert"
              className="text-xs font-medium text-[var(--color-bad)]"
            >
              {fieldErrors.locationId}
            </p>
          ) : null}
        </div>
        <div className={field}>
          <Label id="languagePref-label" htmlFor="languagePref">
            {t("languageLabel")}
          </Label>
          <CustomSelect
            id="languagePref"
            ariaLabelledBy="languagePref-label"
            value={form.languagePref}
            onChange={(value) => onUpdate("languagePref", value as "en" | "es")}
            disabled={isPending}
            options={[
              { value: "en", label: "English (EN)" },
              { value: "es", label: "Español (ES)" },
            ]}
          />
          {fieldErrors.languagePref ? (
            <p
              id="languagePref-error"
              role="alert"
              className="text-xs font-medium text-[var(--color-bad)]"
            >
              {fieldErrors.languagePref}
            </p>
          ) : null}
        </div>
        <div className={field}>
          <Label htmlFor="employeeCode">{t("employeeCodeLabel")}</Label>
          <Input
            id="employeeCode"
            maxLength={6}
            placeholder={t("employeeCodePlaceholder")}
            value={form.employeeCode}
            onChange={(e) => onUpdate("employeeCode", e.target.value)}
            disabled={isPending}
            aria-invalid={
              Boolean(fieldErrors.employeeCode) ||
              (form.employeeCode.trim().length > 0 &&
                form.employeeCode.trim().length !== 6)
            }
            aria-describedby={
              fieldErrors.employeeCode
                ? "employeeCode-error"
                : "employeeCode-hint"
            }
            className={
              fieldErrors.employeeCode
                ? "border-[var(--color-bad)] focus-visible:ring-[var(--color-bad)]"
                : ""
            }
          />
          {fieldErrors.employeeCode ? (
            <p
              id="employeeCode-error"
              role="alert"
              className="text-xs font-medium text-[var(--color-bad)]"
            >
              {fieldErrors.employeeCode}
            </p>
          ) : (
            <p
              id="employeeCode-hint"
              className={
                form.employeeCode.trim().length > 0 &&
                form.employeeCode.trim().length !== 6
                  ? "text-xs font-semibold text-[var(--color-bad)]"
                  : "text-xs text-[var(--color-ink-2)]"
              }
            >
              {form.employeeCode.trim().length > 0 &&
              form.employeeCode.trim().length !== 6
                ? t("errorNeedCode")
                : t("employeeCodeHint")}
            </p>
          )}
        </div>
        <div className={field}>
          <Label htmlFor="startDate">{t("startDateLabel")}</Label>
          <Input
            id="startDate"
            type="date"
            value={form.startDate}
            onChange={(e) => onUpdate("startDate", e.target.value)}
            disabled={isPending}
            aria-invalid={Boolean(fieldErrors.startDate)}
            aria-describedby={
              fieldErrors.startDate ? "startDate-error" : undefined
            }
            className={
              fieldErrors.startDate
                ? "border-[var(--color-bad)] focus-visible:ring-[var(--color-bad)]"
                : ""
            }
          />
          {fieldErrors.startDate ? (
            <p
              id="startDate-error"
              role="alert"
              className="text-xs font-medium text-[var(--color-bad)]"
            >
              {fieldErrors.startDate}
            </p>
          ) : null}
        </div>
      </div>
    </FormSection>
  );
}

export function EmployeeAccessSection({
  form,
  fieldErrors,
  roles,
  stations,
  supervisors = [],
  managers = [],
  excludeManagerId,
  currentUserRole,
  hideAccessLevel = false,
  isPending,
  isLoadingRoles,
  isLoadingStations,
  isLoadingSupervisors = false,
  isLoadingManagers = false,
  isLoadingKitchenStaff = false,
  stationsBlockedReason,
  onAccessChange,
  onRolesChange,
  onStationsChange,
  onSupervisorsChange,
  onManagersChange,
  onSubordinatesChange,
  kitchenStaff,
}: {
  form: FormState;
  fieldErrors: FieldErrors;
  roles: Role[];
  stations: Station[];
  supervisors?: Array<{
    id: string;
    name: string;
    email: string;
    subordinateIds?: string[];
  }>;
  managers?: Array<{ id: string; name: string; email: string }>;
  excludeManagerId?: string;
  kitchenStaff?: Array<{
    id: string;
    name: string;
    email?: string | null;
    supervisorIds?: string[];
    supervisors?: Array<{ id: string }>;
  }>;
  currentUserRole?: string | null;
  hideAccessLevel?: boolean;
  isPending: boolean;
  isLoadingRoles: boolean;
  isLoadingStations: boolean;
  isLoadingSupervisors?: boolean;
  isLoadingManagers?: boolean;
  isLoadingKitchenStaff?: boolean;
  stationsBlockedReason?: string;
  onAccessChange: (level: AccessLevel) => void;
  onRolesChange: (ids: string[]) => void;
  onStationsChange: (ids: string[]) => void;
  onSupervisorsChange: (ids: string[]) => void;
  onManagersChange: (ids: string[]) => void;
  onSubordinatesChange?: (ids: string[]) => void;
}) {
  const t = useTranslations("admin");
  const allowedRoles = getAllowedInviteRoles(currentUserRole);
  const selectedSupervisorEmployeeCount = new Set(
    (supervisors ?? [])
      .filter((supervisor) => form.subordinateIds.includes(supervisor.id))
      .flatMap((supervisor) => supervisor.subordinateIds ?? []),
  ).size;

  const getRoleLabel = (level: AccessLevel): string => {
    if (level === "manager") return t("accessLevelManager") || "Manager";
    if (level === "supervisor") return "Supervisor";
    return t("accessLevelEmployee") || "Employee";
  };

  return (
    <FormSection title={t("sectionAccess")} hint={t("sectionAccessHint")}>
      <div className="space-y-6">
        {!hideAccessLevel ? (
          <fieldset className={field}>
            <legend
              id="accessLevel-label"
              className="text-sm font-semibold text-[var(--color-ink)]"
            >
              {t("accessLevelLabel")}
            </legend>
            <p className="text-sm text-[var(--color-ink-2)]">
              {t("accessLevelHint")}
            </p>
            <div
              role="radiogroup"
              aria-labelledby="accessLevel-label"
              className="flex flex-wrap gap-2"
            >
              {allowedRoles.map((level) => {
                const selected = form.accessLevel === level;
                const loading =
                  selected &&
                  (isLoadingRoles ||
                    (level === "manager" && isLoadingStations));
                return (
                  <label
                    key={level}
                    className={`inline-flex min-h-tap-admin cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${selected ? "border-[var(--color-brand-600)] bg-[var(--color-brand-tint)] text-[var(--color-brand-700)]" : "border-[var(--color-line-2)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-panel)]"} ${isPending || isLoadingRoles || isLoadingStations ? "cursor-not-allowed opacity-80" : ""}`}
                  >
                    <input
                      type="radio"
                      name="accessLevel"
                      value={level}
                      checked={selected}
                      disabled={
                        isPending || isLoadingRoles || isLoadingStations
                      }
                      onChange={() => onAccessChange(level)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`inline-block size-2 rounded-full ${selected ? "bg-[var(--color-brand-600)]" : "bg-[var(--color-line-2)]"}`}
                    />
                    {loading ? (
                      <LuLoader
                        className="size-3 animate-spin text-[var(--color-brand-600)]"
                        aria-hidden="true"
                      />
                    ) : null}
                    {getRoleLabel(level)}
                  </label>
                );
              })}
            </div>
            {fieldErrors.accessLevel ? (
              <p
                role="alert"
                className="text-xs font-medium text-[var(--color-bad)]"
              >
                {fieldErrors.accessLevel}
              </p>
            ) : null}
          </fieldset>
        ) : null}

        {/* Dynamic Reporting Hierarchy Selector */}
        {form.accessLevel === "employee" ? (
          <div className="space-y-2 rounded-xl border border-[var(--color-line-2)] bg-[var(--color-field)]/40 p-4">
            {form.managerIds.length === 0 ? (
              <div className="space-y-2">
                <MultiSelectChips
                  id="reportingSupervisors"
                  label="Reporting Supervisor(s)"
                  hint="Assign one or more supervisors overseeing this employee across shifts and kitchen stations."
                  value={form.supervisorIds}
                  onChange={onSupervisorsChange}
                  options={supervisors.map((s) => ({
                    value: s.id,
                    label: s.name,
                  }))}
                  disabled={
                    isPending ||
                    (supervisors.length === 0 && !isLoadingSupervisors)
                  }
                  isLoading={isLoadingSupervisors}
                  loadingText="Loading supervisors..."
                  addLabel="Add Supervisor"
                  emptyText="No supervisors registered for this location yet"
                />
                {fieldErrors.supervisorIds ? (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[var(--color-bad)]"
                  >
                    {fieldErrors.supervisorIds}
                  </p>
                ) : null}
              </div>
            ) : null}
            {form.supervisorIds.length === 0 ? (
              <div className="space-y-2">
                {form.managerIds.length === 0 ? (
                  <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-[var(--color-line-2)]" />
                    <span className="mx-3 shrink-0 rounded-full bg-[var(--color-field)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-3)]">
                      OR
                    </span>
                    <div className="flex-grow border-t border-[var(--color-line-2)]" />
                  </div>
                ) : null}
                <MultiSelectChips
                  id="directReportingManagers"
                  label="Reporting Manager(s) (Direct)"
                  hint="If this employee has no supervisor, assign one or more managers they report to directly."
                  value={form.managerIds}
                  onChange={onManagersChange}
                  options={managers
                    .filter((m) => m.id !== excludeManagerId)
                    .map((m) => ({ value: m.id, label: m.name }))}
                  disabled={
                    isPending || (managers.length === 0 && !isLoadingManagers)
                  }
                  isLoading={isLoadingManagers}
                  loadingText="Loading managers..."
                  addLabel="Add Manager"
                  emptyText="No managers registered for this location yet"
                />
                {fieldErrors.managerIds ? (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[var(--color-bad)]"
                  >
                    {fieldErrors.managerIds}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {form.accessLevel === "supervisor" ? (
          <>
            <div className="space-y-2 rounded-xl border border-[var(--color-line-2)] bg-[var(--color-field)]/40 p-4">
              <MultiSelectChips
                id="reportingManagers"
                label="Reporting Manager(s)"
                hint="Assign the location manager(s) or general managers this supervisor reports to."
                value={form.managerIds}
                onChange={onManagersChange}
                options={managers
                  .filter((m) => m.id !== excludeManagerId)
                  .map((m) => ({ value: m.id, label: m.name }))}
                disabled={
                  isPending || (managers.length === 0 && !isLoadingManagers)
                }
                isLoading={isLoadingManagers}
                loadingText="Loading managers..."
                addLabel="Add Manager"
                emptyText="No managers registered for this location yet"
              />
              {fieldErrors.managerIds ? (
                <p
                  role="alert"
                  className="text-xs font-medium text-[var(--color-bad)]"
                >
                  {fieldErrors.managerIds}
                </p>
              ) : null}
            </div>

            {/* Optional: Assign Kitchen Staff Under this New Supervisor */}
            <SearchableStaffPicker
              id="assignedKitchenStaff"
              label="Assign Kitchen Team (Optional)"
              hint="Select kitchen employees who will report to this supervisor. You can also assign or change this later from their profile."
              selectedIds={form.subordinateIds}
              items={kitchenStaff ?? []}
              isLoading={isLoadingKitchenStaff}
              loadingText="Loading kitchen staff..."
              emptyText="No kitchen employees registered in this location yet"
              searchPlaceholder="Search kitchen employees by name or email..."
              onChange={onSubordinatesChange ?? (() => {})}
              disabled={isPending}
            />
          </>
        ) : null}

        {/* For Manager: Optionally assign Supervisors Under this New Manager */}
        {form.accessLevel === "manager" ? (
          <div className="space-y-3">
            {form.subordinateIds.length > 0 ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-panel)] px-4 py-3 text-xs text-[var(--color-ink-2)]">
                <span className="font-semibold text-[var(--color-ink)]">
                  Team preview:
                </span>{" "}
                {form.subordinateIds.length} shift supervisor
                {form.subordinateIds.length === 1 ? "" : "s"} selected
                {` · ${selectedSupervisorEmployeeCount} kitchen employee${selectedSupervisorEmployeeCount === 1 ? "" : "s"} under the selected supervisor${form.subordinateIds.length === 1 ? "" : "s"}`}{" "}
                — their assigned kitchen employees will report under this
                manager.
              </div>
            ) : null}
            <SearchableStaffPicker
              id="assignedSupervisors"
              label="Assign Shift Supervisors (Optional)"
              hint="Select shift supervisors who will report to this manager. You can also assign or change this later from their profile."
              selectedIds={form.subordinateIds}
              items={supervisors}
              isLoading={isLoadingSupervisors}
              loadingText="Loading supervisors..."
              emptyText="No supervisors registered in this location yet"
              searchPlaceholder="Search supervisors by name or email..."
              onChange={onSubordinatesChange ?? (() => {})}
              disabled={isPending}
            />
          </div>
        ) : null}

        {/* Kitchen Job Roles & Stations - Relevant ONLY for kitchen employees */}
        {form.accessLevel === "employee" ? (
          <div className="grid gap-5 sm:grid-cols-2 items-start">
            <div>
              <MultiSelectChips
                id="jobRoles"
                label={t("jobRolesLabel")}
                hint={t("jobRolesHint")}
                value={form.roleIds}
                onChange={onRolesChange}
                options={roles.map((role) => ({
                  value: role.id,
                  label: role.name,
                }))}
                disabled={isPending || isLoadingRoles}
                isLoading={isLoadingRoles}
                loadingText="Loading job roles..."
                addLabel={t("jobRolesAdd")}
                emptyText={t("jobRolesPrompt")}
              />
              {fieldErrors.roleIds ? (
                <p
                  role="alert"
                  className="mt-2 text-xs font-medium text-[var(--color-bad)]"
                >
                  {fieldErrors.roleIds}
                </p>
              ) : null}
            </div>
            <div>
              <MultiSelectChips
                id="stations"
                label={t("stationsLabel")}
                hint={t("stationsHint")}
                value={form.stationIds}
                onChange={onStationsChange}
                options={stations.map((station) => ({
                  value: station.id,
                  label: station.name || t("selectPlaceholder"),
                }))}
                disabled={
                  isPending || (stations.length === 0 && !isLoadingStations)
                }
                isLoading={isLoadingStations}
                loadingText="Loading stations..."
                blockedReason={stationsBlockedReason}
                addLabel={t("stationsAdd")}
                emptyText={t("stationsPrompt")}
              />
              {fieldErrors.stationIds ? (
                <p
                  role="alert"
                  className="mt-2 text-xs font-medium text-[var(--color-bad)]"
                >
                  {fieldErrors.stationIds}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </FormSection>
  );
}
