"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { LuLoader, LuSave } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { useMe } from "@/services/auth/hooks";
import {
  fetchEmployeeById,
  fetchEmployees,
  fetchManagers,
  fetchSupervisors,
  updateEmployee,
} from "@/services/employees/api";
import type { UpdateEmployeeRequest } from "@/services/employees/api";
import { EMPLOYEES_QUERY_KEY } from "@/services/employees/hooks";
import type { AdminEmployee, AccessLevel, Role, Station } from "@/lib/types";
import {
  canEditEmployees,
  formatSystemRole,
  isManager,
  isSuperAdmin,
} from "@/lib/rbac";
import { useLocations } from "@/services/locations/hooks";
import { useRoles } from "@/services/jobs/hooks";
import { useStations } from "@/services/stations/hooks";
import { useDynamicStations } from "../use-dynamic-stations";
import {
  EmployeeAccessSection,
  EmployeeDetailsSection,
} from "../../new/employee-form-sections";
import {
  isMaskedSin,
  validateEmployeeForm,
  type FieldErrors,
  type FormState,
} from "../../new/employee-form-validation";
import { ApiException } from "@/lib/errors";
import { toast } from "@/components/ui/toast";

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  locationId: "",
  accessLevel: "employee",
  roleIds: [],
  stationIds: [],
  employeeCode: "",
  languagePref: "en",
  startDate: "",
  hourlyRate: "",
  supervisorIds: [],
  managerIds: [],
  subordinateIds: [],
};

function formFromEmployee(employee: AdminEmployee): FormState {
  const initialStationIds =
    Array.isArray(employee.stationIds) && employee.stationIds.length > 0
      ? employee.stationIds
      : Array.isArray(employee.stations)
        ? employee.stations
            .map((s: any) => (typeof s === "string" ? s : s.id))
            .filter(Boolean)
        : [];

  const initialRoleIds =
    Array.isArray(employee.roleIds) && employee.roleIds.length > 0
      ? employee.roleIds
      : Array.isArray(employee.jobIds) && employee.jobIds.length > 0
        ? employee.jobIds
        : Array.isArray(employee.jobs)
          ? employee.jobs
              .map((j: any) => (typeof j === "string" ? j : j.id))
              .filter(Boolean)
          : [];

  return {
    name: employee.name ?? "",
    email: employee.email ?? "",
    locationId: employee.locationId ?? "",
    accessLevel:
      employee.role === "manager" || employee.role === "supervisor"
        ? employee.role
        : "employee",
    roleIds: initialRoleIds,
    stationIds: initialStationIds,
    employeeCode: employee.employeeCode ?? "",
    languagePref: employee.languagePref ?? "en",
    startDate: employee.startDate?.slice(0, 10) ?? "",
    hourlyRate: employee.hourlyRate == null ? "" : String(employee.hourlyRate),
    supervisorIds:
      employee.supervisorIds ??
      employee.supervisors?.map((item) => item.id) ??
      [],
    managerIds:
      employee.managerIds ?? employee.managers?.map((item) => item.id) ?? [],
    subordinateIds:
      employee.subordinateIds ??
      employee.subordinates?.map((item) => item.id) ??
      [],
  };
}

export function EmployeeEditPage({
  id,
  locale,
}: {
  id: string;
  locale: string;
}): React.ReactElement {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("admin");
  const isEs = locale === "es";
  const { employee: me, isLoading: isLoadingMe } = useMe();
  const isAdmin = isSuperAdmin(me?.role);
  const isManagerUser = isManager(me?.role);
  const employeeQuery = useQuery({
    queryKey: ["employee", id],
    queryFn: async () => {
      const result = await fetchEmployeeById(id);
      return result.inviteUrl
        ? { ...result.employee, inviteUrl: result.inviteUrl }
        : result.employee;
    },
    enabled: Boolean(id),
  });
  const employee = employeeQuery.data;
  const { data: locationsData, isLoading: isLoadingLocations } = useLocations();
  const { roles, isLoading: isLoadingRoles } = useRoles();
  const { data: allStations = [] } = useStations();
  const locations = locationsData?.locations ?? [];
  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [supervisors, setSupervisors] = React.useState<
    Array<{
      id: string;
      name: string;
      email: string;
      subordinateIds: string[];
    }>
  >([]);
  const [managers, setManagers] = React.useState<
    Array<{ id: string; name: string; email: string }>
  >([]);
  const [kitchenStaff, setKitchenStaff] = React.useState<
    Array<{
      id: string;
      name: string;
      email: string;
      supervisorIds?: string[];
      supervisors?: Array<{ id: string }>;
    }>
  >([]);
  const [loadingHierarchy, setLoadingHierarchy] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pendingLocationId, setPendingLocationId] = React.useState<
    string | null
  >(null);
  const initializedFor = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!employee || initializedFor.current === employee.id) return;
    initializedFor.current = employee.id;
    setForm(formFromEmployee(employee));
  }, [employee]);

  React.useEffect(() => {
    if (!form.locationId) return;
    let cancelled = false;
    setLoadingHierarchy(true);
    Promise.all([
      fetchSupervisors(form.locationId).catch(() => ({ supervisors: [] })),
      fetchManagers(form.locationId).catch(() => ({ managers: [] })),
      fetchEmployees({
        locationId: form.locationId,
        role: "employee",
        status: "active",
        limit: 100,
      }).catch(() => ({ employees: [] })),
    ])
      .then(([supervisorResult, managerResult, kitchenResult]) => {
        if (cancelled) return;
        setSupervisors(supervisorResult.supervisors.filter((s) => s.id !== id));
        setManagers(managerResult.managers.filter((m) => m.id !== id));
        const kitchenById = new Map<
          string,
          {
            id: string;
            name: string;
            email: string;
            supervisorIds?: string[];
            supervisors?: Array<{ id: string }>;
          }
        >(
          kitchenResult.employees
            .filter((e) => e.id !== id)
            .map((e) => [
              e.id,
              {
                id: e.id,
                name: e.name,
                email: e.email ?? "",
                supervisorIds: e.supervisorIds,
                supervisors: e.supervisors?.map((supervisor) => ({
                  id: supervisor.id,
                })),
              },
            ]),
        );
        // Keep current direct reports visible even if they are no longer in
        // the active candidate query (for example, after a status change).
        for (const subordinate of employee?.subordinates ?? []) {
          if (subordinate.id !== id && subordinate.role === "employee") {
            kitchenById.set(subordinate.id, {
              id: subordinate.id,
              name: subordinate.name,
              email: subordinate.email ?? "",
            });
          }
        }
        setKitchenStaff(Array.from(kitchenById.values()));
      })
      .finally(() => {
        if (!cancelled) setLoadingHierarchy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [form.locationId]);

  const setStationIds = React.useCallback<
    React.Dispatch<React.SetStateAction<string[]>>
  >((next) => {
    setForm((f) => ({
      ...f,
      stationIds: typeof next === "function" ? next(f.stationIds) : next,
    }));
  }, []);

  const setRoleIds = React.useCallback<
    React.Dispatch<React.SetStateAction<string[]>>
  >((next) => {
    setForm((f) => ({
      ...f,
      roleIds: typeof next === "function" ? next(f.roleIds) : next,
    }));
  }, []);

  const { data: managersData } = useQuery({
    queryKey: ["managers", form.locationId],
    queryFn: () => fetchManagers(form.locationId),
    enabled: Boolean(form.locationId),
  });
  const managersList = (managersData?.managers ?? []).filter(
    (manager) => manager.id !== id,
  );

  const {
    availableStations,
    isLoading: isLoadingStations,
    stationsBlockedReason,
  } = useDynamicStations({
    roleIds: form.roleIds,
    locationId: form.locationId,
    roles,
    stations: allStations,
    initialStations: form.stationIds.map((id) => {
      const station = allStations.find((s) => s.id === id);
      return station
        ? { id: station.id, name: station.name }
        : { id, name: "" };
    }),
    setStationIds,
    needRoleMessage: "Select a role first",
    stationsEmptyMessage: "No stations available for selected roles",
  });

  function clearFieldError(field: keyof FieldErrors): void {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function update<K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ): void {
    setForm((f) => ({ ...f, [key]: value }));
    clearFieldError(key as keyof FieldErrors);
    if (error) setError(null);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);

    const {
      isValid,
      errors: validationErrors,
      firstError,
    } = validateEmployeeForm(form, t);
    if (!isValid) {
      setFieldErrors(validationErrors);
      if (firstError) {
        setError(firstError);
      }
      const firstInvalidKey = Object.keys(validationErrors)[0];
      if (firstInvalidKey) {
        const el = document.getElementById(firstInvalidKey);
        el?.focus();
      }
      return;
    }

    const payload: UpdateEmployeeRequest = {
      name: form.name.trim(),
      email: form.email.trim(),
      locationId: form.locationId,
      accessLevel: form.accessLevel,
      startDate: form.startDate || undefined,
      hourlyRate: form.hourlyRate || undefined,
      employeeCode: form.employeeCode.trim() || undefined,
      languagePref: form.languagePref,
      ...(form.accessLevel === "employee"
        ? { jobIds: form.roleIds, stationIds: form.stationIds }
        : {}),
      ...(form.accessLevel === "employee"
        ? { supervisorIds: form.supervisorIds, managerIds: form.managerIds }
        : {}),
      ...(form.accessLevel === "supervisor"
        ? { managerIds: form.managerIds }
        : {}),
      subordinateIds:
        form.accessLevel === "supervisor" || form.accessLevel === "manager"
          ? form.subordinateIds
          : [],
    };

    setPending(true);
    updateEmployee(id, payload)
      .then((res) => {
        queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: ["employee", id] });
        toast.success(t("saved") || "Changes saved successfully");
        router.push(`/${locale}/admin/employees/${id}`);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiException) {
          setError(err.message);
          if (err.details) {
            const newFieldErrors: FieldErrors = {};
            for (const d of err.details) {
              if (d.path) {
                newFieldErrors[d.path as keyof FieldErrors] = d.message;
              }
            }
            setFieldErrors(newFieldErrors);
          }
        } else {
          setError(t("saveFailed"));
        }
      })
      .finally(() => setPending(false));
  }

  if (employeeQuery.isLoading) {
    return (
      <div className="mx-auto max-w-[760px] w-full space-y-6">
        <PageHeader title={t("editHeading")} subtitle={t("editDescription")} />
        <Card className="p-8">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-12 w-1/2 mt-4" />
          <Skeleton className="h-12 w-1/3 mt-4" />
        </Card>
      </div>
    );
  }

  if (employeeQuery.isError || !employee) {
    return (
      <div className="mx-auto max-w-[760px] w-full space-y-6">
        <PageHeader title={t("editHeading")} subtitle={t("editDescription")} />
        <Card className="p-8 text-center">
          <p className="text-[var(--color-bad)]">{t("notFound")}</p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => router.push(`/${locale}/admin/employees`)}
          >
            {t("backToList")}
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[760px] w-full space-y-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-2 rounded-full bg-[var(--color-panel)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] transition hover:bg-[var(--color-panel-2)]"
      >
        ← Back
      </button>
      <div>
        <PageHeader title={t("editHeading")} subtitle={t("editDescription")} />
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <EmployeeDetailsSection
          form={form}
          fieldErrors={fieldErrors}
          locations={locations}
          isPending={pending}
          isLoadingLocations={isLoadingLocations}
          onUpdate={update}
          onLocationChange={(id) => {
            if (
              (form.accessLevel === "supervisor" ||
                form.accessLevel === "manager") &&
              employee.locationId &&
              id !== form.locationId
            ) {
              setPendingLocationId(id);
            } else {
              setForm((f) => ({
                ...f,
                locationId: id,
                supervisorIds: [],
                managerIds: [],
                subordinateIds: [],
              }));
              setFieldErrors({});
              setError(null);
            }
          }}
        />
        <EmployeeAccessSection
          form={form}
          fieldErrors={fieldErrors}
          roles={roles}
          stations={availableStations}
          supervisors={supervisors}
          managers={managersList}
          kitchenStaff={kitchenStaff}
          excludeManagerId={id}
          currentUserRole={me?.role ?? undefined}
          hideAccessLevel={isManagerUser}
          isPending={pending}
          isLoadingRoles={isLoadingRoles}
          isLoadingStations={isLoadingStations}
          isLoadingSupervisors={loadingHierarchy}
          isLoadingManagers={loadingHierarchy}
          isLoadingKitchenStaff={loadingHierarchy}
          stationsBlockedReason={stationsBlockedReason}
          onAccessChange={(level) => {
            setForm((current) => ({
              ...current,
              accessLevel: level as AccessLevel,
              supervisorIds: [],
              managerIds: [],
              subordinateIds: [],
            }));
            setFieldErrors({});
            setError(null);
          }}
          onRolesChange={(ids) => setRoleIds(ids)}
          onStationsChange={setStationIds}
          onSupervisorsChange={(ids) => {
            update("supervisorIds", ids);
            if (ids.length > 0) update("managerIds", []);
          }}
          onManagersChange={(ids) => {
            update("managerIds", ids);
            if (ids.length > 0) update("supervisorIds", []);
          }}
          onSubordinatesChange={(ids) => update("subordinateIds", ids)}
        />
        {error ? (
          <p
            role="alert"
            className="text-sm font-medium text-[var(--color-bad)]"
          >
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] px-6 py-4 shadow-e1 sm:px-8">
          <Button
            type="button"
            variant="neutral"
            onClick={() => router.push(`/${locale}/admin/employees/${id}`)}
          >
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={pending} icon={LuSave}>
            {pending ? t("saving") : t("save")}
          </Button>
        </div>
      </form>
      {pendingLocationId ? (
        <div
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm location change"
        >
          <div className="w-full max-w-[440px] rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--color-ink)]">
              Change location?
            </h3>
            <p className="mt-2 text-sm text-[var(--color-ink-2)]">
              Changing location will update the team under this{" "}
              {form.accessLevel}, as the new location has different employees.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPendingLocationId(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setForm((f) => ({
                    ...f,
                    locationId: pendingLocationId,
                    managerIds: [],
                    supervisorIds: [],
                    subordinateIds: [],
                  }));
                  setPendingLocationId(null);
                }}
              >
                Confirm
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
