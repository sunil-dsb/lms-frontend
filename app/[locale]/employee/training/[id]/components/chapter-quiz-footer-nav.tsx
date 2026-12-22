"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import {
  LuChevronLeft,
  LuChevronRight,
  LuCheck,
  LuArrowRight,
  LuLoader,
} from "react-icons/lu";
import { PendingNavButton, usePendingNav } from "../../components/pending-nav";

// Same look as the other primary CTAs in this footer. Navigation goes through
// PendingNavButton (client-side, locked, with a loading label) instead of a
// plain <a href>, which caused a full page reload.
const PRIMARY_LINK_CLASS =
  "flex-1 flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[var(--color-brand-600)] px-6 py-3 text-center font-[family-name:var(--font-ui)] text-base font-semibold text-white shadow-lg transition-all duration-[var(--dur)] ease-[var(--ease)] hover:bg-[var(--color-brand-700)] active:scale-[0.99]";

interface ChapterQuizFooterNavProps {
  isEs: boolean;
  isAdmin: boolean;
  isCompleted: boolean;
  currentIndex: number;
  totalQuestions: number;
  chapterNumber: number;
  totalChapters: number;
  isCurrentAnswered: boolean;
  isSubmitting: boolean;
  sidebarOffsetPx?: number;
  effectiveBasePath: string;
  backHref?: string;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

export function ChapterQuizFooterNav({
  isEs,
  isAdmin,
  isCompleted,
  currentIndex,
  totalQuestions,
  chapterNumber,
  totalChapters,
  isCurrentAnswered,
  isSubmitting,
  sidebarOffsetPx = 0,
  effectiveBasePath,
  backHref,
  onPrev,
  onNext,
  onSubmit,
}: ChapterQuizFooterNavProps) {
  const t = useTranslations("employee.training");
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const { isAnyPending } = usePendingNav();
  const isNavDisabled = isSubmitting || isAnyPending;
  // Review mode (quiz already passed) can always move forward.
  const canGoNext = (isCurrentAnswered || isCompleted) && !isNavDisabled;
  const openingLabel = isEs ? "Abriendo…" : "Opening…";
  const hasSidebar = sidebarOffsetPx > 0;

  return (
    <div
      className={cn(
        "fixed bottom-0 right-0 z-30 flex justify-center left-0",
        hasSidebar &&
          "border-t border-[var(--color-line)] bg-[var(--color-surface)]/95 backdrop-blur-sm lg:h-footbar lg:items-center lg:left-[280px]",
      )}
    >
      <div
        className={cn(
          "flex w-full max-w-doc items-center gap-3 px-4 sm:px-6",
          hasSidebar
            ? "pt-3 pb-[max(1rem,env(safe-area-inset-bottom,1rem))] lg:py-0"
            : "pt-4",
        )}
        style={
          hasSidebar
            ? undefined
            : {
                paddingBottom:
                  "max(1.5rem, env(safe-area-inset-bottom, 1.5rem))",
                background:
                  "linear-gradient(to top, var(--color-bg) 60%, color-mix(in srgb, var(--color-bg) 95%, transparent) 80%, transparent 100%)",
              }
        }
      >
        {/* Previous Question Button */}
        {currentIndex > 0 && (
          <button
            type="button"
            onClick={onPrev}
            disabled={isNavDisabled}
            className={`flex min-h-[50px] items-center justify-center gap-1 rounded-full border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4 py-3 text-center font-[family-name:var(--font-ui)] text-sm font-semibold text-[var(--color-ink)] transition-all ${
              isNavDisabled
                ? "opacity-70 cursor-not-allowed"
                : "hover:bg-[var(--color-panel)] active:scale-[0.99] cursor-pointer"
            }`}
          >
            <LuChevronLeft className="w-4 h-4" />
            <span>{isEs ? "Anterior" : "Previous"}</span>
          </button>
        )}

        {/* Next Question OR Action Button */}
        {isAdmin ? (
          !isLastQuestion ? (
            <button
              type="button"
              onClick={onNext}
              disabled={isSubmitting}
              className={`flex-1 flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[var(--color-brand-600)] px-6 py-3 text-center font-[family-name:var(--font-ui)] text-base font-semibold text-white transition-all ${
                isSubmitting
                  ? "opacity-80 cursor-not-allowed"
                  : "hover:bg-[var(--color-brand-700)] active:scale-[0.99] shadow-md cursor-pointer"
              }`}
            >
              <span>{isEs ? "Siguiente pregunta" : "Next question"}</span>
              <LuChevronRight className="w-4 h-4" />
            </button>
          ) : chapterNumber < totalChapters ? (
            <PendingNavButton
              href={`${effectiveBasePath}?chapter=${chapterNumber + 1}`}
              disabled={isSubmitting}
              spinnerPosition="left"
              pendingLabel={openingLabel}
              className={PRIMARY_LINK_CLASS}
            >
              <span>
                {isEs
                  ? `Continuar al Capítulo ${chapterNumber + 1}`
                  : `Continue to Chapter ${chapterNumber + 1}`}
              </span>
              <LuArrowRight className="w-5 h-5" />
            </PendingNavButton>
          ) : (
            <PendingNavButton
              href={backHref ?? effectiveBasePath}
              disabled={isSubmitting}
              spinnerPosition="left"
              pendingLabel={openingLabel}
              className={PRIMARY_LINK_CLASS}
            >
              <span>{isEs ? "Volver al curso" : "Back to course"}</span>
            </PendingNavButton>
          )
        ) : !isLastQuestion ? (
          <button
            type="button"
            onClick={onNext}
            disabled={!canGoNext}
            className={`flex-1 flex min-h-[50px] items-center justify-center gap-2 rounded-full px-6 py-3 text-center font-[family-name:var(--font-ui)] text-base font-semibold transition-all duration-[var(--dur)] ease-[var(--ease)] ${
              canGoNext
                ? "bg-[var(--color-brand-600)] text-white hover:bg-[var(--color-brand-700)] active:scale-[0.99] shadow-md cursor-pointer"
                : "bg-[var(--color-panel)] text-[var(--color-ink-3)] cursor-not-allowed"
            }`}
          >
            <span>{isEs ? "Siguiente pregunta" : "Next question"}</span>
            <LuChevronRight className="w-4 h-4" />
          </button>
        ) : isCompleted ? (
          <>
            {chapterNumber < totalChapters ? (
              <PendingNavButton
                href={`${effectiveBasePath}?chapter=${chapterNumber + 1}`}
                disabled={isSubmitting}
                spinnerPosition="left"
                pendingLabel={openingLabel}
                className={PRIMARY_LINK_CLASS}
              >
                <span>
                  {isEs
                    ? `Continuar al Capítulo ${chapterNumber + 1}`
                    : `Continue to Chapter ${chapterNumber + 1}`}
                </span>
                <LuArrowRight className="w-5 h-5" />
              </PendingNavButton>
            ) : (
              <PendingNavButton
                href={backHref ?? effectiveBasePath}
                disabled={isSubmitting}
                spinnerPosition="left"
                pendingLabel={openingLabel}
                className={PRIMARY_LINK_CLASS}
              >
                <span>{t("backToChapters")}</span>
              </PendingNavButton>
            )}

            {isCurrentAnswered && (
              <button
                type="button"
                onClick={onSubmit}
                disabled={isSubmitting || isNavDisabled}
                title={isEs ? "Revisar respuestas" : "Review score"}
                className={`flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4 py-3 text-center font-[family-name:var(--font-ui)] text-sm font-semibold text-[var(--color-ink)] transition-all ${
                  isSubmitting || isNavDisabled
                    ? "opacity-60 cursor-not-allowed"
                    : "hover:bg-[var(--color-panel)] active:scale-[0.99] cursor-pointer"
                }`}
              >
                {isSubmitting ? (
                  <LuLoader className="w-4 h-4 animate-spin" />
                ) : (
                  <LuCheck className="w-4 h-4 stroke-[2.5]" />
                )}
                <span>
                  {isSubmitting
                    ? isEs
                      ? "Calculando..."
                      : "Calculating..."
                    : isEs
                      ? "Verificar"
                      : "Score"}
                </span>
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!isCurrentAnswered || isSubmitting || isNavDisabled}
            className={`flex-1 flex min-h-[50px] items-center justify-center gap-2 rounded-full px-6 py-3 text-center font-[family-name:var(--font-ui)] text-base font-semibold transition-all duration-[var(--dur)] ease-[var(--ease)] ${
              isCurrentAnswered && !isSubmitting && !isNavDisabled
                ? "bg-[var(--color-brand-600)] text-white hover:bg-[var(--color-brand-700)] active:scale-[0.99] shadow-lg cursor-pointer"
                : isSubmitting || isNavDisabled
                  ? "bg-[var(--color-brand-600)] text-white opacity-80 cursor-wait shadow-lg"
                  : "bg-[var(--color-panel)] text-[var(--color-ink-3)] cursor-not-allowed"
            }`}
          >
            {isSubmitting ? (
              <>
                <LuLoader className="w-5 h-5 animate-spin" />
                <span>
                  {isEs ? "Verificando respuestas…" : "Checking answers…"}
                </span>
              </>
            ) : (
              <>
                <LuCheck className="w-5 h-5 stroke-[2.5]" />
                <span>
                  {isEs ? "Finalizar y calificar" : "Submit & check score"}
                </span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
