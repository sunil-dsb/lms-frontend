"use client";

import * as React from "react";
import { LuCheck, LuLoader, LuTriangleAlert } from "react-icons/lu";

interface AssignMainQuickCheckProps {
  isEs: boolean;
  isLoadingData: boolean;
  chapterCount: number;
  linkedSopsCount: number;
  hasQuiz: boolean;
  hasMissingQuizQuestions: boolean;
  missingChapterNumbers: number[];
  canManageCourses: boolean;
  isRedirecting: boolean;
  setIsRedirecting: (value: boolean) => void;
  courseId: string;
  locale: string;
  onStartRedirect?: () => void;
  onEditMissingChapter?: (chapterNumber: number) => void;
}

export function AssignMainQuickCheck({
  isEs,
  isLoadingData,
  chapterCount,
  linkedSopsCount,
  hasQuiz,
  hasMissingQuizQuestions,
  missingChapterNumbers,
  canManageCourses,
  isRedirecting,
  setIsRedirecting,
  courseId,
  locale,
  onStartRedirect,
  onEditMissingChapter,
}: AssignMainQuickCheckProps): React.ReactElement {
  return (
    <>
      <p className="text-sm font-semibold text-[var(--color-ink)]">
        {isEs ? "Revisión rápida" : "Quick check"}
      </p>

      {isLoadingData ? (
        <div className="space-y-3 py-1">
          <div className="flex items-center gap-3 text-sm text-[var(--color-ink-2)]">
            <LuLoader className="animate-spin text-sm text-[var(--color-brand-600)] shrink-0" />
            <span>
              {isEs
                ? "Verificando capítulos y preguntas..."
                : "Checking chapters & questions..."}
            </span>
          </div>
          <div className="h-4 w-44 rounded-md bg-[var(--color-wash)] animate-pulse" />
        </div>
      ) : (
        <>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-3 text-[var(--color-ink)]">
              <LuCheck
                aria-hidden="true"
                size={18}
                className="mr-1 shrink-0 text-[var(--color-ok)]"
                style={{ strokeWidth: 3 }}
              />
              <span>
                {chapterCount}{" "}
                {chapterCount === 1
                  ? isEs
                    ? "capítulo"
                    : "chapter"
                  : isEs
                    ? "capítulos"
                    : "chapters"}
                {linkedSopsCount > 0
                  ? `, ${linkedSopsCount} ${
                      linkedSopsCount === 1
                        ? isEs
                          ? "SOP vinculado"
                          : "procedure linked"
                        : isEs
                          ? "SOPs vinculados"
                          : "procedures linked"
                    }`
                  : ""}
              </span>
            </li>

            {hasQuiz && !hasMissingQuizQuestions && (
              <li className="flex items-center gap-3 text-[var(--color-ink)]">
                <LuCheck
                  aria-hidden="true"
                  size={18}
                  className="mr-1 shrink-0 text-[var(--color-ok)]"
                  style={{ strokeWidth: 3 }}
                />
                <span>
                  {chapterCount === 1
                    ? isEs
                      ? "Cuestionario incluido"
                      : "Quiz included"
                    : isEs
                      ? "Cuestionario de prueba incluido"
                      : "Chapters have a quiz"}
                </span>
              </li>
            )}
          </ul>

          {hasMissingQuizQuestions && (
            <div className="mt-2 rounded-2xl border border-[var(--color-warn-tint-2)] bg-[var(--color-warn-tint)] p-4 sm:p-5 space-y-1 shadow-xs">
              <div className="flex items-start gap-3">
                <LuTriangleAlert className="w-5 h-5 text-[var(--color-warn)] shrink-0 mt-0_5" />
                <div className="space-y-1 flex-1">
                  <h4 className="text-sm font-bold text-[var(--color-warn-ink)]">
                    {isEs
                      ? "Se requiere al menos una pregunta por capítulo"
                      : "At least one quiz question required per chapter"}
                  </h4>
                  <p className="text-xs text-[var(--color-warn-ink)] leading-relaxed">
                    {isEs
                      ? `No puedes asignar este curso porque ${
                          missingChapterNumbers.length === 1
                            ? `el capítulo ${missingChapterNumbers[0]} no tiene`
                            : `los capítulos ${missingChapterNumbers.join(", ")} no tienen`
                        } preguntas de cuestionario. Agrega al menos una pregunta por capítulo para poder verificar el progreso del empleado.`
                      : `Cannot assign course: ${
                          missingChapterNumbers.length === 1
                            ? `Chapter ${missingChapterNumbers[0]} does not have`
                            : `Chapters ${missingChapterNumbers.join(", ")} do not have`
                        } any quiz questions. Every chapter must have at least one question to track employee progress.`}
                  </p>
                </div>
              </div>
              {canManageCourses ? (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={isRedirecting}
                    onClick={() => {
                      setIsRedirecting(true);
                      if (onStartRedirect) {
                        onStartRedirect();
                      }
                      if (onEditMissingChapter) {
                        const targetNum = missingChapterNumbers[0] || 1;
                        onEditMissingChapter(targetNum);
                      } else {
                        const targetUrl = `/${locale}/admin/training/${courseId}/edit?chapter=${missingChapterNumbers[0] || 1}&tab=quiz`;
                        window.location.href = targetUrl;
                      }
                    }}
                    className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-brand-600)] hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isRedirecting && (
                      <LuLoader className="size-4 animate-spin" />
                    )}
                    <span>
                      {isEs
                        ? "Agregar preguntas de evaluación →"
                        : "Add quiz questions →"}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="pt-1">
                  <p className="text-xs italic text-[var(--color-warn-ink)]/80">
                    {isEs
                      ? "Comunícate con un administrador o gerente para agregar preguntas de cuestionario a este curso antes de asignarlo."
                      : "Contact an admin or manager to add quiz questions to this course before it can be assigned."}
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
