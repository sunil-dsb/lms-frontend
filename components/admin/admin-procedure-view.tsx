"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  LuArchive,
  LuArchiveRestore,
  LuArrowLeft,
  LuCircleCheck,
  LuPencil,
  LuLoader,
  LuSparkles,
  LuTrash2,
} from "react-icons/lu";
import {
  ApiException,
  canPublishProcedure,
  deleteProcedure,
  fetchQuizById,
  setProcedureState,
  clearLibraryListCache,
} from "@/lib/api";
import { updateProcedure, updateProcedurePromo } from "@/services/library/api";
import { PromoConfigModal, type PromoData } from "./promo-config-modal";
import { useQueryClient } from "@tanstack/react-query";
import {
  PROCEDURES_QUERY_KEY,
  ASSIGNED_PROCEDURES_QUERY_KEY,
  useProcedureVersions,
} from "@/services/library/hooks";
import { VersionSelector } from "@/components/admin/version-selector";
import type { Employee, Procedure, ProcedureStatus } from "@/lib/types";
import { canManageProcedures } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { RowActions, type RowActionItem } from "@/components/ui/row-actions";
import { ProcedureArticleBody } from "@/components/doc/procedure-article-body";
import { CookBarAction } from "@/components/doc/cook-bar-action";
import type { ProcedureBlock } from "@/lib/types";

interface AdminProcedureViewProps {
  locale: string;
  procedure: Procedure;
  employee: Employee;
}

export function AdminProcedureView({
  locale,
  procedure: initial,
  employee,
}: AdminProcedureViewProps): React.ReactElement {
  const t = useTranslations("admin.library.detail");
  const tRow = useTranslations("admin");
  const router = useRouter();
  const canManage = canManageProcedures(employee.role);

  const queryClient = useQueryClient();
  const [proc, setProc] = React.useState<Procedure>(initial);
  const [error, setError] = React.useState<string | null>(null);
  const [promoModalOpen, setPromoModalOpen] = React.useState(false);
  const [isNavigatingToEdit, setIsNavigatingToEdit] = React.useState(false);

  const { data: versions = [], isLoading: isLoadingVersions } =
    useProcedureVersions(proc?.rootProcedureId || proc?.id);

  const handleSavePromo = async (data: PromoData) => {
    if (!proc) return;
    try {
      const updated = await updateProcedurePromo(proc.id, {
        isPromo: data.isPromo,
        promoStartsAt: data.promoStartsAt,
        promoExpiresAt: data.promoExpiresAt,
        promoAudience: data.promoAudience,
        assignUsers: data.promoEmployeeIds,
        stationIds: data.stationIds,
      });
      setProc(updated);
      clearLibraryListCache();
      await queryClient.invalidateQueries({ queryKey: PROCEDURES_QUERY_KEY });
      await queryClient.invalidateQueries({
        queryKey: ASSIGNED_PROCEDURES_QUERY_KEY,
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("lms_procedures_updated"));
        try {
          localStorage.setItem("lms_promo_sync", Date.now().toString());
        } catch {
          // ignore
        }
      }
      router.refresh();
    } catch (err) {
      console.error("Failed to update promo settings:", err);
    }
  };

  const [, setQuizTick] = React.useState(0);
  React.useEffect(() => {
    if (!proc?.quizId) return;
    let isMounted = true;
    fetchQuizById(proc.quizId).then(() => {
      if (isMounted) setQuizTick((n) => n + 1);
    });
    return () => {
      isMounted = false;
    };
  }, [proc?.quizId]);

  const transition = React.useCallback(
    async (change: {
      status?: ProcedureStatus;
      isArchived?: boolean;
    }): Promise<void> => {
      setError(null);
      try {
        const updated = await setProcedureState(proc.id, change, { row: proc });
        setProc(updated);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("lms_procedures_updated"));
        }
      } catch (err) {
        setError(t("errorTransition"));
        if (!(err instanceof ApiException)) throw err;
      }
    },
    [proc.id, t],
  );

  const handleDelete = React.useCallback(async (): Promise<void> => {
    setError(null);
    try {
      await deleteProcedure(proc.id);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("lms_procedures_updated"));
      }
      router.push(`/${locale}/admin/library`);
      router.refresh();
    } catch (err) {
      setError(t("errorDelete"));
      if (!(err instanceof ApiException)) throw err;
    }
  }, [proc.id, locale, router, t]);

  // The kebab's three items follow the same shape as the explorer's row
  // kebab, so the manager learns one menu and meets it twice.
  const publishable = canPublishProcedure(proc);
  const actionItems = React.useMemo<RowActionItem[]>(() => {
    const items: (RowActionItem | null)[] = [
      // 1. Status toggle: hidden while archived — restore first, status flips
      //    after. Same ordering as the list-row kebab. Publish is always
      //    offered for drafts; when the procedure isn't placed yet the click
      //    redirects to the editor's Access step with the reason shown. The
      //    guard in setProcedureState backs this up for direct callers.
      proc.isArchived
        ? null
        : proc.status === "draft"
          ? {
              label: t("actionsPublish"),
              icon: LuCircleCheck,
              onSelect: () => {
                if (!publishable) {
                  router.push(
                    `/${locale}/admin/library/${proc.slug || proc.id}/edit?step=access&publishBlocked=1`,
                  );
                  return;
                }
                void transition({ status: "published" });
              },
            }
          : null,
      // 2. Archive / Restore
      proc.isArchived
        ? {
            label: t("actionsRestore"),
            icon: LuArchiveRestore,
            onSelect: () => void transition({ isArchived: false }),
          }
        : {
            label: t("actionsArchive"),
            icon: LuArchive,
            onSelect: () => void transition({ isArchived: true }),
          },
      proc.isArchived
        ? null
        : {
            label: proc.isPromo
              ? locale === "es"
                ? "Editar promoción"
                : "Edit promo"
              : locale === "es"
                ? "Agregar a promoción"
                : "Add to promo",
            icon: LuSparkles,
            onSelect: () => setPromoModalOpen(true),
          },
      // 3. Delete — destructive, gets the inline-confirm panel from RowActions.
      {
        label: t("actionsDelete"),
        icon: LuTrash2,
        destructive: true,
        onSelect: () => void handleDelete(),
      },
    ];
    return items.filter((item): item is RowActionItem => item !== null);
  }, [proc, t, publishable, transition, handleDelete, router, locale]);

  // The cook-mode CTA in the top chrome bar belongs to the page's first
  // recipe block. We compute it from the loaded `proc` so a freshly-edited
  // procedure re-evaluates on save without unmounting the chrome.
  const cookBlockId = React.useMemo<string | null>(() => {
    const blocks =
      (proc?.bodyEn?.blocks?.length ?? 0) > 0
        ? proc.bodyEn!.blocks
        : (proc?.bodyEs?.blocks ?? []);
    const recipe = blocks.find(
      (b): b is Extract<ProcedureBlock, { kind: "recipe" }> =>
        b.kind === "recipe",
    );
    if (recipe) return recipe.id ?? `recipe-${recipe.factors?.length ?? 0}`;
    const hasMethod = blocks.some((b) => b.kind === "method");
    if (hasMethod) return `steps-${proc.id}`;
    return null;
  }, [proc]);

  return (
    <div className="mx-auto w-full max-w-doc space-y-4 sm:space-y-6 overflow-hidden">
      {/* Top chrome bar: back arrow + breadcrumb on the left, Edit + kebab on the right */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-2 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("back")}
            onClick={() => router.push(`/${locale}/admin/library`)}
          >
            <LuArrowLeft aria-hidden="true" />
          </Button>
          <Link
            href={`/${locale}/admin/library`}
            className="hidden sm:inline text-sm font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
          >
            {t("eyebrow")}
          </Link>

          <VersionSelector
            currentId={proc.id}
            currentVersion={proc.version || 1}
            isCurrentArchived={Boolean(
              proc.isArchived || proc.status === "archived",
            )}
            versions={versions}
            isLoading={isLoadingVersions}
            locale={locale}
            onSelectVersion={(targetId) => {
              const target = versions.find((v) => v.id === targetId);
              if (target) {
                setProc(target);
                if (typeof window !== "undefined") {
                  window.history.replaceState(
                    null,
                    "",
                    `/${locale}/admin/library/${target.slug || target.id}`,
                  );
                }
              }
            }}
          />
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
          {cookBlockId ? (
            <CookBarAction
              procedureId={proc.id}
              recipeBlockId={cookBlockId}
              locale={locale === "es" ? "es" : "en"}
            />
          ) : null}
          {canManage ? (
            <div className="flex items-center gap-2 sm:gap-2 shrink-0">
              {proc.isArchived ? (
                <span className="rounded px-3 py-1 text-xs font-semibold bg-[var(--color-panel-2)] text-[var(--color-ink-3)]">
                  {locale === "es"
                    ? "Versión archivada (solo lectura)"
                    : "Archived version (read-only)"}
                </span>
              ) : (
                <Button
                  variant="secondary"
                  icon={isNavigatingToEdit ? LuLoader : LuPencil}
                  disabled={isNavigatingToEdit}
                  onClick={() => {
                    setIsNavigatingToEdit(true);
                    window.scrollTo({
                      top: 0,
                      left: 0,
                      behavior: "instant" as ScrollBehavior,
                    });
                    router.push(
                      `/${locale}/admin/library/${proc.slug || proc.id}/edit`,
                    );
                  }}
                >
                  <span className="hidden sm:inline">
                    {isNavigatingToEdit
                      ? locale === "es"
                        ? "Cargando..."
                        : "Loading..."
                      : t("actionsEdit")}
                  </span>
                </Button>
              )}
              <RowActions
                triggerLabel={tRow("rowActionsLabel")}
                items={actionItems}
              />
            </div>
          ) : null}
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-md border border-[var(--color-line)] bg-[var(--color-bad-tint)] px-4 py-2 text-sm font-semibold text-[var(--color-bad)]"
        >
          {error}
        </p>
      ) : null}

      {/* Why Publish is missing from the kebab: drafts without stations that
          aren't General can't go live. Shown instead of silence so the
          manager knows what to fix (assign a station in the editor). */}
      {canManage &&
      !proc.isArchived &&
      proc.status === "draft" &&
      !publishable ? (
        <p className="rounded-md border border-[var(--color-line)] bg-[var(--color-panel)] px-4 py-2 text-sm text-[var(--color-ink-2)]">
          {t("publishBlocked")}
        </p>
      ) : null}

      <ProcedureArticleBody
        proc={proc}
        employee={employee}
        effectiveRole="admin"
        locale={locale}
      />

      <PromoConfigModal
        open={promoModalOpen}
        procedure={proc}
        onClose={() => setPromoModalOpen(false)}
        onSave={handleSavePromo}
        locale={locale}
      />
    </div>
  );
}
