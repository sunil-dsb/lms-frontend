"use client";

import * as React from "react";
import { LuBookOpen, LuCheck, LuLoader, LuSearch, LuX } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import type { Procedure } from "@/lib/types";
import { listAvailableSops } from "@/lib/mock-training";
import { useProcedures } from "@/services/library/hooks";
import {
  useBackendCategories,
  useAllSubcategories,
} from "@/services/categories/hooks";

export interface LinkProcedureModalProps {
  open: boolean;
  onClose: () => void;
  initialSelectedIds?: string[];
  onConfirm: (procedureIds: string[]) => void;
  availableProcedures?: Procedure[];
  locale?: string;
}

const EMPTY_IDS: string[] = [];

export function LinkProcedureModal({
  open,
  onClose,
  initialSelectedIds = EMPTY_IDS,
  onConfirm,
  availableProcedures,
  locale = "en",
}: LinkProcedureModalProps): React.ReactElement | null {
  const isEs = locale === "es";

  const [selectedIds, setSelectedIds] =
    React.useState<string[]>(initialSelectedIds);
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [selectedCategoryId, setSelectedCategoryId] = React.useState("all");
  const [selectedSubcategoryId, setSelectedSubcategoryId] =
    React.useState("all");
  const prevOpenRef = React.useRef(false);
  // Keep titles/metadata for already-selected procedures even when filters change.
  const knownProceduresRef = React.useRef<Map<string, Procedure>>(new Map());

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  // Sync initialSelectedIds only when modal transitions from closed to open
  React.useEffect(() => {
    if (open && !prevOpenRef.current) {
      setSelectedIds(initialSelectedIds);
      setSearch("");
      setDebouncedSearch("");
      setSelectedCategoryId("all");
      setSelectedSubcategoryId("all");
    }
    prevOpenRef.current = open;
  }, [open, initialSelectedIds]);

  const filterOptions = React.useMemo(
    () => ({
      status: "published",
      search: debouncedSearch || undefined,
      categoryIds:
        selectedCategoryId !== "all" ? [selectedCategoryId] : undefined,
      subcategoryIds:
        selectedSubcategoryId !== "all" ? [selectedSubcategoryId] : undefined,
    }),
    [debouncedSearch, selectedCategoryId, selectedSubcategoryId],
  );

  // Server-side filtered procedures via GET /api/v1/procedures/filter
  const {
    data: apiData,
    isLoading,
    isFetching,
  } = useProcedures(filterOptions, true, open);
  const { data: categories = [] } = useBackendCategories();
  const { data: allSubcategories = [] } = useAllSubcategories(
    selectedCategoryId !== "all"
      ? { categoryId: selectedCategoryId }
      : undefined,
  );

  const hasActiveFilter =
    Boolean(debouncedSearch) ||
    selectedCategoryId !== "all" ||
    selectedSubcategoryId !== "all";

  // Use live API results directly; only fall back to props when no filter is active
  const filteredProcedures = React.useMemo(() => {
    if (apiData?.procedures) {
      return apiData.procedures;
    }
    if (
      !hasActiveFilter &&
      availableProcedures &&
      availableProcedures.length > 0
    ) {
      return availableProcedures.filter((p) => p.status === "published");
    }
    return [];
  }, [apiData, hasActiveFilter, availableProcedures]);

  // Record every procedure we've seen so selected chips always keep their labels.
  React.useEffect(() => {
    const cache = knownProceduresRef.current;
    for (const p of availableProcedures ?? []) {
      cache.set(p.id, p);
      if (p.slug) cache.set(p.slug, p);
    }
    for (const p of apiData?.procedures ?? []) {
      cache.set(p.id, p);
      if (p.slug) cache.set(p.slug, p);
    }
  }, [availableProcedures, apiData]);

  const activeCategories = React.useMemo(
    () =>
      categories
        .filter((c) => !c.isArchived)
        .sort((a, b) =>
          (isEs ? a.nameEs || a.nameEn : a.nameEn || a.nameEs).localeCompare(
            isEs ? b.nameEs || b.nameEn : b.nameEn || b.nameEs,
          ),
        ),
    [categories, isEs],
  );

  const categoryOptions = React.useMemo(
    () => [
      { value: "all", label: isEs ? "Todas las categorías" : "All categories" },
      ...activeCategories.map((c) => ({
        value: c.id,
        label: isEs ? c.nameEs || c.nameEn : c.nameEn || c.nameEs,
      })),
    ],
    [activeCategories, isEs],
  );

  const subcategoryOptions = React.useMemo(() => {
    const sorted = [...allSubcategories].sort((a, b) =>
      (isEs ? a.nameEs || a.nameEn : a.nameEn || a.nameEs).localeCompare(
        isEs ? b.nameEs || b.nameEn : b.nameEn || b.nameEs,
      ),
    );
    return [
      {
        value: "all",
        label: isEs ? "Todas las subcategorías" : "All subcategories",
      },
      ...sorted.map((sub) => ({
        value: sub.id,
        label: isEs ? sub.nameEs || sub.nameEn : sub.nameEn || sub.nameEs,
      })),
    ];
  }, [allSubcategories, isEs]);

  const selectedProcedures = React.useMemo(() => {
    const cache = knownProceduresRef.current;
    return selectedIds
      .map((id) => cache.get(id))
      .filter((p): p is Procedure => Boolean(p));
  }, [selectedIds, filteredProcedures, availableProcedures]);

  if (!open) return null;

  const handleToggle = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleRemove = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds(selectedIds.filter((item) => item !== id));
  };

  const handleConfirm = () => {
    onConfirm(selectedIds);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close backdrop"
        className="fixed inset-0"
        onClick={onClose}
      />
      <div className="relative flex h-[min(760px,88dvh)] w-full max-w-[580px] flex-col overflow-hidden rounded-[20px] border border-[var(--color-line-2)] bg-[var(--color-surface)] shadow-2xl sm:rounded-[24px]">
        {/* Header */}
        <div className="p-4 sm:p-6 sm:pb-4 border-b border-[var(--color-line-2)] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg sm:text-xl font-bold text-[var(--color-ink)] font-[family-name:var(--font-ui)]">
              {isEs ? "Vincular procedimientos" : "Link procedures"}
            </h3>
            <p className="mt-0_5 sm:mt-1 text-xs text-[var(--color-ink-2)]">
              {isEs
                ? "Selecciona procedimientos para vincular a este contenido."
                : "Select procedures to link into this content."}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0 pt-0_5">
            <span
              className={`inline-flex items-center justify-center px-2 py-0_5 rounded-[var(--radius-sm)] text-xs font-semibold whitespace-nowrap text-center shrink-0 ${
                selectedIds.length > 0
                  ? "bg-[var(--color-brand-50)] text-[var(--color-brand-700)] dark:bg-[var(--color-brand-950)]/60 dark:text-[var(--color-brand-300)] border border-[var(--color-brand-200)] dark:border-[var(--color-brand-800)]"
                  : "bg-[var(--color-wash)] text-[var(--color-ink-2)] border border-[var(--color-line-2)]"
              }`}
            >
              {selectedIds.length} {isEs ? "seleccionados" : "selected"}
            </span>

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-[var(--color-ink-3)] hover:text-[var(--color-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <LuX className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search Bar & Category Filters */}
        <div className="shrink-0 space-y-3 border-b border-[var(--color-line-2)] bg-[var(--color-wash)]/30 px-4 py-3 sm:px-6">
          <div className="relative flex items-center w-full">
            <LuSearch
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-3)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEs ? "Buscar procedimientos..." : "Search procedures..."
              }
              className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-surface)] pl-10 pr-10 text-sm text-[var(--color-ink)] outline-none transition-all placeholder:text-[var(--color-ink-3)] focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={isEs ? "Borrar búsqueda" : "Clear search"}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-[var(--radius-md)] p-1 text-[var(--color-ink-3)] hover:bg-[var(--color-wash)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                <LuX className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <CustomSelect
              value={selectedCategoryId}
              onChange={(val) => {
                setSelectedCategoryId(val);
                setSelectedSubcategoryId("all");
              }}
              options={categoryOptions}
              size="sm"
            />
            <CustomSelect
              value={selectedSubcategoryId}
              onChange={setSelectedSubcategoryId}
              options={subcategoryOptions}
              size="sm"
              disabled={subcategoryOptions.length <= 1}
            />
          </div>
        </div>

        {/* Procedures List */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3 sm:px-6">
          {isLoading || (isFetching && filteredProcedures.length === 0) ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center text-xs text-[var(--color-ink-3)]">
              <LuLoader className="w-6 h-6 animate-spin text-[var(--color-brand-600)]" />
              <span>
                {isEs ? "Cargando procedimientos..." : "Loading procedures..."}
              </span>
            </div>
          ) : filteredProcedures.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--color-ink-2)]">
              {isEs
                ? "No se encontraron procedimientos."
                : "No procedures found."}
            </div>
          ) : (
            filteredProcedures.map((proc) => {
              const isSelected = selectedIds.includes(proc.id);
              const title = isEs
                ? proc.titleEs || proc.titleEn
                : proc.titleEn || proc.titleEs;
              const purpose = isEs
                ? proc.purposeEs || proc.purposeEn
                : proc.purposeEn || proc.purposeEs;

              return (
                <div
                  key={proc.id}
                  onClick={() => handleToggle(proc.id)}
                  role="checkbox"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleToggle(proc.id);
                    }
                  }}
                  className={`group flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] sm:px-4 ${
                    isSelected
                      ? "cursor-pointer border-[var(--color-brand-200)] bg-[var(--color-brand-50)]/70 shadow-2xs dark:border-[var(--color-brand-800)]/60 dark:bg-[var(--color-brand-950)]/40"
                      : "cursor-pointer border-[var(--color-line-2)] bg-[var(--color-surface)] hover:border-[var(--color-line-3)] hover:bg-[var(--color-wash)]"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {/* Custom Checkbox */}
                    <div
                      aria-hidden="true"
                      className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                        isSelected
                          ? "border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white shadow-2xs"
                          : "border-[var(--color-line-3)] bg-[var(--color-surface)] group-hover:border-[var(--color-line-hover)]"
                      }`}
                    >
                      {isSelected && <LuCheck className="w-4 h-4 stroke-[3]" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="min-w-0 truncate text-sm font-semibold text-[var(--color-ink)] font-[family-name:var(--font-ui)]">
                          {title}
                        </span>
                        <span className="shrink-0 rounded-full border border-[var(--color-line-2)] bg-[var(--color-wash)] px-2 text-[11px] font-medium text-[var(--color-ink-2)]">
                          v{proc.version ?? 1}
                        </span>
                        {proc.slug && (
                          <span className="hidden truncate text-xs font-mono text-[var(--color-ink-3)] sm:inline">
                            /{proc.slug}
                          </span>
                        )}
                      </div>
                      {purpose && (
                        <p className="mt-0_5 truncate text-xs text-[var(--color-ink-2)]">
                          {purpose}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Procedures Section */}
        <div className="border-t border-[var(--color-line-2)] bg-[var(--color-wash)]/60 px-4 sm:px-6 py-3 sm:py-3 shrink-0 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-ink)]">
            <span>
              {isEs ? "Procedimientos seleccionados" : "Selected procedures"} (
              {selectedIds.length}):
            </span>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs font-medium text-[var(--color-ink-3)] hover:text-[var(--color-bad)] transition-colors cursor-pointer"
              >
                {isEs ? "Limpiar todos" : "Clear all"}
              </button>
            )}
          </div>

          {selectedIds.length === 0 ? (
            <p className="text-xs text-[var(--color-ink-3)] italic py-0_5">
              {isEs
                ? "Ninguno seleccionado. Elige procedimientos de la lista superior."
                : "None selected. Pick procedures from the list above."}
            </p>
          ) : (
            <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
              {selectedProcedures.map((proc) => {
                const title = isEs
                  ? proc.titleEs || proc.titleEn
                  : proc.titleEn || proc.titleEs;
                return (
                  <span
                    key={proc.id}
                    className="inline-flex shrink-0 items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] border border-[var(--color-ring)] shadow-2xs"
                  >
                    <LuBookOpen className="w-4 h-4 text-[var(--color-brand-700)] shrink-0" />
                    <span className="max-w-[140px] sm:max-w-[180px] truncate">
                      {title}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleRemove(proc.id, e)}
                      title={isEs ? "Eliminar" : "Remove"}
                      className="p-0_5 rounded-full text-[var(--color-brand-700)] hover:text-[var(--color-bad)] hover:bg-black/5 transition-colors cursor-pointer"
                    >
                      <LuX className="w-3 h-3 stroke-[2.5]" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="border-t border-[var(--color-line-2)] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 bg-[var(--color-surface)] shrink-0">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="px-4 text-sm font-medium"
          >
            {isEs ? "Cancelar" : "Cancel"}
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleConfirm}
            disabled={selectedIds.length === 0}
            className="px-6 text-sm font-semibold shadow-sm shrink-0"
          >
            {selectedIds.length > 0
              ? isEs
                ? `Vincular (${selectedIds.length})`
                : `Link (${selectedIds.length})`
              : isEs
                ? "Vincular procedimientos"
                : "Link procedures"}
          </Button>
        </div>
      </div>
    </div>
  );
}
