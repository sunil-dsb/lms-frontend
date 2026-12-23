"use client";

import * as React from "react";
import Link from "next/link";

import { LuArrowLeft, LuEye } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/ui/loading-button";
import { StatusPill } from "@/components/ui/status-pill";

import type { ProcedureEditorModel } from "./procedure-editor-model";

export type PendingSaveAction = "draft" | "publish" | null;

export function ProcedureEditorFooter({
  model,
  pendingAction,
  onPendingActionChange,
  onPublishClick,
}: {
  model: ProcedureEditorModel;
  pendingAction: PendingSaveAction;
  onPendingActionChange: (action: "draft" | "publish") => void;
  onPublishClick: () => void;
}): React.ReactElement {
  const {
    locale,
    t,
    isEdit,
    published,
    dirty,
    pending,
    translating,
    isFirstStep,
    isLastStep,
    step,
    stepIdx,
    STEPS,
    setStep,
    setPreviewOpen,
    handleNext,
    save,
    hasQuizContent,
  } = model;

  return (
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
            disabled={translating || (pending && pendingAction !== "publish")}
            onClick={() => {
              onPendingActionChange("publish");
              onPublishClick();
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
              onPendingActionChange("draft");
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
            disabled={translating || (pending && pendingAction !== "publish")}
            onClick={() => {
              onPendingActionChange("publish");
              onPublishClick();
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
  );
}
