"use client";

import * as React from "react";

import { LuEye } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { useLeaveGuard } from "@/components/ui/leave-guard";
import { WizardStepper } from "@/components/ui/wizard-stepper";

import { PageHeader } from "@/components/admin/page-header";

import { cn } from "@/lib/utils";
import { MAX_LINEAGE_VERSIONS } from "@/lib/version-limit";
import { useProcedureVersions } from "@/services/library/hooks";

import type { ProcedureEditorModel } from "./procedure-editor-model";
import { ProcedureEditorImportPanel } from "./procedure-editor-import-panel";
import { ProcedureEditorReviewPanel } from "./procedure-editor-review-panel";
import { ProcedureEditorDetailsStep } from "./procedure-editor-details-step";
import { ProcedureEditorQuizStep } from "./procedure-editor-quiz-step";
import { ProcedureEditorAccessStep } from "./procedure-editor-access-step";
import {
  ProcedureEditorFooter,
  type PendingSaveAction,
} from "./procedure-editor-footer";
import { ProcedureEditorPreviewDrawer } from "./procedure-editor-preview-drawer";
import { ProcedureEditorRepublishModal } from "./procedure-editor-republish-modal";

export function ProcedureEditorView({
  model,
}: {
  model: ProcedureEditorModel;
}): React.ReactElement {
  const {
    locale,
    initial,
    t,
    tStep,
    isEdit,
    isEs,
    title,
    purpose,
    blocks,
    quiz,
    ingredients,
    showEntryCards,
    creationMode,
    importedId,
    cancelImport,
    resetToChoiceScreen,
    step,
    STEPS,
    stepProgress,
    handleSelectStep,
    setPreviewOpen,
    importing,
    importLoadingId,
    pending,
    dirty,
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
  const [pendingAction, setPendingAction] =
    React.useState<PendingSaveAction>(null);

  React.useEffect(() => {
    if (!pending) setPendingAction(null);
  }, [pending]);

  // Real family size (current + archived snapshots). The `version` number
  // alone cannot tell how many rows are kept after older versions are pruned.
  const { data: versions = [] } = useProcedureVersions(initial?.id);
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
    Math.max(initial?.version ?? 1, ...versions.map((v) => v.version ?? 1)) + 1;

  const handlePublishClick = () => {
    const hasPublishedHistory =
      isEdit &&
      (published ||
        (initial?.version ?? 1) > 1 ||
        Boolean(initial?.rootProcedureId));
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

  const handleSummaryChange = (value: string) => {
    setChangeSummary(value);
    if (value.trim()) setChangeSummaryError(false);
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
          <ProcedureEditorDetailsStep model={model} />
        ) : null}

        {/* ── Step 2 — knowledge check ──────────────────────────────── */}
        {step === "quiz" ? <ProcedureEditorQuizStep model={model} /> : null}

        {/* ── Step 3 — Categories accordion + Station row + Assign block ── */}
        {step === "access" ? <ProcedureEditorAccessStep model={model} /> : null}

        <ProcedureEditorReviewPanel model={model} />
      </div>

      {/* ── Sticky wizard footer (hidden on the choose screen and while a
          document is being drafted: there is nothing to save or move on to) ── */}
      {!showEntryCards && creationMode !== "upload" ? (
        <ProcedureEditorFooter
          model={model}
          pendingAction={pendingAction}
          onPendingActionChange={setPendingAction}
          onPublishClick={handlePublishClick}
        />
      ) : null}

      {/* ── What a cook will see ─────────────────────────────────────── */}
      <ProcedureEditorPreviewDrawer model={model} />

      {/* Republish Confirmation Modal */}
      <ProcedureEditorRepublishModal
        open={republishModalOpen}
        onClose={() => setRepublishModalOpen(false)}
        isEs={isEs}
        createNewVersion={createNewVersion}
        onChangeCreateNewVersion={setCreateNewVersion}
        changeSummary={changeSummary}
        onChangeChangeSummary={handleSummaryChange}
        changeSummaryError={changeSummaryError}
        bumpLinkedCourses={bumpLinkedCourses}
        onChangeBumpLinkedCourses={setBumpLinkedCourses}
        versionLimitReached={versionLimitReached}
        nextVersion={nextVersion}
        oldestArchivedVersion={oldestArchivedVersion}
        onConfirm={handleConfirmRepublish}
      />
    </div>
  );
}
