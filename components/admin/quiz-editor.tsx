"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  QuizAiModal,
  type QuizAiModalProcedureContext,
  type QuizAiModalChapterContext,
} from "@/components/admin/quiz-ai-modal";
import type {
  ProcedureQuiz,
  ProcedureQuizQuestion,
  QuizSequenceItem,
} from "@/lib/types";
import { LuMinus, LuPlus, LuSparkles, LuTarget } from "react-icons/lu";
import {
  MAX_CHOICES,
  MIN_CHOICES,
  cleanQuestionForEditor,
  describeQuestion,
  emptyQuestion,
  makeBlankQuiz,
  makeId,
} from "./quiz-editor-helpers";
import { QuizEditorQuestionCard } from "./quiz-editor-question-card";

interface QuizEditorProps {
  value?: ProcedureQuiz | null;
  quiz?: ProcedureQuiz | null;
  onChange: (next: ProcedureQuiz | null) => void;
  isSaving?: boolean;
  hideHeader?: boolean;
  showPassingScore?: boolean;
  onDetach?: () => void;
  sourceType?: "procedure" | "chapter";
  procedureId?: string | null;
  procedureContext?: QuizAiModalProcedureContext | null;
  chapterId?: string | null;
  chapterContext?: QuizAiModalChapterContext | null;
}

export function QuizEditor({
  value,
  quiz,
  onChange,
  isSaving,
  hideHeader,
  showPassingScore = false,
  onDetach,
  sourceType = "procedure",
  procedureId,
  procedureContext,
  chapterId,
  chapterContext,
}: QuizEditorProps): React.ReactElement {
  const locale = useLocale();
  const isEs = locale === "es";
  const t = useTranslations("admin.library.new.quiz");
  const [aiModalOpen, setAiModalOpen] = React.useState(false);
  const [questionLangs, setQuestionLangs] = React.useState<
    Record<string, "en" | "es">
  >({});

  const initialValue = value ?? quiz ?? null;

  const [working, setWorking] = React.useState<ProcedureQuiz>(() => {
    if (!initialValue) return makeBlankQuiz();
    return {
      attached: true,
      minCorrectAnswers:
        initialValue.minCorrectAnswers ??
        Math.max(1, Math.ceil(initialValue.questions.length * 0.7)),
      passingScorePercent: initialValue.passingScorePercent,
      questions: initialValue.questions.map(cleanQuestionForEditor),
    };
  });

  // Keep in sync if parent passes new quiz questions (e.g. from linked procedure imports)
  React.useEffect(() => {
    if (value && value.questions) {
      setWorking((prev) => {
        // If question IDs are identical, avoid unnecessary re-render loop
        const prevIds = prev.questions.map((q) => q.id).join(",");
        const nextIds = value.questions.map((q) => q.id).join(",");
        if (
          prevIds === nextIds &&
          prev.minCorrectAnswers === value.minCorrectAnswers
        ) {
          return prev;
        }

        return {
          ...prev,
          attached: true,
          minCorrectAnswers:
            value.minCorrectAnswers ??
            prev.minCorrectAnswers ??
            Math.max(1, Math.ceil(value.questions.length * 0.7)),
          questions: value.questions.map(cleanQuestionForEditor),
        };
      });
    }
  }, [value]);

  const getLang = (qId: string): "en" | "es" => questionLangs[qId] ?? "en";
  const setLang = (qId: string, l: "en" | "es"): void =>
    setQuestionLangs((prev) => ({ ...prev, [qId]: l }));

  const update = (next: ProcedureQuiz): void => {
    const totalQ = next.questions.length;
    const clampedMin = next.minCorrectAnswers
      ? Math.min(Math.max(1, next.minCorrectAnswers), Math.max(1, totalQ))
      : Math.max(1, Math.ceil(totalQ * 0.7));

    const enriched: ProcedureQuiz = {
      ...next,
      minCorrectAnswers: clampedMin,
      attached: true,
    };
    setWorking(enriched);
    onChange(enriched);
  };

  const setMinCorrect = (count: number): void => {
    update({ ...working, minCorrectAnswers: count });
  };

  const updateQuestion = (
    qi: number,
    patch: Partial<ProcedureQuizQuestion>,
  ): void => {
    const questions = working.questions.map((q, i) =>
      i === qi ? { ...q, ...patch } : q,
    );
    update({ ...working, questions });
  };

  const updatePrompt = (qi: number, lang: "en" | "es", text: string): void => {
    const q = working.questions[qi];
    if (!q) return;
    updateQuestion(qi, { prompt: { ...q.prompt, [lang]: text } });
  };

  const updateChoice = (
    qi: number,
    ci: number,
    lang: "en" | "es",
    text: string,
  ): void => {
    const q = working.questions[qi];
    if (!q) return;
    const choices = q.choices.map((c, j) =>
      j === ci ? { ...c, label: { ...c.label, [lang]: text } } : c,
    );
    updateQuestion(qi, { choices });
  };

  const setCorrect = (qi: number, ci: number): void => {
    const q = working.questions[qi];
    if (!q) return;
    updateQuestion(qi, { correctChoiceId: q.choices[ci]?.id ?? "" });
  };

  const addQuestion = (): void =>
    update({ ...working, questions: [...working.questions, emptyQuestion()] });

  const handleApplyAiQuestions = (
    newQuestions: ProcedureQuizQuestion[],
    applyMode: "replace" | "append",
  ): void => {
    // Strictly sanitize & validate:
    // - MCQ must have at least 2 non-empty choices, sequenceItems: undefined
    // - Sequence must have at least 2 steps, choices: []
    const sanitizedApplied = newQuestions
      .filter((q) => {
        if (q.type === "sequence") {
          return (q.sequenceItems || []).length >= 2;
        }
        // MCQ strictly requires at least 2 valid, non-empty choices
        const validChoices = (q.choices || []).filter((c) =>
          Boolean((c.label.en || "").trim() || (c.label.es || "").trim()),
        );
        return validChoices.length >= 2;
      })
      .map((q) => {
        const isSeq = q.type === "sequence";
        return {
          ...q,
          type: isSeq ? ("sequence" as const) : ("multiple_choice" as const),
          choices: isSeq ? [] : q.choices || [],
          correctChoiceId: isSeq ? "" : q.correctChoiceId || "",
          sequenceItems: isSeq ? q.sequenceItems || [] : undefined,
        };
      });

    let nextQuestions: ProcedureQuizQuestion[];
    if (applyMode === "append") {
      const existingAuthored = working.questions.filter((q) => {
        const hasPrompt = Boolean(q.prompt?.en?.trim() || q.prompt?.es?.trim());
        return hasPrompt;
      });
      nextQuestions = [...existingAuthored, ...sanitizedApplied].slice(0, 10);
    } else {
      nextQuestions = sanitizedApplied;
    }

    update({
      ...working,
      attached: true,
      questions: nextQuestions,
    });
  };

  const deleteQuestion = (qi: number): void => {
    const next = working.questions.filter((_, i) => i !== qi);
    update({
      ...working,
      questions: next.length > 0 ? next : [emptyQuestion()],
    });
  };

  const addChoice = (qi: number): void => {
    const q = working.questions[qi];
    if (!q || q.choices.length >= MAX_CHOICES) return;
    updateQuestion(qi, {
      choices: [...q.choices, { id: makeId(), label: { en: "", es: "" } }],
    });
  };

  const deleteChoice = (qi: number, ci: number): void => {
    const q = working.questions[qi];
    if (!q || q.choices.length <= MIN_CHOICES) return;
    const removed = q.choices[ci];
    const choices = q.choices.filter((_, j) => j !== ci);
    const correctChoiceId =
      removed && q.correctChoiceId === removed.id ? "" : q.correctChoiceId;
    updateQuestion(qi, { choices, correctChoiceId });
  };

  const setQuestionType = (
    qi: number,
    type: "multiple_choice" | "sequence",
  ): void => {
    const q = working.questions[qi];
    if (!q || q.type === type) return;

    if (type === "sequence") {
      const existingItems =
        q.sequenceItems && q.sequenceItems.length >= 2
          ? q.sequenceItems
          : Array.from({ length: 3 }, () => ({
              id: makeId(),
              label: { en: "", es: "" },
            }));

      // Never duplicate choices into sequence items
      const isDupe =
        q.choices &&
        q.choices.length > 0 &&
        existingItems.length === q.choices.length &&
        existingItems.every(
          (item, idx) =>
            (item.label.en || "").trim() ===
              (q.choices[idx]?.label.en || "").trim() &&
            (item.label.es || "").trim() ===
              (q.choices[idx]?.label.es || "").trim() &&
            Boolean(
              (item.label.en || "").trim() || (item.label.es || "").trim(),
            ),
        );

      const sequenceItems = isDupe
        ? Array.from({ length: 3 }, () => ({
            id: makeId(),
            label: { en: "", es: "" },
          }))
        : existingItems;

      updateQuestion(qi, {
        type: "sequence",
        sequenceItems,
      });
      return;
    }

    // Switching to multiple_choice
    const existingChoices =
      q.choices && q.choices.length >= 2
        ? q.choices
        : Array.from({ length: 3 }, () => ({
            id: makeId(),
            label: { en: "", es: "" },
          }));

    // Never duplicate sequence items into choices
    const isDupe =
      q.sequenceItems &&
      q.sequenceItems.length > 0 &&
      existingChoices.length === q.sequenceItems.length &&
      existingChoices.every(
        (c, idx) =>
          (c.label.en || "").trim() ===
            (q.sequenceItems![idx]?.label.en || "").trim() &&
          (c.label.es || "").trim() ===
            (q.sequenceItems![idx]?.label.es || "").trim() &&
          Boolean((c.label.en || "").trim() || (c.label.es || "").trim()),
      );

    const choices = isDupe
      ? Array.from({ length: 3 }, () => ({
          id: makeId(),
          label: { en: "", es: "" },
        }))
      : existingChoices;

    updateQuestion(qi, {
      type: "multiple_choice",
      choices,
      correctChoiceId:
        q.correctChoiceId && choices.some((c) => c.id === q.correctChoiceId)
          ? q.correctChoiceId
          : choices[0]?.id || "",
    });
  };

  const updateSequenceItem = (
    qi: number,
    si: number,
    lang: "en" | "es",
    text: string,
  ): void => {
    const q = working.questions[qi];
    if (!q || !q.sequenceItems) return;
    const sequenceItems = q.sequenceItems.map((item, j) =>
      j === si ? { ...item, label: { ...item.label, [lang]: text } } : item,
    );
    updateQuestion(qi, { sequenceItems });
  };

  const addSequenceItem = (qi: number): void => {
    const q = working.questions[qi];
    if (!q) return;
    const current = q.sequenceItems || [];
    if (current.length >= 20) return;
    updateQuestion(qi, {
      sequenceItems: [...current, { id: makeId(), label: { en: "", es: "" } }],
    });
  };

  const reorderSequenceItems = (
    qi: number,
    sequenceItems: QuizSequenceItem[],
  ): void => {
    updateQuestion(qi, { sequenceItems });
  };

  const deleteSequenceItem = (qi: number, si: number): void => {
    const q = working.questions[qi];
    if (!q || !q.sequenceItems || q.sequenceItems.length <= 2) return;
    updateQuestion(qi, {
      sequenceItems: q.sequenceItems.filter((_, j) => j !== si),
    });
  };

  const moveSequenceItem = (
    qi: number,
    fromIndex: number,
    toIndex: number,
  ): void => {
    const q = working.questions[qi];
    if (!q || !q.sequenceItems) return;
    if (toIndex < 0 || toIndex >= q.sequenceItems.length) return;
    const next = [...q.sequenceItems];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    updateQuestion(qi, { sequenceItems: next });
  };

  return (
    <div className="space-y-6">
      {hideHeader ? null : (
        <header className="space-y-1">
          <h2 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-bold tracking-tight text-[var(--color-ink)]">
            {t("title")}
          </h2>
          <p className="text-sm text-[var(--color-ink-2)]">
            {t("description")}
          </p>
        </header>
      )}

      {/* Compact Quiz Toolbar: passing score (left) + Generate with AI (right) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--radius-md)] bg-[var(--color-wash)] px-4 py-3">
        {showPassingScore && working.questions.length > 0 ? (
          <div
            className="flex flex-wrap items-center gap-3 min-w-0"
            title={
              isEs
                ? "Respuestas correctas mínimas para aprobar este capítulo"
                : "Minimum correct answers required to pass this chapter"
            }
          >
            <div className="flex items-center gap-2 shrink-0">
              <LuTarget
                className="size-4 text-[var(--color-brand-600)] shrink-0"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-[var(--color-ink)]">
                {isEs ? "Puntaje mínimo" : "Passing score"}
              </span>
              <span className="rounded-[var(--radius-sm)] bg-[var(--color-ok-tint)] px-2 py-0_5 text-xs font-semibold tabular-nums text-[var(--color-ok)] shrink-0">
                {Math.round(
                  ((working.minCorrectAnswers ??
                    Math.max(1, Math.ceil(working.questions.length * 0.7))) /
                    working.questions.length) *
                    100,
                )}
                %
              </span>
            </div>

            <div className="flex items-center rounded-full border border-[var(--color-line-2)] bg-[var(--color-surface)] p-1 shrink-0">
              <button
                type="button"
                disabled={
                  isSaving ||
                  (working.minCorrectAnswers ??
                    Math.max(1, Math.ceil(working.questions.length * 0.7))) <= 1
                }
                onClick={() =>
                  setMinCorrect(
                    Math.max(
                      1,
                      (working.minCorrectAnswers ??
                        Math.max(
                          1,
                          Math.ceil(working.questions.length * 0.7),
                        )) - 1,
                    ),
                  )
                }
                aria-label={
                  isEs ? "Disminuir puntaje mínimo" : "Decrease passing score"
                }
                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface)] disabled:opacity-30"
              >
                <LuMinus className="size-4" aria-hidden="true" />
              </button>
              <span className="px-3 text-center text-sm font-semibold tabular-nums text-[var(--color-ink)]">
                {working.minCorrectAnswers ??
                  Math.max(1, Math.ceil(working.questions.length * 0.7))}
                <span className="font-normal text-[var(--color-ink-2)]">
                  {" "}
                  / {working.questions.length}
                </span>
              </span>
              <button
                type="button"
                disabled={
                  isSaving ||
                  (working.minCorrectAnswers ??
                    Math.max(1, Math.ceil(working.questions.length * 0.7))) >=
                    working.questions.length
                }
                onClick={() =>
                  setMinCorrect(
                    Math.min(
                      working.questions.length,
                      (working.minCorrectAnswers ??
                        Math.max(
                          1,
                          Math.ceil(working.questions.length * 0.7),
                        )) + 1,
                    ),
                  )
                }
                aria-label={
                  isEs ? "Aumentar puntaje mínimo" : "Increase passing score"
                }
                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface)] disabled:opacity-30"
              >
                <LuPlus className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-[var(--color-ink-2)]">
            <LuSparkles
              className="size-4 text-[var(--color-brand-600)] shrink-0"
              aria-hidden="true"
            />
            <span>
              {sourceType === "chapter"
                ? isEs
                  ? "Genera preguntas bilingües (opción múltiple o secuencia) con IA."
                  : "Generate bilingual multiple choice or sequence questions with AI."
                : isEs
                  ? "Genera preguntas bilingües (opción múltiple o secuencia) con IA."
                  : "Generate bilingual multiple choice or sequence questions with AI."}
            </span>
          </div>
        )}

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={isSaving}
          onClick={() => setAiModalOpen(true)}
          className="shrink-0 gap-2 self-start sm:self-auto"
        >
          <LuSparkles className="size-4" aria-hidden="true" />
          <span>{isEs ? "Generar con IA" : "Generate with AI"}</span>
        </Button>
      </div>

      {/* Question list — each question has the exact bilingual component effect (one gets bigger, one becomes shorter) */}
      <ol className="space-y-6">
        {working.questions.map((q, qi) => (
          <QuizEditorQuestionCard
            key={q.id}
            q={q}
            qi={qi}
            currentActive={getLang(q.id)}
            isSaving={isSaving}
            t={t}
            setLang={setLang}
            updatePrompt={updatePrompt}
            deleteQuestion={deleteQuestion}
            setQuestionType={setQuestionType}
            updateChoice={updateChoice}
            setCorrect={setCorrect}
            addChoice={addChoice}
            deleteChoice={deleteChoice}
            updateSequenceItem={updateSequenceItem}
            moveSequenceItem={moveSequenceItem}
            deleteSequenceItem={deleteSequenceItem}
            addSequenceItem={addSequenceItem}
            reorderSequenceItems={reorderSequenceItems}
          />
        ))}
      </ol>

      <button
        type="button"
        onClick={addQuestion}
        disabled={isSaving}
        className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--color-line-2)] bg-[var(--color-surface)] py-3 text-sm font-semibold text-[var(--color-ink-2)] transition-colors hover:border-[var(--color-line-3)] hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] disabled:opacity-50"
      >
        <LuPlus className="size-4" aria-hidden="true" />
        {t("addQuestion")}
      </button>

      {/* AI Quiz Generator Modal */}
      <QuizAiModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        sourceType={sourceType}
        procedureId={procedureId}
        procedureContext={procedureContext}
        chapterId={chapterId}
        chapterContext={chapterContext}
        existingQuestionsCount={
          working.questions.filter((q) =>
            Boolean(q.prompt?.en?.trim() || q.prompt?.es?.trim()),
          ).length
        }
        existingQuestions={working.questions
          .map(describeQuestion)
          .filter(Boolean)}
        onApplyQuestions={handleApplyAiQuestions}
      />
    </div>
  );
}
