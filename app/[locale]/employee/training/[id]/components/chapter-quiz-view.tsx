"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  LuChevronLeft,
  LuChevronRight,
  LuCheck,
  LuBookOpen,
  LuTarget,
  LuEye,
  LuArrowRight,
} from "react-icons/lu";
import type { ProcedureQuizQuestion, Employee } from "@/lib/types";
import { completeMyTrainingChapter } from "@/services/courses/api";
import { MY_TRAINING_QUERY_KEY } from "@/services/courses/hooks";
import { ApiException, checkQuizBatchAnswersApi } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import {
  ChapterQuizPassedScreen,
  ChapterQuizFailedScreen,
} from "./chapter-quiz-results";
import { ChapterQuizFooterNav } from "./chapter-quiz-footer-nav";
import { ContentProtection } from "@/components/security/content-protection";
import { PendingNavButton, usePendingNav } from "../../components/pending-nav";
import {
  SequenceSortableList,
  shuffleSequence,
} from "@/components/quiz/sequence-sortable-list";

interface ChapterQuizViewProps {
  courseId: string;
  chapterId?: string;
  quizId?: string;
  courseTitle?: string;
  chapterNumber: number;
  totalChapters?: number;
  locale: string;
  questions: ProcedureQuizQuestion[];
  minCorrectAnswers?: number;
  basePath?: string;
  backHref?: string;
  sidebarOffsetPx?: number;
  isCompleted?: boolean;
  isAdmin?: boolean;
  employee?: Employee;
}

/**
 * Quiz View:
 * - Questions shown without revealing answers while answering
 * - Shows linked procedure attribution pill if question is from a linked procedure
 * - Evaluates against admin-configured passing answers threshold (e.g. 4 of 6)
 * - On pass: records completion, unlocks next chapter, and offers direct navigation
 * - On fail: requires retrying or reviewing without giving away the correct answers
 * - If already passed (isCompleted): informs the employee that the quiz was completed,
 *   allows reviewing questions without re-attempting or re-submitting to the backend.
 */
export function ChapterQuizView({
  courseId,
  chapterId,
  quizId,
  courseTitle,
  chapterNumber,
  totalChapters = 3,
  locale,
  questions,
  minCorrectAnswers,
  basePath,
  backHref,
  sidebarOffsetPx = 0,
  isCompleted = false,
  isAdmin = false,
  employee,
}: ChapterQuizViewProps): React.ReactElement {
  const router = useRouter();
  const { navigate: navigateWithLock } = usePendingNav();
  const queryClient = useQueryClient();
  const t = useTranslations("employee.training");
  const isEs = locale === "es";
  const effectiveBasePath =
    basePath ?? `/${locale}/employee/training/${courseId}`;
  const leaveHref = backHref ?? `${effectiveBasePath}?chapter=${chapterNumber}`;

  const isAdministrator =
    isAdmin ||
    Boolean(
      basePath?.includes("/admin/") ||
      employee?.role === "admin" ||
      employee?.role === "super_admin",
    );
  const canBypassCopyProtection =
    employee?.role === "admin" || employee?.role === "super_admin";

  const totalQuestions = questions.length || 1;
  const passingRequirement =
    minCorrectAnswers &&
    minCorrectAnswers > 0 &&
    minCorrectAnswers <= totalQuestions
      ? minCorrectAnswers
      : Math.max(1, Math.ceil(totalQuestions * 0.7));

  // Current question index & recorded answers: { [questionIndex]: selectedChoiceId }
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<number, string>>({});
  const [sequenceAnswers, setSequenceAnswers] = React.useState<
    Record<number, string[]>
  >({});
  const [touchedSequence, setTouchedSequence] = React.useState<
    Record<number, boolean>
  >({});
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [score, setScore] = React.useState(0);
  const [hasPassed, setHasPassed] = React.useState(false);
  const [submissionError, setSubmissionError] = React.useState(false);

  // Local draft: persisted per browser session so "Your answers are saved" in
  // the leave dialog is truthful. This is UI state only; scoring still runs
  // through the existing batch-check API on submit.
  const draftKey = React.useMemo(() => {
    if (isCompleted) return null;
    const owner = employee?.id ?? "me";
    return `lms:quiz-draft:${owner}:${courseId}:${chapterId ?? quizId ?? chapterNumber}`;
  }, [chapterId, chapterNumber, courseId, employee?.id, isCompleted, quizId]);
  const [draftHydrated, setDraftHydrated] = React.useState(false);
  const [draftCanSave, setDraftCanSave] = React.useState(true);
  const [showSaved, setShowSaved] = React.useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = React.useState(false);
  const savedTimerRef = React.useRef<number | null>(null);
  const hydratedDraftKeyRef = React.useRef<string | null>(null);
  const leaveAllowedRef = React.useRef(false);
  const liveStateRef = React.useRef({ currentIndex: 0, isSubmitting: false });

  liveStateRef.current = { currentIndex, isSubmitting };

  const flashSaved = React.useCallback(() => {
    setShowSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setShowSaved(false);
      savedTimerRef.current = null;
    }, 1600);
  }, []);

  React.useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  // Initialize sequence questions with shuffled items on mount
  React.useEffect(() => {
    const initial: Record<number, string[]> = {};
    questions.forEach((q, idx) => {
      if (
        q.type === "sequence" &&
        q.sequenceItems &&
        q.sequenceItems.length > 0
      ) {
        initial[idx] = shuffleSequence(q.sequenceItems);
      }
    });
    setSequenceAnswers(initial);
  }, [questions]);

  // Restore a saved attempt once per draft key (after hydration).
  React.useEffect(() => {
    if (hydratedDraftKeyRef.current === draftKey) return;
    hydratedDraftKeyRef.current = draftKey;

    if (!draftKey) {
      setDraftHydrated(true);
      return;
    }

    try {
      const raw = window.sessionStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          answers?: Record<string, string>;
          sequenceAnswers?: Record<string, string[]>;
          currentIndex?: number;
        };

        const restoredAnswers: Record<number, string> = {};
        if (parsed.answers && typeof parsed.answers === "object") {
          for (const [key, value] of Object.entries(parsed.answers)) {
            const idx = Number(key);
            const validChoice =
              Number.isInteger(idx) &&
              idx >= 0 &&
              idx < questions.length &&
              typeof value === "string" &&
              questions[idx]?.choices?.some((choice) => choice.id === value);
            if (validChoice) restoredAnswers[idx] = value;
          }
        }

        const restoredSequence: Record<number, string[]> = {};
        questions.forEach((q, idx) => {
          if (q.type !== "sequence") return;
          const itemIds = (q.sequenceItems ?? []).map((item) => item.id);
          const saved = parsed.sequenceAnswers?.[String(idx)];
          const validSaved =
            Array.isArray(saved) &&
            saved.length === itemIds.length &&
            itemIds.every((id) => saved.includes(id));
          if (validSaved) {
            restoredSequence[idx] = saved.map(String);
          } else if (q.sequenceItems && q.sequenceItems.length > 0) {
            restoredSequence[idx] = shuffleSequence(q.sequenceItems);
          }
        });

        setAnswers(restoredAnswers);
        if (Object.keys(restoredSequence).length > 0) {
          setSequenceAnswers(restoredSequence);
        }
        if (
          typeof parsed.currentIndex === "number" &&
          Number.isInteger(parsed.currentIndex)
        ) {
          setCurrentIndex(
            Math.min(
              Math.max(parsed.currentIndex, 0),
              Math.max(questions.length - 1, 0),
            ),
          );
        }
      }
    } catch {
      setDraftCanSave(false);
    }
    setDraftHydrated(true);
  }, [draftKey, questions]);

  // Persist the local draft after every selection / reorder / question move.
  React.useEffect(() => {
    if (!draftHydrated || !draftKey) return;
    try {
      window.sessionStorage.setItem(
        draftKey,
        JSON.stringify({ answers, sequenceAnswers, currentIndex }),
      );
      setDraftCanSave(true);
    } catch {
      setDraftCanSave(false);
    }
  }, [answers, currentIndex, draftHydrated, draftKey, sequenceAnswers]);

  const currentQuestion = questions[currentIndex] || questions[0];

  const rawPrompt =
    (currentQuestion as any)?.prompt ??
    (currentQuestion as any)?.question ??
    (currentQuestion as any)?.title;

  const questionPrompt =
    typeof rawPrompt === "string"
      ? rawPrompt
      : isEs
        ? rawPrompt?.es || rawPrompt?.en || ""
        : rawPrompt?.en || rawPrompt?.es || "";

  const choices = currentQuestion?.choices ?? [];
  const selectedChoiceId = answers[currentIndex] ?? null;

  const handleSelectOption = (choiceId: string): void => {
    if (isSubmitting || isCompleted) return;
    setAnswers((prev) => ({
      ...prev,
      [currentIndex]: choiceId,
    }));
    flashSaved();
  };

  const handleSequenceChange = (newOrder: string[]): void => {
    if (isSubmitting || isCompleted) return;
    setSequenceAnswers((prev) => ({
      ...prev,
      [currentIndex]: newOrder,
    }));
    setTouchedSequence((prev) => ({
      ...prev,
      [currentIndex]: true,
    }));
    flashSaved();
  };

  const isQuestionAnswered = (index: number): boolean => {
    const question = questions[index];
    if (!question) return false;
    return question.type === "sequence"
      ? Boolean(sequenceAnswers[index]?.length)
      : Boolean(answers[index]);
  };

  const handleNext = (): void => {
    if (isSubmitting) return;
    if (currentIndex + 1 >= totalQuestions) return;
    // Admin preview is read-only: let reviewers step through every question
    // without having to answer first (the correct option is pre-highlighted).
    if (!isAdmin && !isCompleted && !isQuestionAnswered(currentIndex)) return;
    if (questions[currentIndex]?.type === "sequence") {
      setTouchedSequence((prev) => ({ ...prev, [currentIndex]: true }));
    }
    setCurrentIndex((i) => i + 1);
  };

  const handlePrev = (): void => {
    if (isSubmitting) return;
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  };

  const handleBackClick = (): void => {
    if (isSubmitting) return;
    if (currentIndex > 0) {
      setCurrentIndex((i) => Math.max(0, i - 1));
      return;
    }
    // Reviewing an already-passed quiz: nothing to lose, so leave directly.
    if (isCompleted) {
      navigateWithLock(leaveHref);
      return;
    }
    setLeaveConfirmOpen(true);
  };

  const handleStayInQuiz = (): void => {
    setLeaveConfirmOpen(false);
  };

  const handleLeaveQuiz = (): void => {
    leaveAllowedRef.current = true;
    setLeaveConfirmOpen(false);
    // Locked navigation: the chapter skeleton shows at once instead of the
    // quiz sitting frozen while the server renders the chapter.
    navigateWithLock(leaveHref);
  };

  // Browser / phone back behaves like the quiz back button: step back one
  // question while possible, and ask for confirmation at question 1.
  React.useEffect(() => {
    if (typeof window === "undefined" || isCompleted || isSubmitted) return;

    const pushGuard = (): void => {
      try {
        const currentState = window.history.state;
        window.history.pushState(
          {
            ...(currentState && typeof currentState === "object"
              ? currentState
              : {}),
            __lmsQuizGuard: true,
          },
          "",
          window.location.href,
        );
      } catch {
        // History may be unavailable in embedded/private contexts.
      }
    };

    pushGuard();

    const onPopState = (): void => {
      if (leaveAllowedRef.current) return;
      if (liveStateRef.current.isSubmitting) {
        pushGuard();
        return;
      }
      if (liveStateRef.current.currentIndex > 0) {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else {
        setLeaveConfirmOpen(true);
      }
      pushGuard();
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [isCompleted, isSubmitted]);

  const handleSubmit = async (): Promise<void> => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmissionError(false);

    try {
      // Prepare all question answers for 1 single batch check call
      const batchAnswers = questions.map((q, idx) => ({
        questionId: q.id,
        sequenceOrder:
          q.type === "sequence"
            ? sequenceAnswers[idx] || (q.sequenceItems || []).map((s) => s.id)
            : undefined,
        choiceId: q.type !== "sequence" ? answers[idx] : undefined,
      }));

      const targetQuizId =
        quizId ||
        (questions[0] as any)?.quizId ||
        (questions[0] as any)?.sourceProcedureId;

      let calculatedScore = 0;

      if (targetQuizId) {
        try {
          const batchRes = await checkQuizBatchAnswersApi(
            targetQuizId,
            batchAnswers,
          );
          calculatedScore = batchRes.score;
        } catch {
          setSubmissionError(true);
          toast.error(
            isEs
              ? "No se pudieron verificar las respuestas. Inténtalo de nuevo."
              : "Could not check your answers. Please retry.",
          );
          return;
        }
      } else {
        calculatedScore = questions.filter((q, idx) => {
          if (q.type === "sequence") {
            const userOrder = sequenceAnswers[idx] || [];
            const correctOrder = (q.sequenceItems || []).map((item) => item.id);
            return (
              userOrder.length === correctOrder.length &&
              userOrder.length > 0 &&
              userOrder.every((id, i) => id === correctOrder[i])
            );
          }
          return Boolean(answers[idx] && answers[idx] === q.correctChoiceId);
        }).length;
      }

      const passed = calculatedScore >= passingRequirement;

      // Only record completion on backend if chapter is not already completed!
      if (passed && !isCompleted) {
        if (chapterId) {
          try {
            await completeMyTrainingChapter(courseId, chapterId);
            await queryClient.invalidateQueries({
              queryKey: MY_TRAINING_QUERY_KEY,
            });
            router.refresh();
          } catch (err: unknown) {
            const apiMsg =
              err instanceof ApiException
                ? err.message
                : (err as any)?.response?.data?.message ||
                  (err as any)?.message;
            const fallbackMsg = isEs
              ? "No se pudo guardar tu progreso. Inténtalo de nuevo."
              : "Could not save your progress. Please try again.";
            const finalMsg = apiMsg || fallbackMsg;
            toast.error(finalMsg);
            setSubmissionError(true);
            return;
          }
        } else {
          const msg = isEs
            ? "ID del capítulo no encontrado"
            : "Chapter ID not found";
          toast.error(msg);
          setSubmissionError(true);
          return;
        }
      }

      setScore(calculatedScore);
      setHasPassed(passed);
      setIsSubmitted(true);
      setShowSaved(false);
      if (draftKey) {
        try {
          window.sessionStorage.removeItem(draftKey);
        } catch {
          // Session storage is optional; scoring already succeeded.
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryQuiz = (): void => {
    leaveAllowedRef.current = false;
    if (draftKey) {
      try {
        window.sessionStorage.removeItem(draftKey);
      } catch {
        // Ignore storage cleanup failures on retry.
      }
    }
    setAnswers({});
    const reshuffled: Record<number, string[]> = {};
    questions.forEach((q, idx) => {
      if (
        q.type === "sequence" &&
        q.sequenceItems &&
        q.sequenceItems.length > 0
      ) {
        reshuffled[idx] = shuffleSequence(q.sequenceItems);
      }
    });
    setSequenceAnswers(reshuffled);
    setCurrentIndex(0);
    setIsSubmitted(false);
    setScore(0);
    setHasPassed(false);
    setSubmissionError(false);
    setLeaveConfirmOpen(false);
    setShowSaved(false);
  };

  // ---------------------------------------------------------------------------
  // RESULT SCREEN (PASSED OR FAILED)
  // ---------------------------------------------------------------------------
  if (isSubmitted) {
    if (hasPassed) {
      return (
        <ChapterQuizPassedScreen
          score={score}
          totalQuestions={totalQuestions}
          passingRequirement={passingRequirement}
          chapterNumber={chapterNumber}
          totalChapters={totalChapters}
          isEs={isEs}
          effectiveBasePath={effectiveBasePath}
          backHref={backHref}
          sidebarOffsetPx={sidebarOffsetPx}
        />
      );
    }

    return (
      <ChapterQuizFailedScreen
        score={score}
        totalQuestions={totalQuestions}
        passingRequirement={passingRequirement}
        chapterNumber={chapterNumber}
        isEs={isEs}
        effectiveBasePath={effectiveBasePath}
        sidebarOffsetPx={sidebarOffsetPx}
        onRetry={handleRetryQuiz}
      />
    );
  }

  // ---------------------------------------------------------------------------
  // ACTIVE QUIZ RUNNER (DOES NOT REVEAL ANSWERS WHILE ANSWERING)
  // ---------------------------------------------------------------------------
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const isCurrentAnswered = Boolean(selectedChoiceId);

  return (
    <ContentProtection
      employeeName=""
      locale={locale}
      enabled={!canBypassCopyProtection}
      isAdmin={canBypassCopyProtection}
      enableCopyProtection={!canBypassCopyProtection}
      enablePrintProtection={!canBypassCopyProtection}
    >
      <div className="relative min-h-screen bg-[var(--color-bg)]">
        <main
          className="mx-auto w-full max-w-doc space-y-5 px-4 pt-5 sm:px-6 sm:pt-6"
          style={{ paddingBottom: "120px" }}
        >
          {submissionError ? (
            <p
              role="alert"
              className="rounded-[var(--radius-md)] border border-[var(--color-bad)]/20 bg-[var(--color-bad-tint)] p-3 text-sm text-[var(--color-bad)]"
            >
              {isEs
                ? "No se pudo guardar tu progreso. Inténtalo de nuevo."
                : "Could not save your progress. Please try again."}
            </p>
          ) : null}

          {/* Top Back Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBackClick}
              disabled={isSubmitting}
              className="inline-flex min-h-tap items-center gap-2 text-sm font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)] transition-colors active:translate-x-[-2px] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LuChevronLeft className="text-lg" aria-hidden="true" />
              <span>
                {isEs
                  ? `Capítulo ${chapterNumber} · Pregunta ${currentIndex + 1} de ${totalQuestions}`
                  : `Chapter ${chapterNumber} · Question ${currentIndex + 1} of ${totalQuestions}`}
              </span>
            </button>

            {/* Right-hand cluster: inline "Saved" indicator + status pill. */}
            <div className="flex items-center gap-2">
              {showSaved && (
                <span
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-ok)] animate-in fade-in-80 duration-200"
                >
                  <LuCheck
                    className="w-3.5 h-3.5 stroke-[3]"
                    aria-hidden="true"
                  />
                  <span>{isEs ? "Guardado" : "Saved"}</span>
                </span>
              )}

              {/* Status pill: Admin preview vs Passed vs Passing requirement */}
              {isAdmin ? (
                <span className="inline-flex items-center gap-2 text-xs font-semibold rounded-[var(--radius-sm)] bg-[var(--color-wash)] border border-[var(--color-line-2)] text-[var(--color-ink-2)] px-3 py-1 shadow-2xs">
                  <LuEye className="w-4 h-4 text-[var(--color-ink-2)]" />
                  <span>
                    {isEs ? "Vista previa de preguntas" : "Questions preview"}
                  </span>
                </span>
              ) : isCompleted ? (
                <span className="inline-flex items-center gap-2 text-xs font-bold rounded-[var(--radius-sm)] bg-[var(--color-ok-tint)] text-[var(--color-ok)] border border-[var(--color-ok-tint-2)] px-3 py-1 shadow-2xs">
                  <LuCheck className="w-4 h-4 stroke-[3]" />
                  <span>{isEs ? "Aprobado" : "Passed"}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 text-xs font-semibold rounded-[var(--radius-sm)] bg-[var(--color-surface)] border border-[var(--color-line-2)] text-[var(--color-ink-2)] px-3 py-1 shadow-2xs">
                  <LuTarget className="w-4 h-4 text-[var(--color-brand-600)] shrink-0" />
                  <span className="leading-none">
                    {isEs
                      ? `${passingRequirement} de ${totalQuestions} para aprobar`
                      : `${passingRequirement} of ${totalQuestions} to pass`}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Already Passed Banner */}
          {isCompleted && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-ok-tint-2)] bg-[var(--color-ok-tint)] p-4 text-[var(--color-ok)] shadow-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-ok)] text-white shadow-xs">
                  <LuCheck className="h-5 w-5 stroke-[3]" />
                </div>
                <div>
                  <div className="text-sm font-bold">
                    {isEs ? "Cuestionario completado" : "Quiz completed"}
                  </div>
                  <p className="text-xs text-[var(--color-ok)]/85">
                    {isEs
                      ? "Ya has aprobado este cuestionario. Puedes repasar las preguntas; no es necesario volver a enviarlo."
                      : "You've already passed this quiz. You can review questions; no need to reattempt."}
                  </p>
                </div>
              </div>
              {chapterNumber < totalChapters ? (
                <button
                  type="button"
                  onClick={() => {
                    router.push(
                      `${effectiveBasePath}?chapter=${chapterNumber + 1}`,
                    );
                    router.refresh();
                  }}
                  className="hidden sm:inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--color-ok)] hover:bg-[var(--color-ok-700)] text-white px-4 py-2 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <span>
                    {isEs
                      ? `Capítulo ${chapterNumber + 1}`
                      : `Chapter ${chapterNumber + 1}`}
                  </span>
                  <LuArrowRight className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          )}

          {/* Multi-question Segmented Progress Bar (only shown when there are 2 or more questions) */}
          {totalQuestions > 1 ? (
            <div
              role="progressbar"
              aria-label={`Question ${currentIndex + 1} of ${totalQuestions}`}
              aria-valuenow={currentIndex + 1}
              aria-valuemin={1}
              aria-valuemax={totalQuestions}
              className="flex items-center gap-2 pt-1 pb-1"
            >
              {Array.from({ length: totalQuestions }).map((_, i) => {
                const answered =
                  questions[i]?.type === "sequence"
                    ? Boolean(touchedSequence[i])
                    : Boolean(answers[i]);
                const isCurrent = i === currentIndex;

                return (
                  <button
                    type="button"
                    key={i}
                    onClick={() => setCurrentIndex(i)}
                    aria-label={`Go to question ${i + 1}`}
                    className={`h-2 flex-1 rounded-full transition-all duration-300 cursor-pointer border-0 p-0 ${
                      isCurrent
                        ? "bg-[var(--color-brand-600)]"
                        : answered
                          ? "bg-[var(--color-brand-600)]/75"
                          : "bg-[var(--color-line-2)] dark:bg-[var(--color-panel-2)] hover:bg-[var(--color-line-hover)]"
                    }`}
                  />
                );
              })}
            </div>
          ) : null}

          {/* Question Eyebrow & Prompt */}
          <div
            className={`space-y-3 ${totalQuestions > 1 ? "pt-2" : "pt-4 sm:pt-6"}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-[family-name:var(--font-display)] text-xs font-bold uppercase tracking-wider text-[var(--color-brand-600)]">
                {t("eyebrowCheckUnderstanding")}
              </span>

              {/* If question originates from a linked procedure */}
              {((currentQuestion as { procedureTitle?: string })
                .procedureTitle ||
                currentQuestion.sourceProcedureTitle) && (
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-ink-2)] bg-[var(--color-panel-2)] px-3 py-1 rounded-full">
                  <LuBookOpen className="text-xs shrink-0" />
                  <span className="truncate max-w-[200px]">
                    {(currentQuestion as { procedureTitle?: string })
                      .procedureTitle || currentQuestion.sourceProcedureTitle}
                  </span>
                </span>
              )}
            </div>

            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--color-ink)] sm:text-2xl leading-snug">
              {questionPrompt}
            </h2>
          </div>

          {/* Question Body: Sequence vs Multiple Choice */}
          {currentQuestion.type === "sequence" ? (
            <div className="space-y-3 pt-2">
              <p className="text-xs font-semibold text-[var(--color-ink-2)]">
                {t("sequenceInstructions") ||
                  "Drag or use the arrows to arrange these steps in the correct order:"}
              </p>
              <SequenceSortableList
                items={currentQuestion.sequenceItems || []}
                orderedIds={
                  isCompleted
                    ? (currentQuestion.sequenceItems || []).map(
                        (item) => item.id,
                      )
                    : sequenceAnswers[currentIndex] ||
                      (currentQuestion.sequenceItems || []).map(
                        (item) => item.id,
                      )
                }
                onChange={handleSequenceChange}
                locale={locale}
                disabled={isCompleted}
                isReview={isCompleted}
                correctIds={(currentQuestion.sequenceItems || []).map(
                  (item) => item.id,
                )}
              />
            </div>
          ) : (
            /* Answer Choices List (Multiple Choice) */
            <fieldset
              className="space-y-3 pt-2"
              aria-label={t("questionOfN", {
                current: currentIndex + 1,
                total: totalQuestions,
              })}
            >
              <legend className="sr-only">{questionPrompt}</legend>

              {choices.map((choice, cIdx) => {
                const isSelected = selectedChoiceId === choice.id;
                const isCorrect =
                  isAdmin && choice.id === currentQuestion.correctChoiceId;
                const letter = String.fromCharCode(65 + cIdx); // A, B, C, D...

                const rawText =
                  (choice as any)?.text ??
                  (choice as any)?.label ??
                  (choice as any)?.title;
                const choiceLabel =
                  typeof rawText === "string"
                    ? rawText
                    : isEs
                      ? rawText?.es || rawText?.en || ""
                      : rawText?.en || rawText?.es || "";

                return (
                  <label
                    key={choice.id || cIdx}
                    onClick={() => handleSelectOption(choice.id)}
                    style={{ gap: "12px", padding: "12px 16px" }}
                    className={`group flex items-center rounded-2xl transition-all duration-[var(--dur)] ease-[var(--ease)] cursor-pointer select-none ${
                      isCorrect
                        ? "border-2 border-[var(--color-ok)] bg-[var(--color-ok-tint)] text-[var(--color-ink)] shadow-xs"
                        : isSelected
                          ? "border-2 border-[var(--color-brand-600)] bg-[var(--color-brand-tint-2)]/30 shadow-xs"
                          : "border border-[var(--color-line-2)] bg-[var(--color-surface)] hover:border-[var(--color-line)] hover:shadow-xs"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`quiz-choice-${currentIndex}`}
                      checked={isSelected}
                      onChange={() => handleSelectOption(choice.id)}
                      className="sr-only"
                    />

                    {/* Option letter chip */}
                    <span
                      aria-hidden="true"
                      style={{ marginRight: "12px" }}
                      className={`flex w-8 h-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                        isCorrect
                          ? "bg-[var(--color-ok)] text-white shadow-xs"
                          : isSelected
                            ? "bg-[var(--color-brand-600)] text-white shadow-xs"
                            : "bg-[var(--color-panel-2)] text-[var(--color-ink-2)] group-hover:bg-[var(--color-panel)]"
                      }`}
                    >
                      {letter}
                    </span>

                    {/* Label text */}
                    <span
                      className={`text-sm leading-snug flex-1 ${
                        isCorrect
                          ? "font-semibold text-[var(--color-ink)]"
                          : isSelected
                            ? "font-bold text-[var(--color-ink)]"
                            : "font-medium text-[var(--color-ink)]"
                      }`}
                    >
                      {choiceLabel}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}
        </main>

        {/* Sticky Bottom Navigation Footer */}
        <ChapterQuizFooterNav
          isEs={isEs}
          isAdmin={isAdmin}
          isCompleted={isCompleted}
          currentIndex={currentIndex}
          totalQuestions={totalQuestions}
          chapterNumber={chapterNumber}
          totalChapters={totalChapters}
          isCurrentAnswered={
            currentQuestion?.type === "sequence"
              ? Boolean(
                  sequenceAnswers[currentIndex] &&
                  sequenceAnswers[currentIndex].length > 0,
                )
              : Boolean(answers[currentIndex])
          }
          isSubmitting={isSubmitting}
          sidebarOffsetPx={sidebarOffsetPx}
          effectiveBasePath={effectiveBasePath}
          backHref={backHref}
          onPrev={handlePrev}
          onNext={handleNext}
          onSubmit={handleSubmit}
        />

        {/* "Saved" indicator is rendered inline in the top header above,
            next to the pass-requirement pill (less visually noisy than a
            floating center pill competing with the sticky CTA). */}

        {/* Leave quiz confirmation: staying is the main (orange) action and
            gets focus first; leaving is the plain one below it. Full-width,
            48px pills so both are easy to hit on a phone. */}
        <Modal
          open={leaveConfirmOpen}
          onClose={handleStayInQuiz}
          title={isEs ? "¿Salir del cuestionario?" : "Leave this quiz?"}
          size="md"
          placement="bottom"
          unblurred
          overlayClassName={sidebarOffsetPx > 0 ? "lg:pl-[280px]" : undefined}
        >
          <div className="space-y-5 p-6">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">
                {isEs ? "¿Salir del cuestionario?" : "Leave this quiz?"}
              </h2>
              <p className="text-base text-[var(--color-ink-2)]">
                {isEs
                  ? "Tus respuestas se han guardado. Puedes continuar donde lo dejaste."
                  : "Your answers are saved. You can resume where you left off."}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={handleStayInQuiz}
              >
                {isEs ? "Quedarme en el cuestionario" : "Stay in quiz"}
              </Button>
              <Button
                variant="neutral"
                size="lg"
                className="w-full"
                onClick={handleLeaveQuiz}
              >
                {isEs ? "Salir" : "Leave"}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </ContentProtection>
  );
}
