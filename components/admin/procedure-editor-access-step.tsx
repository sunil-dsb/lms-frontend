"use client";

import * as React from "react";

import { LuLayoutGrid } from "react-icons/lu";

import { FormSection } from "@/components/admin/form-section";
import { IconTile } from "@/components/ui/icon-tile";
import { StatusPill } from "@/components/ui/status-pill";
import { MultiSelectChips } from "@/components/ui/multi-select-chips";

import { cn } from "@/lib/utils";

import {
  AssignBlock,
  CategoryAccordion,
  PromoSection,
} from "./procedure-editor-fields";
import type { ProcedureEditorModel } from "./procedure-editor-model";

export function ProcedureEditorAccessStep({
  model,
}: {
  model: ProcedureEditorModel;
}): React.ReactElement {
  const {
    locale,
    t,
    edit,
    categories,
    subcategoryId,
    setCategoryId,
    setSubcategoryId,
    category,
    stationsSectionRef,
    stationsError,
    setStationsError,
    isGeneral,
    setIsGeneral,
    audience,
    setAudience,
    isEs,
    stations,
    isRecipe,
    isPromo,
    setIsPromo,
    promoStartsAt,
    setPromoStartsAt,
    promoExpiresAt,
    setPromoExpiresAt,
    title,
    people,
    roles,
  } = model;

  return (
    <div className="space-y-6">
      {/* Block 1 — pick the category & subcategory. The accordion shows
          one parent category at a time; the chosen subcategory drives
          what shows below (station row for station-specific
          subcategories, employee list always). */}
      <FormSection
        id="proc-categories"
        icon={LuLayoutGrid}
        title={t("categoriesTitle")}
        subtitle={t("categoriesSubtitle")}
      >
        <CategoryAccordion
          categories={categories}
          selectedSubcategoryId={subcategoryId}
          onSelectSubcategory={(catId, subId) => {
            edit(setCategoryId)(catId);
            edit(setSubcategoryId)(subId);
          }}
          locale={locale}
        />
      </FormSection>

      {/* Block 2 — Scope & stations. Scope is controlled per procedure:
          general procedures apply to every station (no station picker);
          station-specific procedures require at least one station. When
          publish-time validation fails, the section swaps to a red
          border and renders an inline error here. */}
      {category ? (
        <section
          ref={stationsSectionRef}
          id="proc-stations"
          aria-invalid={stationsError}
          className={cn(
            "rounded-[var(--radius-lg)] border bg-[var(--color-surface)] p-6 transition-colors",
            stationsError
              ? "border-[var(--color-bad)] ring-2 ring-[var(--color-bad-tint)]"
              : "border-[var(--color-line)]",
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <IconTile size="xs" icon={LuLayoutGrid} />
            <h3 className="text-sm font-semibold text-[var(--color-ink)]">
              {t("stationsRowTitle")}
            </h3>
            <StatusPill
              tone={stationsError ? "bad" : "info"}
              withDot={stationsError}
            >
              {isGeneral
                ? t("stationsRowNone")
                : audience.stationIds.length === 0 &&
                    audience.employeeIds.length === 0
                  ? isEs
                    ? "Sin acceso seleccionado"
                    : "No access selected"
                  : audience.stationIds.length > 0
                    ? t("stationsRowCount", {
                        count: audience.stationIds.length,
                      })
                    : isEs
                      ? `${audience.employeeIds.length} asignado(s)`
                      : `${audience.employeeIds.length} assigned`}
            </StatusPill>
          </div>
          <p className="mt-2 text-xs leading-meta text-[var(--color-ink-2)]">
            {isEs
              ? "Selecciona una opción para publicar: general, estaciones específicas o empleados asignados."
              : "Select one option to publish: general, specific stations, or assigned employees."}
          </p>

          <div className="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-wash)] p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isGeneral}
                onChange={(e) => {
                  const next = e.target.checked;
                  edit(setIsGeneral)(next);
                  if (next) {
                    edit(setAudience)({
                      ...audience,
                      stationIds: [],
                      employeeIds: [],
                    });
                    setStationsError(false);
                  }
                }}
                className="mt-1 h-4 w-4 rounded border-[var(--color-line-2)] text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
              />
              <div>
                <span className="text-sm font-semibold text-[var(--color-ink)]">
                  {isEs
                    ? "Procedimiento general (aplica a todas las estaciones)"
                    : "General procedure (applies to all stations)"}
                </span>
                <p className="text-xs text-[var(--color-ink-3)] leading-relaxed mt-1">
                  {isEs
                    ? "Los procedimientos generales son visibles para todos y no dependen de estación ni curso. Desmárcalo para restringirlo a estaciones concretas o asignarlo a empleados."
                    : "General procedures are visible to everyone and are not blocked by station or course. Uncheck to restrict to selected stations or assign specific employees."}
                </p>
              </div>
            </label>
          </div>

          {isGeneral ? (
            <p className="mt-3 text-xs leading-meta text-[var(--color-ink-3)]">
              {t("stationsHintGeneral")}
            </p>
          ) : (
            <>
              <div className="relative my-4 flex items-center">
                <div className="flex-1 border-t border-[var(--color-line-2)]" />
                <span className="mx-3 shrink-0 rounded-full bg-[var(--color-panel)] px-2 py-0_5 text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-3)]">
                  {isEs ? "O" : "OR"}
                </span>
                <div className="flex-1 border-t border-[var(--color-line-2)]" />
              </div>
              <p className="text-xs leading-meta text-[var(--color-ink-3)]">
                {t("stationsHintStationSpecific")}
              </p>
              {stationsError ? (
                <p
                  role="alert"
                  className="mt-3 rounded-[var(--radius-md)] bg-[var(--color-bad-tint)] px-3 py-2 text-xs font-semibold text-[var(--color-bad)]"
                >
                  {t("stationsRequired")}
                </p>
              ) : null}
              <div className="mt-3">
                <MultiSelectChips
                  id="who-stations"
                  label={t("stationsAddTitle")}
                  value={audience.stationIds}
                  onChange={(v) => {
                    if (v.length > 0) setStationsError(false);
                    edit(setAudience)({ ...audience, stationIds: v });
                  }}
                  options={stations.map((s) => ({
                    value: s.id,
                    label: s.name,
                  }))}
                  addLabel={t("whoAdd")}
                  emptyText={t("stationsEmpty")}
                />
              </div>

              <div className="relative my-4 flex items-center">
                <div className="flex-1 border-t border-[var(--color-line-2)]" />
                <span className="mx-3 shrink-0 rounded-full bg-[var(--color-panel)] px-2 py-0_5 text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-3)]">
                  {isEs ? "O" : "OR"}
                </span>
                <div className="flex-1 border-t border-[var(--color-line-2)]" />
              </div>

              <div id="proc-assign">
                <AssignBlock
                  people={people.filter(
                    (p) => p.role === "employee" || p.role === "supervisor",
                  )}
                  stations={stations}
                  roles={roles}
                  filterStationIds={
                    audience.stationIds.length > 0 ? audience.stationIds : null
                  }
                  selected={audience.employeeIds}
                  onToggle={(id) => {
                    const next = audience.employeeIds.includes(id)
                      ? audience.employeeIds.filter((x) => x !== id)
                      : [...audience.employeeIds, id];
                    if (next.length > 0) setStationsError(false);
                    edit(setAudience)({ ...audience, employeeIds: next });
                  }}
                  isEs={isEs}
                />
                <p className="mt-3 text-xs leading-meta text-[var(--color-ink-3)]">
                  {isEs
                    ? "Los empleados asignados aquí podrán ver este procedimiento directamente, sin restricciones de estación ni de finalización de curso."
                    : "Assigned employees can view this procedure directly, without station or course-completion checks."}
                </p>
              </div>
            </>
          )}
        </section>
      ) : null}

      {/* Promo Dish Section — only visible for recipe procedures */}
      {isRecipe ? (
        <PromoSection
          isPromo={isPromo}
          onChangeIsPromo={edit(setIsPromo)}
          promoStartsAt={promoStartsAt}
          onChangePromoStartsAt={edit(setPromoStartsAt)}
          promoExpiresAt={promoExpiresAt}
          onChangePromoExpiresAt={edit(setPromoExpiresAt)}
          title={
            (locale === "es" ? title.es || title.en : title.en || title.es) ||
            ""
          }
          stations={stations}
          stationIds={audience.stationIds}
          onChangeStationIds={(sIds) => {
            // Promo stations reuse the procedure's station scope, so
            // clearing the list returns it to general (all stations).
            edit(setIsGeneral)(sIds.length === 0);
            edit(setAudience)({ ...audience, stationIds: sIds });
          }}
          locale={locale}
        />
      ) : null}
    </div>
  );
}
