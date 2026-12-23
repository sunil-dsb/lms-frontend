"use client";

import * as React from "react";
import Link from "next/link";

import {
  LuArrowLeft,
  LuEye,
  LuFileText,
  LuLayoutGrid,
  LuSparkles,
  LuTriangleAlert,
} from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/ui/loading-button";
import { useLeaveGuard } from "@/components/ui/leave-guard";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { MultiSelectChips } from "@/components/ui/multi-select-chips";
import { Drawer } from "@/components/ui/drawer";
import { BilingualInput } from "@/components/ui/bilingual-input";
import { WizardStepper } from "@/components/ui/wizard-stepper";

import { StatusPill } from "@/components/ui/status-pill";
import { PageHeader } from "@/components/admin/page-header";
import { FormSection } from "@/components/admin/form-section";
import { IconTile } from "@/components/ui/icon-tile";

import { QuizEditor } from "@/components/admin/quiz-editor";

import { BlockRenderer } from "@/components/doc/block-renderer";
import { Cover, DocHead, DocPurpose } from "@/components/doc";
import { NotionBlockList } from "@/app/[locale]/admin/library/new/notion-block-list";

import { cn } from "@/lib/utils";
import { MAX_LINEAGE_VERSIONS } from "@/lib/version-limit";
import { useProcedureVersions } from "@/services/library/hooks";

import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import type { ProcedureBlock } from "@/lib/types";

import {
  AssignBlock,
  CategoryAccordion,
  PromoSection,
} from "./procedure-editor-fields";

import type { ProcedureEditorModel } from "./procedure-editor-model";
import { ProcedureEditorImportPanel } from "./procedure-editor-import-panel";
import { ProcedureEditorReviewPanel } from "./procedure-editor-review-panel";

export function ProcedureEditorView({
  model,
}: {
  model: ProcedureEditorModel;
}): React.ReactElement {
  const {
    locale,
    initial,
    t,
    tErr,
    tStep,
    tQuizDesc,
    router,
    queryClient,
    isEdit,
    isEs,
    categories,
    setCategories,
    stations,
    setStations,
    roles,
    setRoles,
    people,
    setPeople,
    accessDataLoaded,
    setAccessDataLoaded,
    start,
    lang,
    setLang,
    title,
    setTitle,
    purpose,
    setPurpose,
    categoryId,
    setCategoryId,
    subcategoryId,
    setSubcategoryId,
    blocks,
    setBlocks,
    ingredients,
    setIngredients,
    yieldItems,
    setYieldItems,
    batch,
    setBatch,
    iconImageUrl,
    setIconImageUrl,
    isGeneral,
    setIsGeneral,
    savedQuiz,
    quiz,
    setQuiz,
    audience,
    setAudience,
    protection,
    setProtection,
    previewOpen,
    setPreviewOpen,
    dirty,
    setDirty,
    error,
    setError,
    creationMode,
    setCreationMode,
    importedId,
    setImportedId,
    importedSlug,
    setImportedSlug,
    importFile,
    setImportFile,
    importBannerFile,
    setImportBannerFile,
    importStep,
    setImportStep,
    importing,
    setImporting,
    importError,
    setImportError,
    importDragOver,
    setImportDragOver,
    importLoadingId,
    setImportLoadingId,
    importAbortRef,
    importInputRef,
    titleError,
    setTitleError,
    purposeError,
    setPurposeError,
    blockErrors,
    setBlockErrors,
    stationsError,
    setStationsError,
    pending,
    startTransition,
    translating,
    stationsSectionRef,
    STEPS,
    step,
    setStep,
    stepIdx,
    isFirstStep,
    isLastStep,
    stationsReconciled,
    catalogReconciled,
    edit,
    applyImportedProcedure,
    IMPORT_ACCEPT,
    startImport,
    cancelImport,
    runImport,
    importElapsed,
    setImportElapsed,
    formatFileSize,
    resetToChoiceScreen,
    isPristineNew,
    showEntryCards,
    category,
    subcategory,
    isRecipe,
    isPromo,
    setIsPromo,
    promoExpiresAt,
    setPromoExpiresAt,
    promoStartsAt,
    setPromoStartsAt,
    nameOf,
    titleValue,
    purposeValue,
    body,
    stepProgress,
    hasQuizContent,
    quizQuestionMissingAnswer,
    quizCount,
    whoSummary,
    scrollToTarget,
    validateProcedureForm,
    applyValidationError,
    handleNext,
    handleSelectStep,
    save,
    published,
  } = model;

  // Unsaved work: ask before a link, a tab close or a reload throws it away.
  const leaveGuard = useLeaveGuard(dirty && !pending, locale);

  const [republishModalOpen, setRepublishModalOpen] = React.useState(false);
  const [createNewVersion, setCreateNewVersion] = React.useState(published);
  const [changeSummary, setChangeSummary] = React.useState("");
  const [changeSummaryError, setChangeSummaryError] = React.useState(false);
  const [bumpLinkedCourses, setBumpLinkedCourses] = React.useState(false);
  const [pendingAction, setPendingAction] = React.useState<
    "draft" | "publish" | null
  >(null);

  React.useEffect(() => {
    if (!pending) setPendingAction(null);
  }, [pending]);

  // Real family size (current + archived snapshots). The `version` number
  // alone cannot tell how many rows are kept after older versions are pruned.
  const { data: versions = [] } = useProcedureVersions(model.initial?.id);
  const oldestArchivedVersion = React.useMemo(() => {
    return (
      [...versions]
        .filter((v) => v.status === "archived" || Boolean(v.isArchived))
        .sort((a, b) => (a.version ?? 1) - (b.version ?? 1))[0] ?? null
    );
  }, [versions]);
  const versionLimitReached =
    createNewVersion &&
    versions.length >= MAX_LINEAGE_VERSIONS &&
    Boolean(oldestArchivedVersion);
  const nextVersion =
    Math.max(
      model.initial?.version ?? 1,
      ...versions.map((v) => v.version ?? 1),
    ) + 1;

  const handlePublishClick = () => {
    const hasPublishedHistory =
      isEdit &&
      (published ||
        (model.initial?.version ?? 1) > 1 ||
        Boolean(model.initial?.rootProcedureId));
    if (hasPublishedHistory) {
      setCreateNewVersion(published);
      setChangeSummaryError(false);
      setRepublishModalOpen(true);
    } else {
      save("published");
    }
  };

  const handleConfirmRepublish = () => {
    const summary = changeSummary.trim();
    if (createNewVersion && !summary) {
      setChangeSummaryError(true);
      return;
    }
    setChangeSummaryError(false);
    setRepublishModalOpen(false);
    save("published", {
      createNewVersion,
      changeSummary: summary || undefined,
      bumpLinkedCourses,
    });
  };
  return (
    <div>
      {leaveGuard.dialog}
      <div
        aria-busy={pending || undefined}
        className={cn(
          "mx-auto max-w-page transition-opacity duration-[var(--dur)]",
          pending && "pointer-events-none select-none opacity-60",
        )}
      >
        {showEntryCards ? (
          /* On the choose screen the sidebar already leads back to Procedures,
             so there is no eyebrow: the page opens straight on its question. */
          <PageHeader
            title={t("importChooseTitle")}
            subtitle={t("importChooseSubtitle")}
          />
        ) : (
          <PageHeader
            eyebrow={
              (creationMode === "manual" || creationMode === "upload") &&
              !initial &&
              !importedId
                ? t("importBack")
                : t("back")
            }
            eyebrowHref={
              (creationMode === "manual" || creationMode === "upload") &&
              !initial &&
              !importedId
                ? undefined
                : `/${locale}/admin/library`
            }
            onEyebrowClick={
              (creationMode === "manual" || creationMode === "upload") &&
              !initial &&
              !importedId
                ? () =>
                    creationMode === "upload"
                      ? cancelImport()
                      : resetToChoiceScreen()
                : undefined
            }
            title={isEdit ? t("titleEdit") : t("titleNew")}
          />
        )}
      </div>

      {!showEntryCards && creationMode !== "upload" ? (
        <div className="sticky top-[56px] z-10 -mx-3 bg-[var(--color-bg-admin)]/95 px-3 py-2 backdrop-blur-md transition-all sm:-mx-6 sm:px-6 lg:top-[75px] lg:-mx-10 lg:px-10">
          <div className="mx-auto max-w-page">
            <WizardStepper
              className="my-0"
              ariaLabel={tStep("ariaLabel")}
              current={step}
              steps={STEPS.map((s) => ({
                id: s.id,
                label: s.label,
                progress: stepProgress[s.id],
              }))}
              onSelect={(id) =>
                handleSelectStep(
                  id as import("./procedure-editor-model").WizardStepId,
                )
              }
            />
          </div>
        </div>
      ) : null}

      {!showEntryCards &&
      !importing &&
      !importLoadingId &&
      creationMode !== "upload" ? (
        <div className="hidden sm:block pointer-events-none fixed bottom-[76px] right-5 z-30 lg:right-6">
          <Button
            type="button"
            variant="surface"
            icon={LuEye}
            onClick={() => setPreviewOpen(true)}
            className="pointer-events-auto shadow-e2"
          >
            {t("preview")}
          </Button>
        </div>
      ) : null}

      <div className="mx-auto max-w-page mt-4 space-y-4 pb-20 sm:pb-16">
        <ProcedureEditorImportPanel model={model} />

        {/* ── Step 1 form — only rendered once a method is chosen ─────── */}
        {step === "details" && (creationMode === "manual" || initial) ? (
          <>
            <FormSection
              id="proc-details"
              icon={LuFileText}
              title={t("detailsTitle")}
            >
              <div className="space-y-5">
                <div id="field-title" className="rounded-[var(--radius-md)]">
                  <BilingualInput
                    label={t("fieldTitle")}
                    required
                    maxLength={100}
                    value={title}
                    onChange={(next) => {
                      setTitleError(null);
                      edit(setTitle)(next);
                    }}
                    placeholder={{
                      en: "Enter the procedure title...",
                      es: "Ingresa el título del procedimiento...",
                    }}
                  />
                  {titleError ? (
                    <p
                      role="alert"
                      className="mt-2 flex items-center gap-2 text-xs font-normal text-[var(--color-warn-ink)] animate-in fade-in"
                    >
                      <LuTriangleAlert className="size-[13px] shrink-0 text-[var(--color-warn)]" />
                      <span>{titleError}</span>
                    </p>
                  ) : null}
                </div>

                <div id="field-purpose" className="rounded-[var(--radius-md)]">
                  <BilingualInput
                    label={t("fieldPurpose")}
                    required
                    multiline
                    maxLength={500}
                    value={purpose}
                    onChange={(next) => {
                      setPurposeError(null);
                      edit(setPurpose)(next);
                    }}
                    placeholder={{
                      en: "Enter the purpose of this procedure...",
                      es: "Ingresa el propósito de este procedimiento...",
                    }}
                  />
                  {purposeError ? (
                    <p
                      role="alert"
                      className="mt-2 flex items-center gap-2 text-xs font-normal text-[var(--color-warn-ink)] animate-in fade-in"
                    >
                      <LuTriangleAlert className="size-[13px] shrink-0 text-[var(--color-warn)]" />
                      <span>{purposeError}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </FormSection>

            {/* ── What it says ─────────────────────────────────────────── */}
            <FormSection
              id="proc-content"
              icon={LuLayoutGrid}
              title={t("contentTitle")}
              subtitle={
                isRecipe ? t("contentSubtitleRecipe") : t("contentSubtitle")
              }
              headerAction={
                <span className="inline-flex items-center rounded-full border border-[var(--color-line-2)] bg-[var(--color-wash)] px-3 py-1 text-xs font-semibold text-[var(--color-ink-2)]">
                  {t("contentBlocksCount", { count: blocks.length })}
                </span>
              }
            >
              <NotionBlockList
                blocks={blocks}
                errors={blockErrors}
                onChange={(next) => {
                  setBlockErrors({});
                  edit(setBlocks)(next);
                }}
              />
            </FormSection>
          </>
        ) : null}

        {/* ── Step 2 — knowledge check ──────────────────────────────── */}
        {step === "quiz" ? (
          <FormSection
            id="proc-quiz"
            icon={LuSparkles}
            title={t("quizTitle")}
            subtitle={tQuizDesc("description")}
          >
            {/* Start with a blank question ready to edit. On first edit the
                parent state catches up through `edit(setQuiz)`. */}
            <QuizEditor
              value={quiz}
              hideHeader
              showPassingScore={false}
              procedureId={initial?.id || importedId || null}
              procedureContext={{
                titleEn: title.en,
                titleEs: title.es,
                purposeEn: purpose.en,
                purposeEs: purpose.es,
                blocks,
                ingredients: (ingredients || []).map((ing) => ({
                  name: ing.name,
                  amount: ing.quantity,
                  unit: ing.unit,
                })),
              }}
              onChange={(next) => {
                if (!quiz) setQuiz(next);
                else edit(setQuiz)(next);
              }}
            />
          </FormSection>
        ) : null}

        {/* ── Step 3 — Categories accordion + Station row + Assign block ── */}
        {step === "access" ? (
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
                <div className="flex items-center gap-2">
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
                      : audience.stationIds.length === 0
                        ? isEs
                          ? "Sin estaciones"
                          : "No stations"
                        : t("stationsRowCount", {
                            count: audience.stationIds.length,
                          })}
                  </StatusPill>
                </div>

                <div className="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-wash)] p-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isGeneral}
                      onChange={(e) => {
                        const next = e.target.checked;
                        edit(setIsGeneral)(next);
                        if (next) {
                          edit(setAudience)({ ...audience, stationIds: [] });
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
                          ? "Los procedimientos generales son visibles para todos y no dependen de estación ni curso. Desmárcalo para restringirlo a estaciones concretas."
                          : "General procedures are visible to everyone and are not blocked by station or course. Uncheck to restrict this procedure to selected stations."}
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
                  (locale === "es"
                    ? title.es || title.en
                    : title.en || title.es) || ""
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

            {/* Block 3 — Assign. Always visible. For general procedures the
                selected employees get it in their "Assigned to me" list; for
                station-specific procedures the selection does not change
                station/course visibility. */}
            <section
              id="proc-assign"
              className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6"
            >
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
              <p className="mt-4 text-xs leading-meta text-[var(--color-ink-3)]">
                {isGeneral
                  ? isEs
                    ? "Los empleados seleccionados verán este procedimiento general en su sección “Asignados a mí”."
                    : "Selected employees will see this general procedure in their “Assigned to me” section."
                  : isEs
                    ? "Los empleados asignados aquí podrán ver este procedimiento directamente, sin restricciones de estación ni de finalización de curso."
                    : "Assigned employees can view this procedure directly, without station or course-completion checks."}
              </p>
            </section>
          </div>
        ) : null}

        <ProcedureEditorReviewPanel model={model} />
      </div>

      {/* ── Sticky wizard footer (hidden on the choose screen and while a
          document is being drafted: there is nothing to save or move on to) ── */}
      {!showEntryCards && creationMode !== "upload" ? (
        <div className="fixed bottom-0 left-0 lg:left-[var(--sidebar-w)] right-0 z-sticky lg:h-footbar lg:py-0 flex flex-col sm:flex-row sm:items-center justify-between gap-x-3 gap-y-3 border-t border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-3 sm:px-6 sm:py-3 shadow-e2">
          {/* Top row on mobile, Left col on desktop: Status + Mobile Preview */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <p className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--color-ink-2)] min-w-0 truncate">
              <StatusPill tone={published ? "ok" : "neutral"} withDot>
                {published ? t("statusPublished") : t("statusDraft")}
              </StatusPill>
              {dirty ? (
                <span className="text-xs text-[var(--color-warn-ink)] font-semibold truncate">
                  {t("unsaved")}
                </span>
              ) : null}
            </p>
            <button
              type="button"
              disabled={pending}
              onClick={() => setPreviewOpen(true)}
              className="sm:hidden inline-flex items-center gap-2 rounded-full border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-ink)] shadow-2xs hover:bg-[var(--color-panel)] hover:border-[var(--color-line-3)] transition-all shrink-0 cursor-pointer disabled:opacity-50 disabled:pointer-events-none min-h-[32px]"
            >
              <LuEye className="size-4 text-[var(--color-ink-2)]" />
              <span>{t("preview")}</span>
            </button>
          </div>

          {/* Bottom row on mobile, Right col on desktop: Actions */}
          <div className="flex items-center justify-end gap-2 flex-wrap sm:flex-nowrap">
            {!isFirstStep ? (
              <Button
                type="button"
                variant="neutral"
                icon={LuArrowLeft}
                disabled={pending || translating}
                onClick={() => setStep(STEPS[stepIdx - 1].id)}
                size="sm"
                className="text-xs sm:text-sm h-8 sm:h-9"
              >
                {t("wizardBack")}
              </Button>
            ) : (
              <Link
                href={`/${locale}/admin/library`}
                aria-disabled={pending || translating}
                className={
                  pending || translating ? "pointer-events-none" : undefined
                }
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending || translating}
                  className="text-xs sm:text-sm h-8 sm:h-9"
                >
                  {t("cancel")}
                </Button>
              </Link>
            )}

            {/* When in edit mode for a published procedure, allow "Save changes" from intermediate steps */}
            {isEdit && published && !isLastStep ? (
              <LoadingButton
                type="button"
                variant="surface"
                loading={pending && pendingAction === "publish"}
                loadingLabel={t("saving")}
                disabled={
                  translating || (pending && pendingAction !== "publish")
                }
                onClick={() => {
                  setPendingAction("publish");
                  handlePublishClick();
                }}
                size="sm"
                className="text-xs sm:text-sm h-8 sm:h-9"
              >
                {t("saveChanges")}
              </LoadingButton>
            ) : !published ? (
              <LoadingButton
                type="button"
                variant="surface"
                loading={pending && pendingAction === "draft"}
                loadingLabel={t("saving")}
                disabled={translating || (pending && pendingAction !== "draft")}
                onClick={() => {
                  setPendingAction("draft");
                  save("draft");
                }}
                size="sm"
                className="text-xs sm:text-sm h-8 sm:h-9"
              >
                {t("saveDraft")}
              </LoadingButton>
            ) : null}

            {isLastStep ? (
              <LoadingButton
                type="button"
                loading={pending && pendingAction === "publish"}
                loadingLabel={t("saving")}
                disabled={
                  translating || (pending && pendingAction !== "publish")
                }
                onClick={() => {
                  setPendingAction("publish");
                  handlePublishClick();
                }}
                size="sm"
                className="text-xs sm:text-sm h-8 sm:h-9"
              >
                {published ? t("saveChanges") : t("publishNow")}
              </LoadingButton>
            ) : (
              <Button
                type="button"
                disabled={pending || translating}
                onClick={handleNext}
                size="sm"
                className="text-xs sm:text-sm h-8 sm:h-9"
              >
                {step === "quiz" && !hasQuizContent
                  ? t("wizardSkip")
                  : t("wizardNext")}
              </Button>
            )}
          </div>
        </div>
      ) : null}

      {/* ── What a cook will see ─────────────────────────────────────── */}
      <Drawer
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={t("preview")}
        closeLabel={t("cancel")}
        size="lg"
      >
        <div className="space-y-4">
          <SegmentedControl
            label={t("language")}
            value={lang}
            onChange={(v) => setLang(v as "en" | "es")}
            segments={[
              { value: "en", label: "EN" },
              { value: "es", label: "ES" },
            ]}
          />
          {(() => {
            const { cover, rest } = splitCover(body.blocks);
            const headingTitle =
              (lang === "en" ? title.en || title.es : title.es || title.en) ||
              t("previewUntitled");
            const headingPurpose =
              lang === "en"
                ? purpose.en || purpose.es
                : purpose.es || purpose.en;
            const categoryLabel = category
              ? lang === "es"
                ? category.nameEs || category.nameEn
                : category.nameEn || category.nameEs
              : "Recipes";

            return (
              <div className="doc overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] shadow-xs">
                {cover ? <Cover src={cover.src} alt={cover.alt} /> : null}
                <div className="px-4 py-3 sm:px-6">
                  <DocHead
                    icon={
                      subcategory?.slug
                        ? `procedure-${subcategory.slug}`
                        : "file-text"
                    }
                    iconImageUrl={iconImageUrl}
                    category={categoryLabel}
                    title={headingTitle}
                    withCover={Boolean(cover)}
                  />
                  {headingPurpose ? (
                    <DocPurpose>{headingPurpose}</DocPurpose>
                  ) : null}
                  {rest.length ? (
                    <BlockRenderer blocks={rest} locale={lang} />
                  ) : (
                    <p className="py-4 text-[var(--color-ink-3)]">
                      {t("previewEmpty")}
                    </p>
                  )}

                  {/* Attached Quiz in cook preview */}
                  {quiz?.questions && quiz.questions.length > 0 ? (
                    <div className="mt-8 pt-6 border-t border-[var(--color-line-2)] space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--color-brand-tint-2)] text-[var(--color-brand-600)]">
                            <LuSparkles className="size-4" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-[var(--color-ink)]">
                              {lang === "es"
                                ? "Evaluación de Conocimientos"
                                : "Knowledge Check Quiz"}
                            </h4>
                            <p className="text-xs text-[var(--color-ink-3)]">
                              {lang === "es"
                                ? `${quiz.questions.length} preguntas de comprensión`
                                : `${quiz.questions.length} assessment question(s)`}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold px-2 py-1 rounded-md bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] border border-[var(--color-brand-tint-2)]">
                          {quiz.minCorrectAnswers
                            ? `${quiz.minCorrectAnswers}/${quiz.questions.length} to pass`
                            : lang === "es"
                              ? "Cuestionario"
                              : "Quiz"}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {quiz.questions.map((q, qIdx) => {
                          const promptText =
                            lang === "es"
                              ? q.prompt?.es || q.prompt?.en
                              : q.prompt?.en || q.prompt?.es;
                          const isSeq = q.type === "sequence";
                          return (
                            <div
                              key={q.id || qIdx}
                              className="rounded-xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-4 space-y-3 shadow-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[var(--color-ink)]">
                                  {lang === "es"
                                    ? `Pregunta ${qIdx + 1}`
                                    : `Question ${qIdx + 1}`}
                                </span>
                                <span className="text-[11px] font-medium text-[var(--color-ink-3)] bg-[var(--color-wash)] px-2 py-1 rounded">
                                  {isSeq
                                    ? lang === "es"
                                      ? "Ordenar Secuencia"
                                      : "Arrange Sequence"
                                    : lang === "es"
                                      ? "Opción Múltiple"
                                      : "Multiple Choice"}
                                </span>
                              </div>
                              <p className="text-sm font-semibold text-[var(--color-ink)]">
                                {promptText}
                              </p>
                              {isSeq ? (
                                <ol className="space-y-2 pl-1">
                                  {(q.sequenceItems || []).map((step, sIdx) => {
                                    const stepLabel =
                                      lang === "es"
                                        ? step.label?.es || step.label?.en
                                        : step.label?.en || step.label?.es;
                                    return (
                                      <li
                                        key={step.id || sIdx}
                                        className="flex items-center gap-2 text-xs text-[var(--color-ink-2)]"
                                      >
                                        <span className="flex size-5 items-center justify-center rounded-full bg-[var(--color-wash)] text-[var(--color-ink)] font-bold text-[10px]">
                                          {sIdx + 1}
                                        </span>
                                        <span>{stepLabel}</span>
                                      </li>
                                    );
                                  })}
                                </ol>
                              ) : (
                                <div className="space-y-2">
                                  {q.choices.map((c, cIdx) => {
                                    const choiceLabel =
                                      lang === "es"
                                        ? c.label?.es || c.label?.en
                                        : c.label?.en || c.label?.es;
                                    const isCorrect =
                                      q.correctChoiceId === c.id;
                                    return (
                                      <div
                                        key={c.id || cIdx}
                                        className={cn(
                                          "flex items-center justify-between p-2 rounded-lg border text-xs",
                                          isCorrect
                                            ? "border-[var(--color-ok-tint-2)] bg-[var(--color-ok-tint)] text-[var(--color-ok)] font-medium"
                                            : "border-[var(--color-line-2)] bg-[var(--color-surface)] text-[var(--color-ink-2)]",
                                        )}
                                      >
                                        <div className="flex items-center gap-2">
                                          <span className="flex size-4 items-center justify-center rounded-full border border-current text-[9px] font-bold">
                                            {String.fromCharCode(65 + cIdx)}
                                          </span>
                                          <span>
                                            {choiceLabel ||
                                              `Option ${cIdx + 1}`}
                                          </span>
                                        </div>
                                        {isCorrect ? (
                                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ok)]">
                                            {lang === "es"
                                              ? "Correcta"
                                              : "Correct"}
                                          </span>
                                        ) : null}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })()}
        </div>
      </Drawer>

      {/* Republish Confirmation Modal */}
      <Modal
        open={republishModalOpen}
        onClose={() => setRepublishModalOpen(false)}
        size="lg"
      >
        <ModalHeader
          title={
            isEs
              ? "Publicar cambios del procedimiento"
              : "Publish Procedure Updates"
          }
          description={
            isEs
              ? "Agrega una nota breve antes de publicar esta actualización."
              : "Add a short note before publishing this procedure update."
          }
          onClose={() => setRepublishModalOpen(false)}
          closeLabel={isEs ? "Cerrar" : "Close"}
        />
        <ModalBody className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 text-xs">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="radio"
                name="versionChoice"
                checked={createNewVersion}
                onChange={() => setCreateNewVersion(true)}
                className="mt-1 text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
              />
              <div className="space-y-1">
                <span className="font-semibold text-sm text-[var(--color-ink)]">
                  {isEs
                    ? `Crear nueva versión (v${nextVersion}) `
                    : `Create New Version (v${nextVersion}) `}
                </span>
                <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
                  {isEs
                    ? "Archiva la versión anterior en el historial de auditoría y publica la nueva versión con nota de cambios."
                    : "Keeps the previous version in audit history and increments the version with a changelog note."}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer pt-3 border-t border-[var(--color-line)]">
              <input
                type="radio"
                name="versionChoice"
                checked={!createNewVersion}
                onChange={() => setCreateNewVersion(false)}
                className="mt-1 text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
              />
              <div className="space-y-1">
                <span className="font-semibold text-sm text-[var(--color-ink)]">
                  {isEs
                    ? "Sobrescribir versión actual (Corrección menor)"
                    : "Overwrite current version (Minor fix)"}
                </span>
                <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
                  {isEs
                    ? "Ideal para corregir erratas o texto sin generar un nuevo número de versión."
                    : "Ideal for fixing typos or minor wording without creating a new version number."}
                </p>
              </div>
            </label>
          </div>

          {versionLimitReached && (
            <div className="flex items-start gap-3 rounded-xl border border-[var(--color-warn)] bg-[var(--color-warn-tint)] p-4 text-xs text-[var(--color-warn-ink)]">
              <LuTriangleAlert className="mt-0_5 size-5 shrink-0 text-[var(--color-warn)]" />
              <div className="min-w-0 flex-1 space-y-1">
                <span className="block text-sm font-semibold text-[var(--color-ink)]">
                  {isEs
                    ? `Límite de versiones alcanzado (${MAX_LINEAGE_VERSIONS}/${MAX_LINEAGE_VERSIONS})`
                    : `Version limit reached (${MAX_LINEAGE_VERSIONS}/${MAX_LINEAGE_VERSIONS})`}
                </span>
                <p className="leading-relaxed">
                  {isEs
                    ? `Al crear v${nextVersion} se eliminará permanentemente ${
                        oldestArchivedVersion
                          ? `la versión v${oldestArchivedVersion.version}`
                          : "la versión más antigua"
                      } para mantener un máximo de ${MAX_LINEAGE_VERSIONS}. Las versiones eliminadas no se pueden recuperar.`
                    : `Creating v${nextVersion} will permanently delete ${
                        oldestArchivedVersion
                          ? `version v${oldestArchivedVersion.version}`
                          : "the oldest version"
                      } to keep the ${MAX_LINEAGE_VERSIONS}-version maximum. Deleted versions cannot be restored.`}
                </p>
                {bumpLinkedCourses ? (
                  <p className="leading-relaxed">
                    {isEs
                      ? `Los cursos vinculados que ya tengan ${MAX_LINEAGE_VERSIONS} versiones también eliminarán su versión más antigua.`
                      : `Linked courses that already have ${MAX_LINEAGE_VERSIONS} versions will also lose their oldest version.`}
                  </p>
                ) : null}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--color-ink)]">
              {isEs
                ? "¿Qué cambió? (Nota para el personal)"
                : "What changed? (Staff Changelog Note)"}{" "}
              {createNewVersion ? (
                <span className="text-[var(--color-danger)]">*</span>
              ) : (
                <span className="font-normal text-[var(--color-ink-3)]">
                  ({isEs ? "Opcional" : "Optional"})
                </span>
              )}
            </label>
            <input
              type="text"
              value={changeSummary}
              onChange={(e) => {
                setChangeSummary(e.target.value);
                if (e.target.value.trim()) setChangeSummaryError(false);
              }}
              placeholder={
                isEs
                  ? "Ej: Se actualizó la temperatura del aceite en el paso 3..."
                  : "e.g. Updated oil cooking temperature in step 3..."
              }
              className={`w-full rounded-md border ${
                changeSummaryError
                  ? "border-[var(--color-danger)]"
                  : "border-[var(--color-line)]"
              } bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus:outline-none focus:ring-1 focus:ring-[var(--color-brand)]`}
            />
            {changeSummaryError && (
              <p className="text-xs text-[var(--color-danger)]" role="alert">
                {isEs
                  ? "Describe brevemente qué cambió."
                  : "Add a short note describing what changed."}
              </p>
            )}
          </div>

          {createNewVersion && (
            <div className="pt-3 border-t border-[var(--color-line)]">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bumpLinkedCourses}
                  onChange={(e) => setBumpLinkedCourses(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[var(--color-line-2)] text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
                />
                <div className="space-y-1">
                  <span className="font-semibold text-sm text-[var(--color-ink)] block">
                    {isEs
                      ? "¿Publicar también nueva versión de los cursos vinculados?"
                      : "Also release a new version of linked course(s)?"}
                  </span>
                  <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
                    {isEs
                      ? "Si este procedimiento está incluido en cursos de capacitación, genera automáticamente una nueva versión para esos cursos."
                      : "If this procedure is used in any training courses, automatically releases an updated version for those courses too."}
                  </p>
                </div>
              </label>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            type="button"
            variant="neutral"
            size="sm"
            onClick={() => setRepublishModalOpen(false)}
          >
            {isEs ? "Cancelar" : "Cancel"}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleConfirmRepublish}
          >
            {isEs ? "Guardar y Publicar" : "Save & Publish"}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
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

/* ---------------------------------------------------------------- helpers -- */
