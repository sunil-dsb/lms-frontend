"use client";

import * as React from "react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  LuSparkles,
  LuPlus,
  LuMinus,
  LuListOrdered,
  LuSquareCheck,
  LuCircleAlert,
  LuLoader,
  LuLayers,
  LuCheck,
} from "react-icons/lu";
import type {
  QuizAiModalChapterContext,
  QuizAiModalProcedureContext,
} from "./quiz-ai-modal";

type Props = {
  open: boolean;
  handleModalClose: () => void;
  isEs: boolean;
  sourceType: "procedure" | "chapter";
  procedureContext?: QuizAiModalProcedureContext | null;
  chapterContext?: QuizAiModalChapterContext | null;
  pdfAttachmentName: string | null;
  hasMethodSteps: boolean;
  methodStepsCount: number;
  existingQuestionsCount: number;
  isGenerating: boolean;
  applyMode: "replace" | "append";
  setApplyMode: (value: "replace" | "append") => void;
  mode: "auto" | "custom";
  setMode: (value: "auto" | "custom") => void;
  autoCount: number;
  setAutoCount: React.Dispatch<React.SetStateAction<number>>;
  mcqCount: number;
  setMcqCount: React.Dispatch<React.SetStateAction<number>>;
  seqCount: number;
  setSeqCount: React.Dispatch<React.SetStateAction<number>>;
  activeTotal: number;
  customTotal: number;
  isCustomValid: boolean;
  errorMessage: string | null;
  loadingStep: number;
  elapsedSeconds: number;
  generationSteps: Array<{ en: string; es: string }>;
  handleGenerate: () => void;
};

export function QuizAiModalDialog(props: Props): React.ReactElement {
  const {
    open,
    handleModalClose,
    isEs,
    sourceType,
    procedureContext,
    chapterContext,
    pdfAttachmentName,
    hasMethodSteps,
    methodStepsCount,
    existingQuestionsCount,
    isGenerating,
    applyMode,
    setApplyMode,
    mode,
    setMode,
    autoCount,
    setAutoCount,
    mcqCount,
    setMcqCount,
    seqCount,
    setSeqCount,
    activeTotal,
    customTotal,
    isCustomValid,
    errorMessage,
    loadingStep,
    elapsedSeconds,
    generationSteps,
    handleGenerate,
  } = props;
  return (
    <Modal
      open={open}
      onClose={handleModalClose}
      size="2xl"
      className="max-w-[700px] h-[620px] min-h-[620px] flex flex-col justify-between"
    >
      <ModalHeader
        title={isEs ? "Generar Quiz con IA" : "Generate Quiz with AI"}
        description={
          sourceType === "chapter"
            ? isEs
              ? "Crea preguntas biling�es autom�ticamente a partir del contenido de este cap�tulo."
              : "Automatically generate bilingual assessment questions from this chapter's content."
            : isEs
              ? "Crea preguntas biling�es autom�ticamente a partir del contenido de este procedimiento."
              : "Automatically generate bilingual assessment questions from this procedure's content."
        }
        onClose={handleModalClose}
        closeLabel={isEs ? "Cerrar" : "Close"}
      />

      <ModalBody className="flex-1 overflow-y-auto space-y-4 flex flex-col justify-start">
        {/* Source Header (Procedure or Chapter) */}
        <div className="rounded-xl border border-line bg-wash p-4 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-3">
              {sourceType === "chapter"
                ? isEs
                  ? "Cap�tulo Seleccionado"
                  : "Source Chapter"
                : isEs
                  ? "Procedimiento Seleccionado"
                  : "Source Procedure"}
            </span>
            <div className="flex items-center gap-1 flex-wrap">
              {pdfAttachmentName ? (
                <span className="text-xs px-2 py-1 rounded-full font-medium bg-surface border border-line text-[var(--color-brand-600)]">
                  PDF: {pdfAttachmentName}
                </span>
              ) : null}
              <span className="text-xs px-2 py-1 rounded-full font-medium bg-surface border border-line text-ink-2">
                {hasMethodSteps
                  ? isEs
                    ? `${methodStepsCount} pasos cronol�gicos`
                    : `${methodStepsCount} method steps`
                  : isEs
                    ? "Sin pasos secuenciales"
                    : "No sequential steps"}
              </span>
            </div>
          </div>
          <h4 className="text-sm font-bold text-ink truncate">
            {sourceType === "chapter"
              ? `${chapterContext?.chapterNumber ? `Chapter ${chapterContext.chapterNumber}: ` : ""}${chapterContext?.titleEn || chapterContext?.titleEs || (isEs ? "Cap�tulo en borrador" : "Draft Chapter")}`
              : procedureContext?.titleEn ||
                procedureContext?.titleEs ||
                (isEs ? "Procedimiento en borrador" : "Draft Procedure")}
          </h4>
          {sourceType === "chapter" && chapterContext?.courseName ? (
            <p className="text-xs font-medium text-[var(--color-brand-600)]">
              {isEs ? "Curso" : "Course"}: {chapterContext.courseName}
            </p>
          ) : null}
          {(
            sourceType === "chapter"
              ? chapterContext?.purposeEn || chapterContext?.purposeEs
              : procedureContext?.purposeEn || procedureContext?.purposeEs
          ) ? (
            <p className="text-xs text-ink-2 line-clamp-2">
              {sourceType === "chapter"
                ? chapterContext?.purposeEn || chapterContext?.purposeEs
                : procedureContext?.purposeEn || procedureContext?.purposeEs}
            </p>
          ) : null}
        </div>

        {/* Existing questions: decided first, before any counts, because it
            decides whether the current quiz survives. Hidden while generating. */}
        {existingQuestionsCount > 0 && !isGenerating ? (
          <fieldset className="shrink-0 space-y-2">
            <legend className="sr-only">
              {isEs ? "Preguntas existentes" : "Existing questions"}
            </legend>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-2">
              {isEs
                ? `Preguntas actuales (${existingQuestionsCount})`
                : `Existing questions (${existingQuestionsCount})`}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  {
                    value: "append",
                    title: isEs ? "Agregar a las actuales" : "Add to them",
                    body: isEs
                      ? "Se conservan y las nuevas van despu�s."
                      : "Keep them and add the new ones after.",
                  },
                  {
                    value: "replace",
                    title: isEs ? "Reemplazarlas" : "Replace them",
                    body: isEs
                      ? "Se eliminan y quedan solo las nuevas."
                      : "Remove them and keep only the new ones.",
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border bg-[var(--color-surface)] p-3 transition-colors",
                    applyMode === opt.value
                      ? "border-[var(--color-brand-600)] ring-1 ring-[var(--color-brand-600)]"
                      : "border-[var(--color-line)] hover:border-[var(--color-line-2)]",
                    isGenerating && "pointer-events-none opacity-60",
                  )}
                >
                  <input
                    type="radio"
                    name="applyMode"
                    value={opt.value}
                    disabled={isGenerating}
                    checked={applyMode === opt.value}
                    onChange={() => setApplyMode(opt.value)}
                    className="mt-0_5 accent-[var(--color-brand-600)]"
                  />
                  <span className="min-w-0 space-y-0_5">
                    <span className="block text-sm font-semibold text-[var(--color-ink)]">
                      {opt.title}
                    </span>
                    <span className="block text-xs text-[var(--color-ink-2)]">
                      {opt.body}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        {/* Error Notification */}
        {errorMessage ? (
          <div className="rounded-lg border border-[var(--color-bad)]/20 bg-[var(--color-bad-tint)] p-4 text-xs text-[var(--color-bad)] flex items-start gap-3 shrink-0">
            <LuCircleAlert className="size-4 shrink-0 mt-1" />
            <div className="space-y-1">
              <p className="font-semibold">
                {isEs ? "Error al generar" : "Generation Error"}
              </p>
              <p>{errorMessage}</p>
            </div>
          </div>
        ) : null}

        {/* Dynamic Live Generation Progress State */}
        {isGenerating ? (
          <div className="rounded-xl border border-[var(--color-brand-tint-2)] bg-[var(--color-brand-tint)] p-5 space-y-4 min-h-[200px] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-brand-tint-2)]/60 pb-3">
              <div className="flex items-center gap-2">
                <LuLoader className="size-4 animate-spin text-[var(--color-brand-600)]" />
                <span className="text-xs font-bold text-[var(--color-brand-700)]">
                  {isEs
                    ? "Generando quiz con IA..."
                    : "Generating quiz with AI..."}
                </span>
              </div>
              <span className="text-[11px] font-mono px-2 py-1 rounded-md bg-surface text-[var(--color-brand-700)] border border-line font-bold">
                {Math.floor(elapsedSeconds / 60)}:
                {(elapsedSeconds % 60).toString().padStart(2, "0")}s
              </span>
            </div>

            {/* Stepped Checklist */}
            <ol className="space-y-2 text-xs">
              {generationSteps.map((s, idx) => {
                const isDone = idx < loadingStep;
                const isCurrent = idx === loadingStep;
                const label = isEs ? s.es : s.en;

                return (
                  <li
                    key={idx}
                    className={cn(
                      "flex items-center gap-3 transition-opacity",
                      isDone
                        ? "text-[var(--color-ink)] font-medium"
                        : isCurrent
                          ? "text-[var(--color-brand-700)] font-bold"
                          : "text-ink-3 opacity-50",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px]",
                        isDone
                          ? "bg-[var(--color-ok)] text-white shadow-xs"
                          : isCurrent
                            ? "bg-[var(--color-brand-600)] text-white ring-2 ring-[var(--color-brand-tint-2)]"
                            : "bg-surface border border-line text-ink-3",
                      )}
                    >
                      {isDone ? (
                        <LuCheck className="size-3 stroke-[3]" />
                      ) : isCurrent ? (
                        <LuLoader className="size-3 animate-spin" />
                      ) : (
                        <span>{idx + 1}</span>
                      )}
                    </span>
                    <span className="truncate">{label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <>
            {/* Mode Selector */}
            <div className="space-y-2 shrink-0">
              <label className="text-xs font-bold uppercase tracking-wider text-ink-2">
                {isEs ? "Modo de Generaci�n" : "Generation Mode"}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setMode("auto")}
                  className={cn(
                    "flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                    mode === "auto"
                      ? "border-[var(--color-brand-600)] bg-surface text-[var(--color-brand-600)] shadow-xs ring-1 ring-[var(--color-brand-600)]"
                      : "border-line bg-surface text-ink-2 hover:bg-wash",
                  )}
                >
                  <LuSparkles className="size-4" />
                  <span>
                    {isEs ? "Auto (Mezcla Equilibrada)" : "Auto (Balanced Mix)"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setMode("custom")}
                  className={cn(
                    "flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                    mode === "custom"
                      ? "border-[var(--color-brand-600)] bg-surface text-[var(--color-brand-600)] shadow-xs ring-1 ring-[var(--color-brand-600)]"
                      : "border-line bg-surface text-ink-2 hover:bg-wash",
                  )}
                >
                  <LuLayers className="size-4" />
                  <span>
                    {isEs ? "Desglose Personalizado" : "Custom Breakdown"}
                  </span>
                </button>
              </div>
            </div>

            {/* Mode Controls with stable min-height */}
            {mode === "auto" ? (
              <div className="rounded-xl border border-line bg-surface p-5 space-y-3 shadow-sm min-h-[180px] flex flex-col justify-between">
                <div className="flex items-start gap-3">
                  <div className="size-8 rounded-lg bg-[var(--color-brand-tint-2)] text-[var(--color-brand-600)] flex items-center justify-center shrink-0">
                    <LuSparkles className="size-4" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-ink">
                      {isEs
                        ? "La IA generar� la mezcla �ptima de preguntas"
                        : "AI will generate an optimal question mix"}
                    </h4>
                    <p className="text-xs text-ink-2">
                      {isEs
                        ? "Formula opciones ver�dicas y pasos cronol�gicos a partir del procedimiento."
                        : "Drafts both Multiple Choice and Sequence questions based on procedure steps."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-line">
                  <span className="text-xs font-semibold text-ink">
                    {isEs
                      ? "Preguntas Objetivo (2-10)"
                      : "Target Questions (2-10)"}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={autoCount <= 2 || isGenerating}
                      onClick={() =>
                        setAutoCount((prev) => Math.max(2, prev - 1))
                      }
                      className="size-8 rounded-lg border border-line bg-surface flex items-center justify-center text-ink hover:bg-wash disabled:opacity-40 transition-all cursor-pointer"
                    >
                      <LuMinus className="size-4" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold text-ink">
                      {autoCount}
                    </span>
                    <button
                      type="button"
                      disabled={autoCount >= 10 || isGenerating}
                      onClick={() =>
                        setAutoCount((prev) => Math.min(10, prev + 1))
                      }
                      className="size-8 rounded-lg border border-line bg-surface flex items-center justify-center text-ink hover:bg-wash disabled:opacity-40 transition-all cursor-pointer"
                    >
                      <LuPlus className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-line bg-surface p-5 space-y-4 shadow-xs min-h-[200px] flex flex-col justify-between">
                <div className="space-y-3">
                  {/* MCQ Row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LuSquareCheck className="size-4 text-ink-2" />
                      <span className="text-xs font-medium text-ink">
                        {isEs ? "Opci�n M�ltiple" : "Multiple Choice"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={mcqCount <= 0 || isGenerating}
                        onClick={() =>
                          setMcqCount((prev) => Math.max(0, prev - 1))
                        }
                        className="size-8 rounded-lg border border-line bg-surface flex items-center justify-center text-ink hover:bg-wash disabled:opacity-40 transition-all cursor-pointer"
                      >
                        <LuMinus className="size-4" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-ink">
                        {mcqCount}
                      </span>
                      <button
                        type="button"
                        disabled={customTotal >= 10 || isGenerating}
                        onClick={() =>
                          setMcqCount((prev) => Math.min(10, prev + 1))
                        }
                        className="size-8 rounded-lg border border-line bg-surface flex items-center justify-center text-ink hover:bg-wash disabled:opacity-40 transition-all cursor-pointer"
                      >
                        <LuPlus className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Sequence Row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LuListOrdered className="size-4 text-ink-2" />
                      <div>
                        <span className="text-xs font-medium text-ink">
                          {isEs
                            ? "Ordenar en Secuencia"
                            : "Arrange in Sequence"}
                        </span>
                        {!hasMethodSteps ? (
                          <span className="block text-xs text-[var(--color-warn-ink)]">
                            {isEs
                              ? "(No recomendado: sin pasos)"
                              : "(No method steps detected)"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={seqCount <= 0 || isGenerating}
                        onClick={() =>
                          setSeqCount((prev) => Math.max(0, prev - 1))
                        }
                        className="size-8 rounded-lg border border-line bg-surface flex items-center justify-center text-ink hover:bg-wash disabled:opacity-40 transition-all cursor-pointer"
                      >
                        <LuMinus className="size-4" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-ink">
                        {seqCount}
                      </span>
                      <button
                        type="button"
                        disabled={customTotal >= 10 || isGenerating}
                        onClick={() =>
                          setSeqCount((prev) => Math.min(10, prev + 1))
                        }
                        className="size-8 rounded-lg border border-line bg-surface flex items-center justify-center text-ink hover:bg-wash disabled:opacity-40 transition-all cursor-pointer"
                      >
                        <LuPlus className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Total: the number sits in the counters column (same slots as
                    [-] n [+], buttons left empty) so it lines up under 2 and 1;
                    the 2�10 rule is a quiet hint; red only when out of range. */}
                <div className="flex items-center justify-between gap-4 border-t border-line pt-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">
                      {isEs ? "Total de preguntas" : "Total questions"}
                    </p>
                    <p
                      className={cn(
                        "text-xs",
                        isCustomValid
                          ? "text-ink-2"
                          : "font-medium text-[var(--color-bad)]",
                      )}
                    >
                      {isEs ? "Entre 2 y 10" : "Between 2 and 10"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span aria-hidden="true" className="size-8" />
                    <span
                      className={cn(
                        "w-8 text-center text-sm font-bold tabular-nums",
                        isCustomValid ? "text-ink" : "text-[var(--color-bad)]",
                      )}
                    >
                      {customTotal}
                    </span>
                    <span aria-hidden="true" className="size-8" />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </ModalBody>

      <ModalFooter>
        <Button
          type="button"
          variant="neutral"
          disabled={isGenerating}
          onClick={handleModalClose}
        >
          {isEs ? "Cancelar" : "Cancel"}
        </Button>
        <Button
          type="button"
          variant="primary"
          disabled={isGenerating || (mode === "custom" && !isCustomValid)}
          onClick={handleGenerate}
        >
          {isGenerating ? (
            <>
              <LuLoader className="size-4 animate-spin" />
              <span>{isEs ? "Generando..." : "Generating..."}</span>
            </>
          ) : (
            <>
              <LuSparkles className="size-4" />
              <span>
                {isEs
                  ? `Generar Quiz (${activeTotal})`
                  : `Generate Quiz (${activeTotal})`}
              </span>
            </>
          )}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
