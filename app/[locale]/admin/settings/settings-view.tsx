"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  LuBriefcase,
  LuMapPin,
  LuPencil,
  LuPlus,
  LuTrash2,
  LuTriangleAlert,
} from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { IconTile } from "@/components/ui/icon-tile";
import { Input } from "@/components/ui/input";
import { LoadingButton } from "@/components/ui/loading-button";
import { toast } from "@/components/ui/toast";
import {
  ApiException,
  createLocation,
  createRole,
  createStation,
  deleteLocation,
  deleteRole,
  deleteStation,
  updateLocation,
  updateRole,
  updateStation,
} from "@/lib/api";
import type { Location, Role, Station } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  MAX_NAME_LENGTH,
  sortByName,
  validateEntityName,
  type DeleteTarget,
  type InlineFormState,
  type SettingsTab,
} from "./settings-types";

interface SettingsViewProps {
  stations: Station[];
  roles: Role[];
  locations: Location[];
  loadError: string | null;
}

const NO_ROLE_VALUE = "__none__";

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiException && err.message) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function SettingsView({
  stations,
  roles,
  locations,
  loadError,
}: SettingsViewProps): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations("admin");
  const ui = useTranslations("admin.settingsUi");

  const initialTab: SettingsTab =
    searchParams.get("tab") === "locations" ? "locations" : "roles";
  const [activeTab, setActiveTab] = React.useState<SettingsTab>(initialTab);

  // Sync tab when URL query changes externally (e.g. back/forward).
  React.useEffect(() => {
    const param = searchParams.get("tab");
    if (param === "locations" || param === "roles") {
      setActiveTab(param);
    }
  }, [searchParams]);

  const [formState, setFormState] = React.useState<InlineFormState>({
    kind: "closed",
  });
  const [draftName, setDraftName] = React.useState("");
  const [draftRoleId, setDraftRoleId] = React.useState<string>(NO_ROLE_VALUE);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<DeleteTarget | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = React.useState(false);

  const lastTriggerRef = React.useRef<HTMLElement | null>(null);

  const sortedRoles = React.useMemo(() => sortByName(roles), [roles]);
  const sortedStations = React.useMemo(() => sortByName(stations), [stations]);
  const sortedLocations = React.useMemo(
    () => sortByName(locations),
    [locations],
  );

  const stationById = React.useMemo(
    () => new Map(sortedStations.map((s) => [s.id, s])),
    [sortedStations],
  );

  const assignedStationIds = React.useMemo(() => {
    const set = new Set<string>();
    for (const r of sortedRoles) {
      for (const sid of r.stationIds ?? []) {
        if (stationById.has(sid)) set.add(sid);
      }
    }
    return set;
  }, [sortedRoles, stationById]);

  const unlinkedStations = React.useMemo(
    () => sortedStations.filter((s) => !assignedStationIds.has(s.id)),
    [sortedStations, assignedStationIds],
  );

  function rememberTrigger(el: HTMLElement | null): void {
    lastTriggerRef.current = el;
  }

  function restoreFocus(): void {
    const el = lastTriggerRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      if (el.isConnected) el.focus();
    });
  }

  function closeForm(shouldRestoreFocus = true): void {
    setFormState({ kind: "closed" });
    setDraftName("");
    setDraftRoleId(NO_ROLE_VALUE);
    setFormError(null);
    if (shouldRestoreFocus) restoreFocus();
  }

  function switchTab(next: SettingsTab): void {
    if (next === activeTab) return;
    closeForm(false);
    setActiveTab(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  function openForm(
    next: InlineFormState,
    initialName: string,
    initialRoleId: string,
    trigger: HTMLElement | null,
  ): void {
    if (isSaving) return;
    rememberTrigger(trigger);
    setDraftName(initialName);
    setDraftRoleId(initialRoleId);
    setFormError(null);
    setFormState(next);
  }

  async function handleSaveRole(excludeId: string | null): Promise<void> {
    const check = validateEntityName(draftName, sortedRoles, excludeId, {
      required: ui("validationRequired"),
      maxLength: ui("validationMaxLength"),
      duplicate: ui("validationDuplicateRole"),
    });
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    setFormError(null);
    setIsSaving(true);
    try {
      if (excludeId) {
        const existing = roles.find((r) => r.id === excludeId);
        await updateRole(excludeId, {
          name: check.value,
          stationIds: existing?.stationIds ?? [],
        });
        toast.success(ui("toastRoleUpdated"));
      } else {
        await createRole({ name: check.value, stationIds: [] });
        toast.success(ui("toastRoleAdded"));
      }
      closeForm();
      router.refresh();
    } catch (err) {
      const msg = errorMessage(err, t("errorGeneric"));
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddStation(roleId: string): Promise<void> {
    const role = roles.find((r) => r.id === roleId);
    if (!role) return;
    const check = validateEntityName(draftName, sortedStations, null, {
      required: ui("validationRequired"),
      maxLength: ui("validationMaxLength"),
      duplicate: ui("validationDuplicateStation"),
    });
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    setFormError(null);
    setIsSaving(true);
    try {
      const { station } = await createStation({ name: check.value });
      const nextStationIds = [
        ...new Set([...(role.stationIds ?? []), station.id]),
      ];
      try {
        await updateRole(role.id, { stationIds: nextStationIds });
      } catch (linkErr) {
        // Roll back orphan station if linking fails so DB stays consistent.
        await deleteStation(station.id).catch(() => undefined);
        throw linkErr;
      }
      toast.success(ui("toastStationAdded"));
      closeForm();
      router.refresh();
    } catch (err) {
      const msg = errorMessage(err, t("errorGeneric"));
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleEditStation(
    stationId: string,
    fromRoleId: string | null,
  ): Promise<void> {
    const station = stationById.get(stationId);
    if (!station) return;
    const check = validateEntityName(draftName, sortedStations, stationId, {
      required: ui("validationRequired"),
      maxLength: ui("validationMaxLength"),
      duplicate: ui("validationDuplicateStation"),
    });
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    const targetRoleId = draftRoleId === NO_ROLE_VALUE ? null : draftRoleId;
    const nameChanged = check.value !== station.name;
    const roleChanged = targetRoleId !== fromRoleId;

    if (!nameChanged && !roleChanged) {
      closeForm();
      return;
    }

    setFormError(null);
    setIsSaving(true);
    try {
      if (nameChanged) {
        await updateStation(stationId, { name: check.value });
      }
      if (roleChanged) {
        if (fromRoleId) {
          const oldRole = roles.find((r) => r.id === fromRoleId);
          if (oldRole) {
            await updateRole(oldRole.id, {
              stationIds: (oldRole.stationIds ?? []).filter(
                (id) => id !== stationId,
              ),
            });
          }
        }
        if (targetRoleId) {
          const newRole = roles.find((r) => r.id === targetRoleId);
          if (newRole) {
            await updateRole(newRole.id, {
              stationIds: [
                ...new Set([...(newRole.stationIds ?? []), stationId]),
              ],
            });
          }
        }
      }
      toast.success(
        roleChanged ? ui("toastStationMoved") : ui("toastStationUpdated"),
      );
      closeForm();
      router.refresh();
    } catch (err) {
      const msg = errorMessage(err, t("errorGeneric"));
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveLocation(excludeId: string | null): Promise<void> {
    const check = validateEntityName(draftName, sortedLocations, excludeId, {
      required: ui("validationRequired"),
      maxLength: ui("validationMaxLength"),
      duplicate: ui("validationDuplicateLocation"),
    });
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    setFormError(null);
    setIsSaving(true);
    try {
      if (excludeId) {
        await updateLocation(excludeId, { name: check.value });
        toast.success(ui("toastLocationUpdated"));
      } else {
        await createLocation({ name: check.value });
        toast.success(ui("toastLocationAdded"));
      }
      closeForm();
      router.refresh();
    } catch (err) {
      const msg = errorMessage(err, t("errorGeneric"));
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === "role") {
        await deleteRole(deleteTarget.id);
        toast.success(ui("toastRoleDeleted"));
      } else if (deleteTarget.kind === "location") {
        await deleteLocation(deleteTarget.id);
        toast.success(ui("toastLocationDeleted"));
      } else {
        // Backend blocks deleting a station while any job role references it.
        // Temporarily unlink it from referencing jobs; restore if DELETE fails
        // (e.g. when employees still use the station).
        const linkedRoles = roles.filter((r) =>
          (r.stationIds ?? []).includes(deleteTarget.id),
        );
        const unlinkedRoleIds: string[] = [];
        try {
          for (const r of linkedRoles) {
            await updateRole(r.id, {
              stationIds: (r.stationIds ?? []).filter(
                (sid) => sid !== deleteTarget.id,
              ),
            });
            unlinkedRoleIds.push(r.id);
          }
          await deleteStation(deleteTarget.id);
          toast.success(ui("toastStationDeleted"));
        } catch (err) {
          for (const rid of unlinkedRoleIds) {
            const orig = linkedRoles.find((r) => r.id === rid);
            if (orig) {
              await updateRole(orig.id, {
                stationIds: orig.stationIds ?? [],
              }).catch(() => undefined);
            }
          }
          throw err;
        }
      }
      setDeleteTarget(null);
      router.refresh();
      restoreFocus();
    } catch (err) {
      const msg = errorMessage(err, t("errorGeneric"));
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  }

  function handleInlineKeyDown(
    event: React.KeyboardEvent<HTMLFormElement>,
  ): void {
    if (event.key === "Escape") {
      event.preventDefault();
      if (!isSaving) closeForm();
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-page">
        <ErrorState
          title={ui("errorTitle")}
          message={ui("errorBody")}
          retryLabel={ui("retry")}
          onRetry={() => router.refresh()}
        />
      </div>
    );
  }

  const deleteModalProps = (() => {
    if (!deleteTarget) return null;
    if (deleteTarget.kind === "station") {
      return {
        title: ui("deleteStationTitle", { name: deleteTarget.name }),
        description: ui("deleteStationBody"),
        confirmLabel: ui("deleteStationConfirm"),
      };
    }
    if (deleteTarget.kind === "role") {
      return {
        title: ui("deleteRoleTitle", { name: deleteTarget.name }),
        description: ui("deleteRoleBody", {
          count: deleteTarget.stationCount,
        }),
        confirmLabel: ui("deleteRoleConfirm"),
      };
    }
    return {
      title: ui("deleteLocationTitle", { name: deleteTarget.name }),
      description: ui("deleteLocationBody"),
      confirmLabel: ui("deleteLocationConfirm"),
    };
  })();

  function renderStationRows(
    list: Station[],
    fromRoleId: string | null,
  ): React.ReactElement[] {
    return list.map((station) => {
      const isEditing =
        formState.kind === "edit-station" &&
        formState.stationId === station.id &&
        formState.fromRoleId === fromRoleId;

      if (isEditing) {
        return (
          <div
            key={`${fromRoleId ?? "unlinked"}-${station.id}`}
            className="border-t border-[var(--color-line)] px-4 py-3 sm:px-6"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleEditStation(station.id, fromRoleId);
              }}
              onKeyDown={handleInlineKeyDown}
              noValidate
              className="space-y-2"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <Input
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={ui("stationNamePlaceholder")}
                    aria-label={ui("stationNameAria")}
                    maxLength={MAX_NAME_LENGTH}
                    disabled={isSaving}
                    autoFocus
                  />
                </div>
                <div className="w-full shrink-0 sm:w-[220px]">
                  <span
                    id={`role-select-label-${station.id}`}
                    className="sr-only"
                  >
                    {ui("selectJobRoleAria", { name: station.name })}
                  </span>
                  <CustomSelect
                    id={`role-select-${station.id}`}
                    ariaLabelledBy={`role-select-label-${station.id}`}
                    value={draftRoleId}
                    onChange={(nextValue) => setDraftRoleId(nextValue)}
                    disabled={isSaving}
                    options={[
                      ...sortedRoles.map((r) => ({
                        value: r.id,
                        label: r.name,
                      })),
                      {
                        value: NO_ROLE_VALUE,
                        label: ui("noJobRole"),
                      },
                    ]}
                  />
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <LoadingButton
                    type="submit"
                    loading={isSaving}
                    loadingLabel={ui("saving")}
                  >
                    {ui("save")}
                  </LoadingButton>
                  <Button
                    type="button"
                    variant="neutral"
                    disabled={isSaving}
                    onClick={() => closeForm()}
                  >
                    {ui("cancel")}
                  </Button>
                </div>
              </div>
              {formError ? (
                <p
                  role="alert"
                  className="text-xs font-medium text-[var(--color-bad)]"
                >
                  {formError}
                </p>
              ) : null}
            </form>
          </div>
        );
      }

      return (
        <div
          key={`${fromRoleId ?? "unlinked"}-${station.id}`}
          className="flex items-center justify-between gap-3 border-t border-[var(--color-line)] px-4 py-2.5 sm:pl-9 sm:pr-6"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full bg-[var(--color-ink-2)]"
            />
            <span className="truncate text-sm font-medium text-[var(--color-ink)]">
              {station.name}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label={ui("editStationAria", { name: station.name })}
              onClick={(e) =>
                openForm(
                  { kind: "edit-station", stationId: station.id, fromRoleId },
                  station.name,
                  fromRoleId ?? NO_ROLE_VALUE,
                  e.currentTarget,
                )
              }
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
            >
              <LuPencil className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={ui("deleteStationAria", { name: station.name })}
              onClick={(e) => {
                rememberTrigger(e.currentTarget);
                setDeleteTarget({
                  kind: "station",
                  id: station.id,
                  name: station.name,
                });
              }}
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-bad-tint)] hover:text-[var(--color-bad)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
            >
              <LuTrash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      );
    });
  }

  return (
    <div className="mx-auto w-full max-w-page space-y-5">
      {/* Underline tabs synced to ?tab=roles|locations */}
      <div
        role="tablist"
        aria-label={ui("tablistLabel")}
        className="flex items-center gap-6 overflow-x-auto border-b border-[var(--color-line-2)] no-scrollbar"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "roles"}
          onClick={() => switchTab("roles")}
          className={cn(
            "relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-2.5 text-sm font-semibold transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-inset",
            activeTab === "roles"
              ? "border-[var(--color-brand)] text-[var(--color-ink)]"
              : "border-transparent text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
          )}
        >
          <span>{ui("tabRolesStations")}</span>
          <span className="inline-flex items-center rounded-full bg-[var(--color-panel)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--color-ink-2)]">
            {sortedRoles.length} · {sortedStations.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "locations"}
          onClick={() => switchTab("locations")}
          className={cn(
            "relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-2.5 text-sm font-semibold transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-inset",
            activeTab === "locations"
              ? "border-[var(--color-brand)] text-[var(--color-ink)]"
              : "border-transparent text-[var(--color-ink-2)] hover:text-[var(--color-ink)]",
          )}
        >
          <span>{ui("tabLocations")}</span>
          <span className="inline-flex items-center rounded-full bg-[var(--color-panel)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--color-ink-2)]">
            {sortedLocations.length}
          </span>
        </button>
      </div>

      {/* JOB ROLES & STATIONS TAB */}
      {activeTab === "roles" ? (
        <div role="tabpanel" className="space-y-5">
          <p className="text-sm leading-body text-[var(--color-ink-2)]">
            {ui("rolesIntro")}
          </p>

          {/* Unassigned stations group — only rendered when needed */}
          {unlinkedStations.length > 0 ? (
            <section
              aria-labelledby="needs-role-heading"
              className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-warn-tint-2)] bg-[var(--color-warn-tint)]"
            >
              <div className="flex items-start gap-3 px-4 py-4 sm:px-6">
                <IconTile
                  icon={LuTriangleAlert}
                  size="md"
                  className="bg-[var(--color-warn-tint-2)] text-[var(--color-warn-ink)]"
                />
                <div className="min-w-0 flex-1">
                  <h2
                    id="needs-role-heading"
                    className="text-base font-semibold leading-heading text-[var(--color-warn-ink)]"
                  >
                    {ui("needsRoleTitle")}
                  </h2>
                  <p className="mt-0.5 text-sm text-[var(--color-ink-2)]">
                    {ui("needsRoleBody")}
                  </p>
                </div>
              </div>
              <div className="bg-[var(--color-surface)]">
                {renderStationRows(unlinkedStations, null)}
              </div>
            </section>
          ) : null}

          {/* Empty state when no job roles exist */}
          {sortedRoles.length === 0 && formState.kind !== "add-role" ? (
            <EmptyState
              icon={LuBriefcase}
              title={ui("emptyRolesTitle")}
              body={ui("emptyRolesBody")}
              action={
                <Button
                  type="button"
                  icon={LuPlus}
                  onClick={(e) =>
                    openForm(
                      { kind: "add-role" },
                      "",
                      NO_ROLE_VALUE,
                      e.currentTarget,
                    )
                  }
                >
                  {ui("addJobRole")}
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {sortedRoles.map((role) => {
                const roleStations = sortByName(
                  (role.stationIds ?? [])
                    .map((sid) => stationById.get(sid))
                    .filter((s): s is Station => s !== undefined),
                );
                const isEditingRole =
                  formState.kind === "edit-role" &&
                  formState.roleId === role.id;
                const isAddingStation =
                  formState.kind === "add-station" &&
                  formState.roleId === role.id;

                return (
                  <article
                    key={role.id}
                    className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)]"
                  >
                    {/* Card Header */}
                    <div className="flex items-center gap-3 px-4 py-4 sm:px-6">
                      <IconTile
                        icon={LuBriefcase}
                        size="md"
                        className="bg-[var(--color-brand-tint)] text-[var(--color-brand-700)]"
                      />
                      {isEditingRole ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleSaveRole(role.id);
                          }}
                          onKeyDown={handleInlineKeyDown}
                          noValidate
                          className="min-w-0 flex-1 space-y-2"
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <Input
                              value={draftName}
                              onChange={(e) => {
                                setDraftName(e.target.value);
                                if (formError) setFormError(null);
                              }}
                              placeholder={ui("roleNamePlaceholder")}
                              aria-label={ui("roleNameAria")}
                              maxLength={MAX_NAME_LENGTH}
                              disabled={isSaving}
                              autoFocus
                              className="min-w-0 flex-1"
                            />
                            <div className="flex items-center gap-2 shrink-0">
                              <LoadingButton
                                type="submit"
                                loading={isSaving}
                                loadingLabel={ui("saving")}
                              >
                                {ui("save")}
                              </LoadingButton>
                              <Button
                                type="button"
                                variant="neutral"
                                disabled={isSaving}
                                onClick={() => closeForm()}
                              >
                                {ui("cancel")}
                              </Button>
                            </div>
                          </div>
                          {formError ? (
                            <p
                              role="alert"
                              className="text-xs font-medium text-[var(--color-bad)]"
                            >
                              {formError}
                            </p>
                          ) : null}
                        </form>
                      ) : (
                        <>
                          <div className="min-w-0 flex-1">
                            <h2 className="truncate text-base font-semibold leading-heading text-[var(--color-ink)]">
                              {role.name}
                            </h2>
                            <p className="text-xs text-[var(--color-ink-2)]">
                              {ui("stationCount", {
                                count: roleStations.length,
                              })}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              aria-label={ui("editRoleAria", {
                                name: role.name,
                              })}
                              onClick={(e) =>
                                openForm(
                                  { kind: "edit-role", roleId: role.id },
                                  role.name,
                                  NO_ROLE_VALUE,
                                  e.currentTarget,
                                )
                              }
                              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                            >
                              <LuPencil className="size-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={ui("deleteRoleAria", {
                                name: role.name,
                              })}
                              onClick={(e) => {
                                rememberTrigger(e.currentTarget);
                                setDeleteTarget({
                                  kind: "role",
                                  id: role.id,
                                  name: role.name,
                                  stationCount: roleStations.length,
                                });
                              }}
                              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-bad-tint)] hover:text-[var(--color-bad)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                            >
                              <LuTrash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Station rows or empty hint */}
                    {roleStations.length === 0 ? (
                      <div className="border-t border-[var(--color-line)] px-4 py-3 text-sm text-[var(--color-ink-3)] sm:px-6">
                        {ui("roleEmptyStations")}
                      </div>
                    ) : (
                      <div>{renderStationRows(roleStations, role.id)}</div>
                    )}

                    {/* Dashed-top footer: add station inline */}
                    <div className="border-t border-dashed border-[var(--color-line-2)]">
                      {isAddingStation ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleAddStation(role.id);
                          }}
                          onKeyDown={handleInlineKeyDown}
                          noValidate
                          className="space-y-2 px-4 py-3 sm:px-6"
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <Input
                              value={draftName}
                              onChange={(e) => {
                                setDraftName(e.target.value);
                                if (formError) setFormError(null);
                              }}
                              placeholder={ui("stationNamePlaceholder")}
                              aria-label={ui("stationNameAria")}
                              maxLength={MAX_NAME_LENGTH}
                              disabled={isSaving}
                              autoFocus
                              className="min-w-0 flex-1"
                            />
                            <div className="flex items-center gap-2 shrink-0">
                              <LoadingButton
                                type="submit"
                                loading={isSaving}
                                loadingLabel={ui("saving")}
                              >
                                {ui("save")}
                              </LoadingButton>
                              <Button
                                type="button"
                                variant="neutral"
                                disabled={isSaving}
                                onClick={() => closeForm()}
                              >
                                {ui("cancel")}
                              </Button>
                            </div>
                          </div>
                          {formError ? (
                            <p
                              role="alert"
                              className="text-xs font-medium text-[var(--color-bad)]"
                            >
                              {formError}
                            </p>
                          ) : null}
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) =>
                            openForm(
                              { kind: "add-station", roleId: role.id },
                              "",
                              role.id,
                              e.currentTarget,
                            )
                          }
                          className="inline-flex min-h-11 w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-[var(--color-brand-700)] transition-colors hover:bg-[var(--color-brand-tint)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-ring)] sm:pl-9 sm:pr-6"
                        >
                          <LuPlus
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {ui("addStationToRole", { role: role.name })}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Bottom dashed full-width Add Job Role button / inline form */}
          {formState.kind === "add-role" ? (
            <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-3)] bg-[var(--color-surface)] p-4 sm:px-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSaveRole(null);
                }}
                onKeyDown={handleInlineKeyDown}
                noValidate
                className="space-y-2"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Input
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={ui("roleNamePlaceholder")}
                    aria-label={ui("roleNameAria")}
                    maxLength={MAX_NAME_LENGTH}
                    disabled={isSaving}
                    autoFocus
                    className="min-w-0 flex-1"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <LoadingButton
                      type="submit"
                      loading={isSaving}
                      loadingLabel={ui("saving")}
                    >
                      {ui("save")}
                    </LoadingButton>
                    <Button
                      type="button"
                      variant="neutral"
                      disabled={isSaving}
                      onClick={() => closeForm()}
                    >
                      {ui("cancel")}
                    </Button>
                  </div>
                </div>
                {formError ? (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[var(--color-bad)]"
                  >
                    {formError}
                  </p>
                ) : null}
              </form>
            </div>
          ) : sortedRoles.length > 0 ? (
            <button
              type="button"
              onClick={(e) =>
                openForm(
                  { kind: "add-role" },
                  "",
                  NO_ROLE_VALUE,
                  e.currentTarget,
                )
              }
              className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-3)] bg-[var(--color-surface)] px-4 py-3 text-sm font-semibold text-[var(--color-brand-700)] transition-colors hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
            >
              <LuPlus className="size-4 shrink-0" aria-hidden="true" />
              <span>{ui("addJobRole")}</span>
            </button>
          ) : null}
        </div>
      ) : (
        /* LOCATIONS TAB */
        <div role="tabpanel" className="space-y-4">
          <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)]">
            {sortedLocations.length === 0 &&
            formState.kind !== "add-location" ? (
              <div className="p-6">
                <EmptyState
                  compact
                  icon={LuMapPin}
                  title={ui("emptyLocationsTitle")}
                  body={ui("emptyLocationsBody")}
                />
              </div>
            ) : (
              <div>
                {sortedLocations.map((loc, idx) => {
                  const isEditing =
                    formState.kind === "edit-location" &&
                    formState.locationId === loc.id;

                  return (
                    <div
                      key={loc.id}
                      className={cn(
                        "px-4 py-3 sm:px-6",
                        idx > 0 && "border-t border-[var(--color-line)]",
                      )}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleSaveLocation(loc.id);
                          }}
                          onKeyDown={handleInlineKeyDown}
                          noValidate
                          className="space-y-2"
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <Input
                              value={draftName}
                              onChange={(e) => {
                                setDraftName(e.target.value);
                                if (formError) setFormError(null);
                              }}
                              placeholder={ui("locationNamePlaceholder")}
                              aria-label={ui("locationNameAria")}
                              maxLength={MAX_NAME_LENGTH}
                              disabled={isSaving}
                              autoFocus
                              className="min-w-0 flex-1"
                            />
                            <div className="flex items-center gap-2 shrink-0">
                              <LoadingButton
                                type="submit"
                                loading={isSaving}
                                loadingLabel={ui("saving")}
                              >
                                {ui("save")}
                              </LoadingButton>
                              <Button
                                type="button"
                                variant="neutral"
                                disabled={isSaving}
                                onClick={() => closeForm()}
                              >
                                {ui("cancel")}
                              </Button>
                            </div>
                          </div>
                          {formError ? (
                            <p
                              role="alert"
                              className="text-xs font-medium text-[var(--color-bad)]"
                            >
                              {formError}
                            </p>
                          ) : null}
                        </form>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <IconTile
                              icon={LuMapPin}
                              size="sm"
                              tone="neutral"
                            />
                            <span className="truncate text-sm font-medium text-[var(--color-ink)]">
                              {loc.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              aria-label={ui("editLocationAria", {
                                name: loc.name,
                              })}
                              onClick={(e) =>
                                openForm(
                                  { kind: "edit-location", locationId: loc.id },
                                  loc.name,
                                  NO_ROLE_VALUE,
                                  e.currentTarget,
                                )
                              }
                              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                            >
                              <LuPencil className="size-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={ui("deleteLocationAria", {
                                name: loc.name,
                              })}
                              onClick={(e) => {
                                rememberTrigger(e.currentTarget);
                                setDeleteTarget({
                                  kind: "location",
                                  id: loc.id,
                                  name: loc.name,
                                });
                              }}
                              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] text-[var(--color-ink-3)] transition-colors hover:bg-[var(--color-bad-tint)] hover:text-[var(--color-bad)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                            >
                              <LuTrash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add location footer row */}
            <div className="border-t border-dashed border-[var(--color-line-2)]">
              {formState.kind === "add-location" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSaveLocation(null);
                  }}
                  onKeyDown={handleInlineKeyDown}
                  noValidate
                  className="space-y-2 px-4 py-3 sm:px-6"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      value={draftName}
                      onChange={(e) => {
                        setDraftName(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder={ui("locationNamePlaceholder")}
                      aria-label={ui("locationNameAria")}
                      maxLength={MAX_NAME_LENGTH}
                      disabled={isSaving}
                      autoFocus
                      className="min-w-0 flex-1"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <LoadingButton
                        type="submit"
                        loading={isSaving}
                        loadingLabel={ui("saving")}
                      >
                        {ui("save")}
                      </LoadingButton>
                      <Button
                        type="button"
                        variant="neutral"
                        disabled={isSaving}
                        onClick={() => closeForm()}
                      >
                        {ui("cancel")}
                      </Button>
                    </div>
                  </div>
                  {formError ? (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[var(--color-bad)]"
                    >
                      {formError}
                    </p>
                  ) : null}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={(e) =>
                    openForm(
                      { kind: "add-location" },
                      "",
                      NO_ROLE_VALUE,
                      e.currentTarget,
                    )
                  }
                  className="inline-flex min-h-11 w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-[var(--color-brand-700)] transition-colors hover:bg-[var(--color-brand-tint)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-ring)] sm:px-6"
                >
                  <LuPlus className="size-4 shrink-0" aria-hidden="true" />
                  <span>{ui("addLocation")}</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Delete confirmation modal */}
      <ConfirmModal
        open={deleteTarget !== null}
        title={deleteModalProps?.title ?? ""}
        description={deleteModalProps?.description}
        confirmLabel={deleteModalProps?.confirmLabel ?? ui("save")}
        cancelLabel={ui("cancel")}
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
            restoreFocus();
          }
        }}
      />
    </div>
  );
}
