"use client";

/**
 * QuizReader — the read-side quiz block on a procedure detail page.
 *
 * The reader mirrors the QuizEditor surface one-to-one: collapsed-by-default
 * accordion rows, click to expand, correct answer highlighted in ok-green
 * with a "Correct" badge. This keeps what the employee sees in lockstep with
 * what the admin authored — they read the same shape the admin built.
 */

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type {
  Localised,
  ProcedureQuiz,
  ProcedureQuizQuestion,
} from "@/lib/types";
import {
  LuCheck,
  LuChevronRight,
  LuCircle,
  LuCircleCheck,
  LuLoader,
  LuRotateCcw,
  LuX,
} from "react-icons/lu";
import { ApiException, checkQuizAnswerApi } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  SequenceSortableList,
  shuffleSequence,
} from "@/components/quiz/sequence-sortable-list";

interface QuizReaderProps {
  quiz: ProcedureQuiz;
  locale: "en" | "es";
}

function pickText(v: Localised | undefined, locale: "en" | "es"): string {
  if (!v) return "";
  return v[locale] || v.en || v.es || "";
}

function RadioDot({
  selected,
  isCorrect,
  isWrong,
}: {
  selected: boolean;
  isCorrect?: boolean;
  isWrong?: boolean;
}) {
  if (isCorrect) {
    return (
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--ok)] text-white shadow-xs">
        <LuCheck className="size-3 stroke-[3]" />
      </span>
    );
  }
  if (isWrong) {
    return (
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--bad)] text-white shadow-xs">
        <LuX className="size-3 stroke-[3]" />
      </span>
    );
  }
  if (selected) {
    return (
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-[var(--ink)] bg-[var(--surface)]">
        <span className="size-2 rounded-full bg-[var(--ink)]" />
      </span>
    );
  }
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-[var(--line-3)] bg-[var(--surface)] transition-colors" />
  );
}

export function QuizReader({
  quiz,
  locale,
}: QuizReaderProps): React.ReactElement {
  const t = useTranslations("employee.doc.quiz");
  const questions = quiz.questions;
  const [openId, setOpenId] = React.useState<string | null>(
    questions[0]?.id ?? null,
  );
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [choiceResults, setChoiceResults] = React.useState<
    Record<string, boolean>
  >({});
  const [checkingChoice, setCheckingChoice] = React.useState<
    Record<string, boolean>
  >({});
  const [lockedNow, setLockedNow] = React.useState(false);
  const isLocked = lockedNow || quiz.practiceLocked === true;
  const [sequenceOrders, setSequenceOrders] = React.useState<
    Record<string, string[]>
  >(() => {
    const initial: Record<string, string[]> = {};
    for (const q of questions) {
      if (
        q.type === "sequence" &&
        q.sequenceItems &&
        q.sequenceItems.length > 0
      ) {
        // Without the answers, the steps arrive already shuffled.
        initial[q.id] = quiz.answersHidden
          ? q.sequenceItems.map((item) => item.id)
          : shuffleSequence(q.sequenceItems);
      }
    }
    return initial;
  });
  const [sequenceChecked, setSequenceChecked] = React.useState<
    Record<string, boolean>
  >({});
  const [checkingSequence, setCheckingSequence] = React.useState<
    Record<string, boolean>
  >({});
  const [sequenceResults, setSequenceResults] = React.useState<
    Record<string, boolean>
  >({});

  // The server checks every answer; null means it could not be checked.
  const checkAnswer = async (
    input: Parameters<typeof checkQuizAnswerApi>[1],
  ): Promise<boolean | null> => {
    try {
      const result = await checkQuizAnswerApi(quiz.id ?? "", input);
      return Boolean(result.isCorrect);
    } catch (err) {
      if (err instanceof ApiException && err.code === "QUIZ_PRACTICE_LOCKED") {
        setLockedNow(true);
      } else {
        toast.error(t("checkFailed"));
      }
      return null;
    }
  };

  const handleSelectChoice = async (questionId: string, choiceId: string) => {
    if (checkingChoice[questionId]) return;
    setAnswers((prev) => ({ ...prev, [questionId]: choiceId }));
    setChoiceResults((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    setCheckingChoice((prev) => ({ ...prev, [questionId]: true }));
    const isCorrect = await checkAnswer({ questionId, choiceId });
    if (isCorrect === null) {
      setAnswers((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
    } else {
      setChoiceResults((prev) => ({ ...prev, [questionId]: isCorrect }));
    }
    setCheckingChoice((prev) => ({ ...prev, [questionId]: false }));
  };

  const handleSequenceChange = (questionId: string, newIds: string[]) => {
    setSequenceOrders((prev) => ({
      ...prev,
      [questionId]: newIds,
    }));
    setSequenceChecked((prev) => ({
      ...prev,
      [questionId]: false,
    }));
    setSequenceResults((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const handleCheckSequence = async (question: ProcedureQuizQuestion) => {
    const questionId = question.id;
    setCheckingSequence((prev) => ({ ...prev, [questionId]: true }));
    const isCorrect = await checkAnswer({
      questionId,
      sequenceOrder: sequenceOrders[questionId] ?? [],
    });
    if (isCorrect !== null) {
      setSequenceResults((prev) => ({ ...prev, [questionId]: isCorrect }));
      setSequenceChecked((prev) => ({ ...prev, [questionId]: true }));
    }
    setCheckingSequence((prev) => ({ ...prev, [questionId]: false }));
  };

  const handleShuffleSequence = (
    questionId: string,
    items: Array<{ id: string }>,
  ) => {
    setSequenceOrders((prev) => ({
      ...prev,
      [questionId]: shuffleSequence(items),
    }));
    setSequenceChecked((prev) => ({
      ...prev,
      [questionId]: false,
    }));
    setSequenceResults((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const isSequenceCorrect = (question: ProcedureQuizQuestion) =>
    sequenceResults[question.id] === true;

  const correctLabel = locale === "es" ? "Correcta" : "Correct";
  const incorrectLabel = locale === "es" ? "Incorrecta" : "Incorrect";

  return (
    <section className="doc-sec">
      <h2>
        {t("heading")}
        <span className="count">
          {" · "}
          {t("count", { count: questions.length })}
        </span>
      </h2>
      <p className="doc-purpose">{isLocked ? t("locked") : t("intro")}</p>

      <ol className="mt-6 space-y-4">
        {(isLocked ? [] : questions).map((q, i) => {
          const isOpen = openId === q.id;
          const selectedChoiceId = answers[q.id];
          const result = choiceResults[q.id];
          const isChecking = Boolean(checkingChoice[q.id]);
          // Managers and admins have the answers, so a wrong pick also shows
          // them the right one. Everyone else only learns "right" or "wrong".
          const correctId =
            result === true ? selectedChoiceId : q.correctChoiceId?.trim();

          return (
            <li
              key={q.id}
              className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--line-2)] bg-[var(--surface)] shadow-xs"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : q.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--wash)]"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--line-2)] bg-[var(--panel)] text-sm font-bold text-[var(--ink)]">
                  {i + 1}
                </span>
                <span className="flex-1 text-sm sm:text-base font-semibold text-[var(--ink)]">
                  {pickText(q.prompt || q.question, locale)}
                </span>
                <span
                  className={cn(
                    "text-[var(--ink-3)] transition-transform duration-200",
                    isOpen && "rotate-90",
                  )}
                  aria-hidden="true"
                >
                  <LuChevronRight className="size-4" />
                </span>
              </button>
              {isOpen && (
                <div className="border-t border-[var(--line)] bg-[var(--wash)] p-4 sm:p-5">
                  {q.type === "sequence" ? (
                    <div className="space-y-4">
                      <p className="text-xs sm:text-sm font-medium text-[var(--ink-2)]">
                        {locale === "es"
                          ? "Organiza los siguientes pasos en el orden correcto arrastrándolos o usando las flechas:"
                          : "Arrange the following steps in the correct order by dragging or using the arrows:"}
                      </p>
                      <SequenceSortableList
                        items={(q.sequenceItems || []).map((s) => ({
                          id: s.id,
                          label: s.label,
                        }))}
                        orderedIds={
                          sequenceOrders[q.id] ||
                          (q.sequenceItems || []).map((s) => s.id)
                        }
                        onChange={(newIds) =>
                          handleSequenceChange(q.id, newIds)
                        }
                        locale={locale}
                        disabled={checkingSequence[q.id]}
                        isReview={Boolean(sequenceChecked[q.id])}
                        correctIds={
                          isSequenceCorrect(q)
                            ? sequenceOrders[q.id]
                            : undefined
                        }
                      />
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => handleCheckSequence(q)}
                          disabled={checkingSequence[q.id]}
                          className="flex items-center gap-2 rounded-full bg-[var(--brand-600)] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[var(--brand-700)] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          {checkingSequence[q.id] && (
                            <LuLoader className="size-4 animate-spin" />
                          )}
                          {t("checkOrder")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleShuffleSequence(q.id, q.sequenceItems || [])
                          }
                          disabled={checkingSequence[q.id]}
                          className="flex items-center gap-2 rounded-full border border-[var(--line-2)] bg-[var(--surface)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--ink)] hover:bg-[var(--panel)] disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <LuRotateCcw className="size-4" />
                          {t("shuffleAgain")}
                        </button>
                      </div>
                      {sequenceChecked[q.id] && (
                        <div
                          className={cn(
                            "rounded-xl px-4 py-3 text-xs sm:text-sm font-medium transition-all flex items-center gap-3 shadow-xs",
                            isSequenceCorrect(q)
                              ? "border border-[var(--ok)]/40 bg-[var(--ok-tint)] text-[var(--ok)]"
                              : "border border-[var(--bad)]/40 bg-[var(--bad-tint)] text-[var(--bad)]",
                          )}
                        >
                          {isSequenceCorrect(q) ? (
                            <>
                              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--ok)] text-white shadow-xs">
                                <LuCheck className="size-4 stroke-[3]" />
                              </span>
                              <span className="leading-snug">
                                {t("orderCorrect")}
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--bad)] text-white shadow-xs">
                                <LuX className="size-4 stroke-[3]" />
                              </span>
                              <span className="leading-snug">
                                {t("orderIncorrect")}
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(q.choices || []).map((c) => {
                        const isSelected = selectedChoiceId === c.id;
                        const isCorrect =
                          result !== undefined && c.id === correctId;
                        const isWrongSelection = isSelected && result === false;

                        let stateStyle =
                          "border border-[var(--line-2)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--line-3)] hover:bg-[var(--panel)]";
                        let badge = null;

                        if (isCorrect) {
                          stateStyle =
                            "border-2 border-[var(--ok)] bg-[var(--ok-tint)] text-[var(--ink)]";
                          badge = (
                            <span className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--ok)]/15 px-3 py-2 text-xs font-semibold text-[var(--ok)]">
                              <LuCheck
                                className="size-4 stroke-[3]"
                                aria-hidden="true"
                              />
                              {correctLabel}
                            </span>
                          );
                        } else if (isWrongSelection) {
                          stateStyle =
                            "border-2 border-[var(--bad)] bg-[var(--bad-tint)] text-[var(--ink)]";
                          badge = (
                            <span className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--bad)]/15 px-3 py-2 text-xs font-semibold text-[var(--bad)]">
                              <LuX
                                className="size-4 stroke-[3]"
                                aria-hidden="true"
                              />
                              {incorrectLabel}
                            </span>
                          );
                        } else if (isSelected) {
                          stateStyle =
                            "border-2 border-[var(--brand-600)] bg-[var(--brand-tint)]/25 text-[var(--ink)]";
                          if (isChecking) {
                            badge = (
                              <LuLoader
                                className="size-4 animate-spin text-[var(--ink-3)]"
                                aria-hidden="true"
                              />
                            );
                          }
                        }

                        return (
                          <button
                            key={c.id}
                            type="button"
                            disabled={isChecking}
                            onClick={() => handleSelectChoice(q.id, c.id)}
                            className={cn(
                              "flex w-full cursor-pointer items-center gap-4 rounded-[var(--radius-md)] px-4 py-3 sm:py-4 text-left text-sm sm:text-base font-medium transition-all select-none focus:outline-none",
                              stateStyle,
                            )}
                          >
                            <RadioDot
                              selected={isSelected}
                              isCorrect={isCorrect}
                              isWrong={isWrongSelection}
                            />
                            <span className="flex-1 leading-snug text-[var(--ink)]">
                              {pickText(c.label, locale)}
                            </span>
                            {badge}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
