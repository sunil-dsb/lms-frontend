import { isPromoExpired } from "@/lib/promos";
import { categorySlugsMatch } from "@/services/categories/api";
import type { Category, Procedure, ProcedureStatus } from "@/lib/types";

type SortBy = "updated_desc" | "updated_asc" | "title_asc" | "title_desc";
type StatusFilter = "all" | ProcedureStatus | "archived" | "promos";
type EmployeeScope = "all" | "assigned" | "promos";

export function filterExplorerProcedures(input: {
  allProcedures: Procedure[];
  selectedCategorySlug: string;
  selectedSubcategoryId: string;
  employeeScope: EmployeeScope;
  statusFilter: StatusFilter;
  stationFilter: string;
  searchQuery: string;
  sortBy: SortBy;
  isEs: boolean;
  categoryList: Category[];
  categorySlugMap: Map<string, string>;
}): Procedure[] {
  const {
    allProcedures,
    selectedCategorySlug,
    selectedSubcategoryId,
    employeeScope,
    statusFilter,
    stationFilter,
    searchQuery,
    sortBy,
    isEs,
    categoryList,
    categorySlugMap,
  } = input;
  return allProcedures
    .filter((p) => {
      // Category Filter
      if (selectedCategorySlug !== "all") {
        const procCat =
          p.category ??
          (p.subcategoryId
            ? categoryList.find((c) =>
                c.subcategories?.some((s) => s.id === p.subcategoryId),
              )
            : null);
        if (!procCat) return false;
        const rawKey = procCat.slug || procCat.id;
        const canonicalSlug = categorySlugMap.get(rawKey) || procCat.slug;
        if (!categorySlugsMatch(canonicalSlug, selectedCategorySlug))
          return false;
      }

      // Employee-style view scope (All / Assigned to me / Promo dishes).
      // "Assigned to me" keeps only directly assigned rows; the payload is
      // already limited to procedures this employee can access.
      if (employeeScope === "assigned" && p.isDirectlyAssigned !== true) {
        return false;
      }
      if (employeeScope === "promos" && !p.isPromo) return false;

      // Promo selection returns every promo dish, regardless of procedure status.
      const isRowArchived = Boolean(
        p.isArchived || p.status === "archived" || isPromoExpired(p),
      );
      if (statusFilter === "promos") {
        if (!p.isPromo) return false;
      } else if (statusFilter === "archived") {
        if (!isRowArchived) return false;
      } else {
        if (isRowArchived) return false;
        if (statusFilter !== "all" && p.status !== statusFilter) return false;
      }

      // Subcategory Filter — string match on the procedure's FK. The
      // dropdown's options are already scoped to the selected category,
      // so an empty result means "no procedures in this subcategory yet".
      if (selectedSubcategoryId !== "all") {
        if (!p.subcategoryId || p.subcategoryId !== selectedSubcategoryId) {
          return false;
        }
      }

      // Station Filter — keep kitchen-wide procedures (mode: 'all') and the
      // ones whose stationScope explicitly names the picked station.
      // Procedures with no stationScope are treated as kitchen-wide.
      if (stationFilter !== "all") {
        const scope = p.stationScope;
        if (
          scope &&
          scope.mode === "specific" &&
          !scope.stationIds.includes(stationFilter)
        ) {
          return false;
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleEn = (p.titleEn || "").toLowerCase();
        const titleEs = (p.titleEs || "").toLowerCase();
        const purposeEn = (p.purposeEn || "").toLowerCase();
        const purposeEs = (p.purposeEs || "").toLowerCase();
        const slug = (p.slug || "").toLowerCase();
        const catName = p.category
          ? (isEs ? p.category.nameEs : p.category.nameEn).toLowerCase()
          : "";

        const match =
          titleEn.includes(q) ||
          titleEs.includes(q) ||
          purposeEn.includes(q) ||
          purposeEs.includes(q) ||
          slug.includes(q) ||
          catName.includes(q);

        if (!match) return false;
      }

      return true;
    })
    .sort((a, b) => {
      // Prioritize Guacamole Fresco dish at the top on default / updated sort
      const isGuacA =
        a.id === "proc-guacamole-fresco" || a.slug === "guacamole-fresco"
          ? 1
          : 0;
      const isGuacB =
        b.id === "proc-guacamole-fresco" || b.slug === "guacamole-fresco"
          ? 1
          : 0;
      if ((!sortBy || sortBy === "updated_desc") && isGuacA !== isGuacB) {
        return isGuacB - isGuacA;
      }
      if (sortBy === "title_asc") {
        const titleA = (
          isEs ? a.titleEs || a.titleEn : a.titleEn || a.titleEs
        ).toLowerCase();
        const titleB = (
          isEs ? b.titleEs || b.titleEn : b.titleEn || b.titleEs
        ).toLowerCase();
        return titleA.localeCompare(titleB);
      }
      if (sortBy === "title_desc") {
        const titleA = (
          isEs ? a.titleEs || a.titleEn : a.titleEn || a.titleEs
        ).toLowerCase();
        const titleB = (
          isEs ? b.titleEs || b.titleEn : b.titleEn || b.titleEs
        ).toLowerCase();
        return titleB.localeCompare(titleA);
      }
      if (sortBy === "updated_asc") {
        return (
          new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
        );
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
}
