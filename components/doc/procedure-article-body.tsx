"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  Allergen,
  Cover,
  DocControl,
  DocHead,
  DocPurpose,
  Facts,
} from "@/components/doc";
import { DocBehaviour } from "@/components/doc/doc-behaviour";
import { BlockRenderer, findAllergen } from "@/components/doc/block-renderer";
import { CookModeLauncher } from "@/components/doc/cook-mode-launcher";
import { QuizReader } from "@/components/doc/quiz-reader";
import { Watermark } from "@/components/doc/watermark";
import { ContentProtection } from "@/components/security/content-protection";
import { normalizeRole } from "@/lib/rbac";
import { LuSparkles, LuArrowDown, LuCheck, LuLoader } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { getQuizById } from "@/lib/api";
import { markProcedureReviewed } from "@/services/library/api";
import { useQueryClient } from "@tanstack/react-query";
import { PROCEDURES_QUERY_KEY } from "@/services/library/hooks";
import type { Employee, Procedure, ProcedureBlock } from "@/lib/types";

interface ProcedureArticleBodyProps {
  proc: Procedure;
  employee?: Employee;
  effectiveRole: "admin" | "employee";
  locale: string;
  hideQuiz?: boolean;
  docBar?: React.ReactNode;
}

function splitCover(blocks: ProcedureBlock[]): {
  cover?: { src: string; alt: string };
  rest: ProcedureBlock[];
} {
  const i = blocks.findIndex(
    (b, idx) => b.kind === "image" && Boolean(b.src) && idx === 0,
  );
  if (i === -1) return { rest: blocks };
  const b = blocks[i] as Extract<ProcedureBlock, { kind: "image" }>;
  return {
    cover: { src: b.src, alt: b.alt?.en || b.alt?.es || "" },
    rest: blocks.filter((_, n) => n !== i),
  };
}

/**
 * The body of a procedure page: cover, header, allergen, purpose, facts (admin),
 * body blocks, quiz reader, and doc-control (admin). Both the cook read page
 * (`/procedures/[id]`) and the admin detail page (`/admin/library/[id]`) render
 * this — only their surrounding chrome differs.
 *
 * Pulled out of `procedure-view-client.tsx` so the read body has exactly one
 * source of truth. Role-aware chrome (DocBar vs back link, TabBar, wrapper
 * background) stays at the call site; this component renders the same thing
 * for both roles, gating the admin-only blocks on `effectiveRole`.
 */
export function ProcedureArticleBody({
  proc,
  employee,
  effectiveRole,
  locale,
  hideQuiz,
  docBar,
}: ProcedureArticleBodyProps): React.ReactElement {
  const t = useTranslations("employee.doc");
  const queryClient = useQueryClient();
  const [reviewSaved, setReviewSaved] = React.useState(false);
  const [savingReview, setSavingReview] = React.useState(false);
  const [reviewError, setReviewError] = React.useState(false);
  const labels = {
    updatedOn: t.raw("updatedOn") as string,
    uncategorised: t("uncategorised"),
    factCategory: t("factCategory"),
    factStatus: t("factStatus"),
    factUpdated: t("factUpdated"),
    factLanguages: t("factLanguages"),
    published: t("published"),
    draft: t("draft"),
    englishOnly: t("englishOnly"),
    ctlReference: t("ctlReference"),
    ctlUpdated: t("ctlUpdated"),
    ctlStatus: t("ctlStatus"),
    ctlLanguages: t("ctlLanguages"),
  };

  const isAdmin =
    effectiveRole === "admin" ||
    employee?.role === "admin" ||
    employee?.role === "super_admin";
  const actorRole = normalizeRole(employee?.role);
  const isLibraryAdmin = actorRole === "super_admin" || actorRole === "manager";
  const canBypassCopyProtection =
    employee?.role === "admin" || employee?.role === "super_admin";
  const isEs = locale === "es";

  const title = isEs
    ? proc.titleEs || proc.titleEn
    : proc.titleEn || proc.titleEs;
  const purpose = isEs
    ? proc.purposeEs || proc.purposeEn
    : proc.purposeEn || proc.purposeEs;
  const bodyEsBlocks = proc.bodyEs?.blocks ?? [];
  const bodyEnBlocks = proc.bodyEn?.blocks ?? [];
  const chosen = isEs && bodyEsBlocks.length > 0 ? proc.bodyEs : proc.bodyEn;
  const { cover, rest } = splitCover(chosen?.blocks ?? []);
  const hasPreviousBody = Boolean(
    isEs
      ? proc.previousBodyEs || proc.previousBodyEn
      : proc.previousBodyEn || proc.previousBodyEs,
  );
  const previousBlocks = isEs
    ? (proc.previousBodyEs?.blocks ?? proc.previousBodyEn?.blocks ?? [])
    : (proc.previousBodyEn?.blocks ?? proc.previousBodyEs?.blocks ?? []);
  const previousRest = splitCover(previousBlocks).rest;
  // Backend only computes `hasUnreviewedChanges` for non-admin actors
  // (employees and supervisors). In the admin procedure view `isAdmin`
  // reflects admin chrome/role, so key the review action off the flag itself
  // rather than gating it on `!isAdmin` — otherwise supervisors, who do get
  // the flag, never see "Mark changes reviewed".
  // Managers/admins author procedures and are not tracked as reviewers, so the
  // review banner and "Mark changes reviewed" action only apply to employees
  // and supervisors.
  const hasUnreviewedChanges =
    !isLibraryAdmin &&
    (proc.hasUnreviewedChanges ?? (!isAdmin ? hasPreviousBody : false));
  const hasPendingReview = !reviewSaved && hasUnreviewedChanges;
  const showChangeComparison = hasPendingReview;
  const hoisted = findAllergen(rest);
  const allergen = hoisted?.allergen;

  const cat = proc.category;
  const rawSub = (proc as any).subcategory;
  const categoryLabel = cat
    ? isEs
      ? cat.nameEs || cat.nameEn
      : cat.nameEn || cat.nameEs
    : rawSub
      ? isEs
        ? rawSub.nameEs || rawSub.nameEn
        : rawSub.nameEn || rawSub.nameEs
      : labels.uncategorised;
  const procSub =
    cat?.subcategories?.find(
      (s) => s.id && proc.subcategoryId && s.id === proc.subcategoryId,
    ) ??
    rawSub ??
    null;
  const iconName = proc.iconImageUrl
    ? "file-text"
    : procSub?.slug
      ? `procedure-${procSub.slug}`
      : "file-text";

  let updated = "";
  try {
    const rawDate = proc.updatedAt || proc.createdAt;
    if (rawDate) {
      updated = new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(rawDate));
    }
  } catch {
    updated = "";
  }

  const languages = [
    proc.titleEn?.trim() ? "EN" : null,
    bodyEsBlocks.length > 0 ? "ES" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const englishOnly = isEs && bodyEsBlocks.length === 0;

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Resolve the procedure's quiz after mount to keep server rendering and
  // initial hydration aligned with the client-side quiz cache.
  const rawQuiz = mounted && proc.quizId ? getQuizById(proc.quizId) : null;
  // A procedure page must ONLY render quizzes whose type is 'procedure' (never 'course' quizzes)
  const quiz =
    rawQuiz && (!rawQuiz.quizType || rawQuiz.quizType === "procedure")
      ? rawQuiz
      : null;
  return (
    <ContentProtection
      employeeName={employee?.name || ""}
      locale={locale}
      enabled={!canBypassCopyProtection}
      isAdmin={canBypassCopyProtection}
      enableCopyProtection={!canBypassCopyProtection}
      enablePrintProtection={!canBypassCopyProtection}
    >
      <article className="doc" suppressHydrationWarning>
        <DocBehaviour />
        {docBar}
        {cover ? <Cover src={cover.src} alt={cover.alt} /> : null}

        {/* For a cook: the category once, with when it last changed, and no tile.
          The status, the languages and the document control are the manager's
          facts; they stay on the admin's view. */}
        <DocHead
          icon={isAdmin ? iconName : undefined}
          iconImageUrl={proc.iconImageUrl}
          category={
            isAdmin
              ? categoryLabel
              : `${categoryLabel} · ${labels.updatedOn.replace("{date}", updated)}`
          }
          title={title || "Untitled Procedure"}
          version={proc.version}
          withCover={Boolean(cover)}
          isPromo={Boolean(proc.isPromo)}
          isEs={isEs}
        />

        {/* What Changed Banner with direct Jump-to-section */}
        {hasPendingReview ? (
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 text-xs shadow-xs mb-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 font-semibold text-sm text-[var(--color-ink)]">
                <LuSparkles className="size-4 text-[var(--color-brand)] shrink-0" />
                <span>
                  {proc.version && proc.version > 1
                    ? isEs
                      ? `Novedades de la versión v${proc.version}`
                      : `What's new in v${proc.version}`
                    : isEs
                      ? "Novedades y cambios recientes"
                      : "Recent Updates & Changes"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="surface"
                  size="sm"
                  onClick={() => {
                    const target =
                      document.querySelector(
                        "[data-procedure-change='true']",
                      ) ??
                      document.querySelector(
                        ".doc-sec, .method-step, .ing-row",
                      );
                    if (target) {
                      target.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                      target.classList.add(
                        "ring-2",
                        "ring-[var(--color-brand)]",
                        "transition-all",
                        "duration-500",
                      );
                      setTimeout(() => {
                        target.classList.remove(
                          "ring-2",
                          "ring-[var(--color-brand)]",
                        );
                      }, 2500);
                    }
                  }}
                >
                  <span>{isEs ? "Ir al cambio" : "Jump to change"}</span>
                  <LuArrowDown className="size-3.5" />
                </Button>
                {hasPendingReview ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={savingReview}
                    onClick={async () => {
                      setSavingReview(true);
                      setReviewError(false);
                      try {
                        await markProcedureReviewed(
                          proc.id,
                          proc.contentRevision ?? 1,
                        );
                        setReviewSaved(true);
                        void queryClient.invalidateQueries({
                          queryKey: ["procedures", "assigned"],
                        });
                        void queryClient.invalidateQueries({
                          queryKey: PROCEDURES_QUERY_KEY,
                        });
                      } catch {
                        setReviewError(true);
                      } finally {
                        setSavingReview(false);
                      }
                    }}
                  >
                    {savingReview ? (
                      <>
                        <LuLoader className="size-3.5 animate-spin" />
                        <span>{isEs ? "Guardando…" : "Saving…"}</span>
                      </>
                    ) : (
                      <>
                        <LuCheck className="size-3.5" />
                        <span>
                          {isEs
                            ? "Marcar como revisado"
                            : "Mark changes reviewed"}
                        </span>
                      </>
                    )}
                  </Button>
                ) : null}
              </div>
            </div>
            <p className="mt-2 text-xs text-[var(--color-ink-2)] leading-relaxed pl-6">
              {isEs
                ? proc.changeSummaryEs ||
                  proc.changeSummaryEn ||
                  "Se actualizaron algunas secciones. Compara el contenido anterior con el actual."
                : proc.changeSummaryEn ||
                  proc.changeSummaryEs ||
                  "Some procedure content was updated. Review the highlighted changes and current instructions."}
            </p>
            {reviewError ? (
              <p
                role="alert"
                className="mt-2 pl-6 text-xs text-rose-700 dark:text-rose-300"
              >
                {isEs
                  ? "No se pudo guardar la revisión. Inténtalo de nuevo."
                  : "Could not save your review. Please try again."}
              </p>
            ) : null}
          </div>
        ) : null}

        {allergen ? (
          <Allergen
            summary={allergen.summary}
            detail={allergen.detail}
            selectedAllergens={allergen.selectedAllergens}
            locale={isEs ? "es" : "en"}
          />
        ) : null}

        {purpose ? <DocPurpose>{purpose}</DocPurpose> : null}

        {englishOnly ? (
          <p className="doc-sec">
            <span className="pill pill-due">{labels.englishOnly}</span>
          </p>
        ) : null}

        {/* One cook-mode launcher per recipe block. The launcher owns the block's
         *  full body (allergen banner, Yield section, Method list with side
         *  thumbnails, modal) and exposes a CTA inside the Yield section. We
         *  collect the consumed recipe ids so `<BlockRenderer>` can skip them
         *  below — otherwise the same recipe body would render twice. */}
        {(() => {
          const recipeBlocks = (rest ?? []).filter(
            (b): b is Extract<ProcedureBlock, { kind: "recipe" }> =>
              b.kind === "recipe",
          );
          if (recipeBlocks.length > 0) {
            return recipeBlocks.map((b) => (
              <CookModeLauncher
                key={b.id ?? "recipe"}
                block={b}
                procedureId={proc.id}
                procedureTitle={title || "Recipe"}
                locale={isEs ? "es" : "en"}
                skipAllergen={Boolean(
                  allergen && (hoisted?.id === b.id || !hoisted?.id),
                )}
              />
            ));
          }

          // Discrete blocks: ingredients + numbered steps (method)
          const methodBlocks = (rest ?? []).filter(
            (b): b is Extract<ProcedureBlock, { kind: "method" }> =>
              b.kind === "method",
          );
          if (methodBlocks.length > 0) {
            const ingBlock = (rest ?? []).find(
              (b): b is Extract<ProcedureBlock, { kind: "ingredients" }> =>
                b.kind === "ingredients",
            );
            const allSteps = methodBlocks.flatMap((b) => b.steps);
            return (
              <CookModeLauncher
                key={`cook-steps-${proc.id}`}
                block={{
                  id: `steps-${proc.id}`,
                  factors: ingBlock?.factors ?? [1],
                  yieldItems: ingBlock?.yieldItems ?? [],
                  ingredients: ingBlock?.ingredients ?? [],
                  steps: allSteps,
                  allergen: ingBlock?.allergen,
                }}
                procedureId={proc.id}
                procedureTitle={title || "Procedure"}
                locale={isEs ? "es" : "en"}
                modalOnly
              />
            );
          }

          return null;
        })()}

        <BlockRenderer
          blocks={rest}
          previousBlocks={
            showChangeComparison && hasPreviousBody ? previousRest : undefined
          }
          locale={isEs ? "es" : "en"}
          hoistedAllergenId={hoisted?.id}
          consumedRecipeIds={
            new Set(
              (rest ?? [])
                .filter(
                  (b): b is Extract<ProcedureBlock, { kind: "recipe" }> =>
                    b.kind === "recipe",
                )
                .map((b) => b.id ?? ""),
            )
          }
        />

        {/* Procedure quizzes are always visible when they contain questions. */}
        {!hideQuiz && quiz && quiz.questions.length > 0 ? (
          <QuizReader quiz={quiz} locale={isEs ? "es" : "en"} />
        ) : null}
      </article>
    </ContentProtection>
  );
}
