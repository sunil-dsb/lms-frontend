"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { ProcedureQuizQuestion, QuizSequenceItem } from "@/lib/types";
import { LocalisedInput } from "@/components/ui/localised-input";
import {
  LuBookOpen,
  LuCheck,
  LuListOrdered,
  LuPlus,
  LuSquareCheck,
  LuTrash2,
} from "react-icons/lu";
import { LANGS, MAX_CHOICES, MIN_CHOICES } from "./quiz-editor-helpers";
import { SequenceStepList } from "./quiz-sequence-step-list";

interface QuizEditorQuestionCardProps {
  q: ProcedureQuizQuestion;
  qi: number;
  currentActive: "en" | "es";
  isSaving?: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
  setLang: (qId: string, l: "en" | "es") => void;
  updatePrompt: (qi: number, lang: "en" | "es", text: string) => void;
  deleteQuestion: (qi: number) => void;
  setQuestionType: (qi: number, type: "multiple_choice" | "sequence") => void;
  updateChoice: (
    qi: number,
    ci: number,
    lang: "en" | "es",
    text: string,
  ) => void;
  setCorrect: (qi: number, ci: number) => void;
  addChoice: (qi: number) => void;
  deleteChoice: (qi: number, ci: number) => void;
  updateSequenceItem: (
    qi: number,
    si: number,
    lang: "en" | "es",
    text: string,
  ) => void;
  moveSequenceItem: (qi: number, from: number, to: number) => void;
  deleteSequenceItem: (qi: number, si: number) => void;
  addSequenceItem: (qi: number) => void;
  reorderSequenceItems: (qi: number, newItems: QuizSequenceItem[]) => void;
}

export function QuizEditorQuestionCard({
  q,
  qi,
  currentActive,
  isSaving,
  t,
  setLang,
  updatePrompt,
  deleteQuestion,
  setQuestionType,
  updateChoice,
  setCorrect,
  addChoice,
  deleteChoice,
  updateSequenceItem,
  moveSequenceItem,
  deleteSequenceItem,
  addSequenceItem,
  reorderSequenceItems,
}: QuizEditorQuestionCardProps): React.ReactElement {
  return (
    <li id={`quiz-question-${q.id}`} className="bli-card-group">
      {LANGS.map((lang) => {
        const isActive = currentActive === lang;

        if (isActive) {
          // Active card: BIGGER (100% width, height auto, full question prompt + all options)
          return (
            <div key={lang} className="bli-card is-active">
              {q.sourceProcedureTitle ? (
                <div
                  className="border-b border-[var(--color-warn)]/30 bg-[var(--color-warn-tint)] flex items-center"
                  style={{ padding: "8px 16px", gap: "8px" }}
                >
                  <span className="inline-flex w-5 h-5 items-center justify-center rounded-full bg-[var(--color-warn)] text-white shrink-0">
                    <LuBookOpen className="w-3 h-3 text-white" />
                  </span>
                  <span className="text-xs font-semibold text-[var(--color-warn-ink)]">
                    From procedure: {q.sourceProcedureTitle}
                  </span>
                </div>
              ) : null}
              <header className="flex items-center gap-3 border-b border-[var(--color-line)] bg-[var(--color-wash)] px-4 py-3">
                <span className="text-sm font-bold text-[var(--color-ink)] shrink-0 select-none pl-1">
                  {qi + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <LocalisedInput
                    id={`q-${q.id}-prompt-${lang}`}
                    lang={lang}
                    value={q.prompt}
                    onText={(nextLang, text) =>
                      updatePrompt(qi, nextLang, text)
                    }
                    showStatus
                    type="text"
                    placeholder={
                      lang === "en"
                        ? q.type === "sequence"
                          ? "Arrange the following steps in the correct order..."
                          : t("promptPlaceholder")
                        : q.type === "sequence"
                          ? "Organiza los siguientes pasos en el orden correcto..."
                          : "Escribe la pregunta en español..."
                    }
                    disabled={isSaving}
                    className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line-2)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)] placeholder:text-[var(--color-ink-3)] focus:border-[var(--color-ring)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-tint)]"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    translate="no"
                    className="font-mono text-xs font-bold text-[var(--color-ink-2)] uppercase tracking-wider notranslate"
                  >
                    {lang.toUpperCase()}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteQuestion(qi)}
                    disabled={isSaving}
                    aria-label={t("deleteQuestion")}
                    title={t("deleteQuestion")}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-[var(--color-ink-3)] hover:bg-[var(--color-bad-tint)] hover:text-[var(--color-bad)] disabled:opacity-50 transition-colors"
                  >
                    <LuTrash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </header>

              <div className="p-4 space-y-4">
                {/* Question Type Switcher */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-[var(--color-line-2)]/60">
                  <div className="flex items-center gap-1 p-1 bg-[var(--color-wash)] rounded-lg border border-[var(--color-line-2)] text-xs font-medium w-fit">
                    <button
                      type="button"
                      onClick={() => setQuestionType(qi, "multiple_choice")}
                      className={cn(
                        "flex items-center gap-1   px-3 py-1 rounded-md transition-all cursor-pointer",
                        (q.type || "multiple_choice") === "multiple_choice"
                          ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs font-semibold"
                          : "text-[var(--color-ink-3)] hover:text-[var(--color-ink)]",
                      )}
                    >
                      <LuSquareCheck className="size-4" />
                      {t("typeMultipleChoice") || "Multiple Choice"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestionType(qi, "sequence")}
                      className={cn(
                        "flex items-center gap-1 px-3 py-1 rounded-md transition-all cursor-pointer",
                        q.type === "sequence"
                          ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs font-semibold"
                          : "text-[var(--color-ink-3)] hover:text-[var(--color-ink)]",
                      )}
                    >
                      <LuListOrdered className="size-4" />
                      {t("typeSequence") || "Arrange Sequence"}
                    </button>
                  </div>

                  {q.type === "sequence" ? (
                    <span className="text-xs text-[var(--color-ink-3)]">
                      {t("sequenceHelp") ||
                        "Define in correct order. Shuffled for employees."}
                    </span>
                  ) : null}
                </div>

                {q.type === "sequence" ? (
                  <SequenceStepList
                    qi={qi}
                    q={q}
                    lang={lang}
                    isSaving={isSaving}
                    t={t}
                    updateSequenceItem={updateSequenceItem}
                    moveSequenceItem={moveSequenceItem}
                    deleteSequenceItem={deleteSequenceItem}
                    addSequenceItem={addSequenceItem}
                    onReorderSteps={reorderSequenceItems}
                  />
                ) : (
                  /* Multiple Choice Options */
                  <>
                    {q.choices.every(
                      (c) => !(c.label[lang] ?? "").trim(),
                    ) ? null : !q.correctChoiceId ? (
                      <p className="text-sm font-medium text-[var(--color-warn-ink)]">
                        {t("noCorrect")}
                      </p>
                    ) : null}

                    <div className="space-y-2">
                      <span className="block text-xs font-semibold uppercase text-[var(--color-ink-3)] tracking-wider">
                        {lang === "en" ? "Options" : "Opciones"}
                      </span>
                      <ul className="space-y-2">
                        {q.choices.map((c, ci) => {
                          const isCorrect = q.correctChoiceId === c.id;
                          return (
                            <li key={c.id} className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setCorrect(qi, ci)}
                                disabled={isSaving}
                                aria-pressed={isCorrect}
                                aria-label={t("markCorrect")}
                                title={
                                  isCorrect
                                    ? "Correct option"
                                    : "Click to mark as correct"
                                }
                                className={cn(
                                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition-all focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-tint)]",
                                  isCorrect
                                    ? "border-[var(--color-ok)] bg-[var(--color-ok)] text-white shadow-xs"
                                    : "border-[var(--color-line-2)] bg-[var(--color-surface)] hover:border-[var(--color-line-3)]",
                                )}
                              >
                                {isCorrect ? (
                                  <LuCheck
                                    className="size-4 stroke-[3] text-white"
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </button>
                              <div className="flex-1 min-w-0">
                                <LocalisedInput
                                  lang={lang}
                                  value={c.label}
                                  onText={(nextLang, text) =>
                                    updateChoice(qi, ci, nextLang, text)
                                  }
                                  type="text"
                                  placeholder={
                                    lang === "en"
                                      ? t("choicePlaceholder", {
                                          n: ci + 1,
                                        })
                                      : `Opción ${ci + 1}`
                                  }
                                  disabled={isSaving}
                                  className={cn(
                                    "w-full rounded-[var(--radius-sm)] border bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-3)] focus:outline-none focus:ring-2",
                                    isCorrect
                                      ? "border-[var(--color-ok)] focus:border-[var(--color-ok)] focus:ring-[var(--color-ok-tint)]"
                                      : "border-[var(--color-line-2)] focus:border-[var(--color-ring)] focus:ring-[var(--color-brand-tint)]",
                                  )}
                                />
                              </div>
                              {q.choices.length > MIN_CHOICES ? (
                                <button
                                  type="button"
                                  onClick={() => deleteChoice(qi, ci)}
                                  disabled={isSaving}
                                  aria-label={t("deleteOption")}
                                  title={t("deleteOption")}
                                  className="flex size-8 shrink-0 items-center justify-center rounded-full text-[var(--color-ink-3)] hover:bg-[var(--color-bad-tint)] hover:text-[var(--color-bad)] disabled:opacity-50 transition-colors"
                                >
                                  <LuTrash2
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                </button>
                              ) : (
                                <div
                                  className="size-8 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </li>
                          );
                        })}
                        {q.choices.length < MAX_CHOICES ? (
                          <li className="pt-2">
                            <button
                              type="button"
                              onClick={() => addChoice(qi)}
                              disabled={isSaving}
                              className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-[var(--color-brand-700)] hover:bg-[var(--color-panel)] disabled:opacity-50 transition-colors"
                            >
                              <LuPlus className="size-4" aria-hidden="true" />
                              {t("addOption")}
                            </button>
                          </li>
                        ) : null}
                      </ul>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        }

        // Inactive card: SHORTER (height 44px, 92% width, centered, attached directly with no gap)
        return (
          <div
            key={lang}
            role="button"
            tabIndex={0}
            onClick={() => setLang(q.id, lang)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setLang(q.id, lang);
              }
            }}
            className="bli-card is-inactive px-4"
            title={
              lang === "es"
                ? "Click to edit in Spanish"
                : "Click to edit in English"
            }
          >
            <div className="flex w-full items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="truncate text-xs font-normal text-[var(--color-ink-2)]">
                  {q.prompt[lang]?.trim()
                    ? q.prompt[lang]
                    : lang === "es"
                      ? "Ingresa la pregunta del cuestionario..."
                      : "Type the question..."}
                </span>
              </div>
              <span
                translate="no"
                className="shrink-0 font-mono text-xs font-bold text-[var(--color-ink-3)] uppercase tracking-wider notranslate"
              >
                {lang.toUpperCase()}
              </span>
            </div>
          </div>
        );
      })}
    </li>
  );
}
