"use client";

import * as React from "react";
import Link from "next/link";
import {
  LuBookOpen,
  LuCheck,
  LuChevronRight,
  LuListChecks,
  LuLock,
  LuSparkles,
  LuUtensils,
  LuVideo,
} from "react-icons/lu";
import type { CourseChapter } from "@/lib/course-chapters-data";
import { ChapterStatusIndicator } from "./chapter-status-indicator";
import { usePendingNav } from "../../components/pending-nav";

interface CourseChapterItemProps {
  chapter: CourseChapter;
  locale: string;
  courseId: string;
  basePath?: string;
  /** An admin looking at the course: no progress, so no "Up next". */
  isPreview?: boolean;
  /** Inside the admin panel the badges are plain icon and text. */
  inAdmin?: boolean;
}

/**
 * Chapter Card Component:
 * - Left node: Green checkmark (Complete), Terracotta number (Active), Gray lock (Locked)
 * - Details column:
 *    - "CHAPTER N" uppercase tag + "Up next" pill on active
 *    - Bold chapter title
 *    - ChapterStatusIndicator (icon + status text, green on complete)
 * - Trailing chevron right for interactive cards
 * - Active card has terracotta border
 */
export function CourseChapterItem({
  chapter,
  locale,
  courseId,
  basePath,
  isPreview = false,
  inAdmin = false,
}: CourseChapterItemProps): React.ReactElement {
  const { isAnyPending, isPendingHref, navigate } = usePendingNav();
  const isEs = locale === "es";
  const badge = (pill: string): string =>
    inAdmin ? "inline-flex min-w-0 max-w-full items-center gap-1" : pill;
  const isComplete = chapter.status === "complete";
  const isActive = chapter.status === "active";
  const isLocked = chapter.status === "locked";
  // Shared pending state: this card is "pending" whenever ANY control is
  // navigating to the same destination URL (so pressing either this card or
  // the sticky "Start chapter N" CTA lights both up).
  const chapterHref = `${basePath ?? `/${locale}/employee/training/${courseId}`}?chapter=${chapter.number}`;
  const isPending = isPendingHref(chapterHref);
  const blocks = chapter.blocks ?? [];
  // Badges come from the chapter's own content only. The card no longer
  // fetches each linked procedure on mount: that fired a procedure + a
  // categories request per card before anything was clicked.
  const hasVideo =
    chapter.contentType === "video" ||
    blocks.some((block) => block.kind === "video");
  const hasChecklist =
    chapter.contentType === "checklist" ||
    blocks.some(
      (block) =>
        block.kind === "checklist" &&
        Array.isArray((block as any).items) &&
        (block as any).items.length > 0,
    );
  const hasRecipe = blocks.some(
    (block) => block.kind === "ingredients" || block.kind === "recipe",
  );

  const linkedProcedureLabel =
    chapter.linkedProceduresCount && chapter.linkedProceduresCount > 1
      ? `${chapter.linkedProceduresCount} ${
          isEs ? "procedimientos vinculados" : "linked procedures"
        }`
      : isEs
        ? "Procedimiento vinculado"
        : "Linked procedure";

  const content = (
    <div className="flex items-center justify-between gap-4">
      {/* Left indicator icon / badge */}
      <div className="shrink-0 flex items-center justify-center">
        {isComplete ? (
          <div
            aria-label="Completed"
            style={{
              width: "36px",
              height: "36px",
              minWidth: "36px",
              minHeight: "36px",
            }}
            className="flex items-center justify-center rounded-full bg-[var(--color-ok)] text-white shadow-xs"
          >
            <LuCheck
              className="text-lg text-white"
              strokeWidth={3}
              aria-hidden="true"
            />
          </div>
        ) : isActive ? (
          <div
            aria-label={`Chapter ${chapter.number}`}
            style={{
              width: "36px",
              height: "36px",
              minWidth: "36px",
              minHeight: "36px",
            }}
            className="flex items-center justify-center rounded-full bg-[var(--color-brand-600)] text-white font-bold text-sm shadow-xs"
          >
            <span className="text-white text-sm font-bold">
              {chapter.number}
            </span>
          </div>
        ) : (
          <div
            aria-label="Locked"
            style={{
              width: "36px",
              height: "36px",
              minWidth: "36px",
              minHeight: "36px",
            }}
            className="flex items-center justify-center rounded-full bg-[var(--color-panel-2)] text-[var(--color-ink-3)] border border-[var(--color-line-2)]"
          >
            <LuLock
              className="text-base text-[var(--color-ink-3)]"
              aria-hidden="true"
            />
          </div>
        )}
      </div>

      {/* Chapter Details: CHAPTER N, Title & Subtitle with Icon */}
      <div className="min-w-0 flex-1">
        {/* Uppercase CHAPTER N line + Up next badge */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="whitespace-nowrap shrink-0 text-xs font-medium tracking-wider uppercase text-[var(--color-ink-3)]">
            {isEs ? `CAPÍTULO ${chapter.number}` : `CHAPTER ${chapter.number}`}
          </span>

          {isActive && !isPreview && (
            <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md bg-[var(--color-brand-tint)] px-2 py-0_5 text-xs font-medium text-[var(--color-brand-700)] select-none">
              {isEs ? "Siguiente" : "Up next"}
            </span>
          )}
        </div>

        {/* Chapter Title */}
        <h2
          className={`mt-1 text-sm font-medium leading-snug ${
            isLocked ? "text-[var(--color-ink-2)]" : "text-[var(--color-ink)]"
          }`}
        >
          {chapter.title}
        </h2>

        {/* Subtext with Icon & Green Color via Reusable Component */}
        {!isComplete && (
          <ChapterStatusIndicator
            status={chapter.status}
            contentType={chapter.contentType}
            subtitle={chapter.subtitle}
            showCheck={inAdmin}
            className="mt-1"
          />
        )}

        {/* Chapter Metadata: Procedure, Video, Checklist, Recipe & Quiz — one
            badge chrome for all (same padding, radius, border), differing only
            in icon accent, so the row reads as a set rather than a grab bag. */}
        <div
          className={`mt-2 flex flex-wrap items-center gap-y-1 text-xs text-[var(--color-ink-2)] ${inAdmin ? "gap-x-4" : "gap-x-2"}`}
        >
          {!isComplete && chapter.hasProcedure && (
            <span
              className={badge(
                "inline-flex min-w-0 max-w-full items-center gap-2 rounded-lg border border-[var(--color-line-2)] bg-[var(--color-wash)] px-3 py-[5px] font-medium text-[var(--color-ink-2)] shadow-2xs",
              )}
            >
              <LuBookOpen className="h-4 w-4 shrink-0" />
              <span className="truncate" title={linkedProcedureLabel}>
                {linkedProcedureLabel}
              </span>
            </span>
          )}
          {hasVideo && (
            <span
              className={badge(
                "inline-flex shrink-0 items-center gap-2 rounded-lg border border-[var(--color-line-2)] bg-[var(--color-panel)] px-3 py-1 font-medium text-[var(--color-ink-2)] shadow-e1",
              )}
            >
              <LuVideo className="h-4 w-4 shrink-0" />
              <span>Video</span>
            </span>
          )}
          {!isComplete && hasChecklist && (
            <span
              className={badge(
                "inline-flex shrink-0 items-center gap-2 rounded-lg border border-[var(--color-line-2)] bg-[var(--color-wash)] px-3 py-[5px] font-medium text-[var(--color-ink-2)] shadow-2xs",
              )}
            >
              <LuListChecks
                className={`h-4 w-4 shrink-0 ${inAdmin ? "" : "text-[var(--color-ok)]"}`}
              />
              <span>{isEs ? "Lista de verificación" : "Checklist"}</span>
            </span>
          )}
          {hasRecipe && (
            <span
              className={badge(
                "inline-flex shrink-0 items-center gap-2 rounded-lg border border-[var(--color-warn-tint-2)] bg-[var(--color-warn-tint)] px-3 py-1 font-medium text-[var(--color-warn-ink)] shadow-2xs",
              )}
            >
              <LuUtensils className="h-4 w-4 shrink-0" />
              <span>{isEs ? "Receta" : "Recipe"}</span>
            </span>
          )}
          {typeof chapter.quizQuestionsCount === "number" &&
          chapter.quizQuestionsCount > 0 ? (
            <span
              className={badge(
                "inline-flex min-w-0 max-w-full items-center gap-2 rounded-lg border border-[var(--color-line-2)] bg-[var(--color-wash)] px-3 py-[5px] font-medium text-[var(--color-ink-2)] shadow-2xs",
              )}
            >
              <LuSparkles
                className={`h-4 w-4 shrink-0 ${inAdmin ? "" : "text-[var(--color-warn)]"}`}
              />
              <span className="truncate">
                {isComplete ? (
                  isEs ? (
                    `Cuestionario ${chapter.quizQuestionsCount} de ${chapter.quizQuestionsCount}`
                  ) : (
                    `Quiz ${chapter.quizQuestionsCount} of ${chapter.quizQuestionsCount}`
                  )
                ) : (
                  <>
                    {chapter.quizQuestionsCount}{" "}
                    {chapter.quizQuestionsCount === 1
                      ? isEs
                        ? "pregunta de cuestionario"
                        : "quiz question"
                      : isEs
                        ? "preguntas de cuestionario"
                        : "quiz questions"}
                  </>
                )}
              </span>
            </span>
          ) : (
            <span className="text-xs text-[var(--color-ink-3)]">
              {isEs ? "Sin cuestionario" : "No quiz"}
            </span>
          )}
        </div>
      </div>

      {/* Trailing chevron or status glyph. No spinner here: when pressed,
          the sticky "Start chapter N" CTA carries the loading label — one
          loading indicator per screen, not two. */}
      <div className="shrink-0 flex items-center justify-center">
        {isComplete ? (
          <span className="inline-flex items-center rounded-full border border-[var(--color-line-2)] px-4 py-2  text-sm font-semibold text-[var(--color-ink)]">
            {isEs ? "Revisar" : "Review"}
          </span>
        ) : isActive ? (
          <LuChevronRight
            className="text-xl text-[var(--color-brand-600)]"
            aria-hidden="true"
          />
        ) : (
          <span className="w-5" />
        )}
      </div>
    </div>
  );

  // If locked, render non-navigable container
  if (isLocked) {
    return (
      <li
        id={`course-chapter-${chapter.id}`}
        className="list-none rounded-2xl"
        data-updated-course-chapter={chapter.isUpdated ? "true" : undefined}
      >
        <div
          aria-disabled="true"
          className="block rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-4 sm:p-5 opacity-75 select-none"
        >
          {content}
        </div>
      </li>
    );
  }

  // Active or Complete: clickable button with pending spinner.
  // Disabled whenever ANY nav is pending (not just this card's) so the user
  // can't fire a second navigation on top of one in flight.
  return (
    <li
      id={`course-chapter-${chapter.id}`}
      className="list-none rounded-2xl"
      data-updated-course-chapter={chapter.isUpdated ? "true" : undefined}
    >
      <button
        type="button"
        disabled={isAnyPending}
        aria-busy={isPending || undefined}
        onClick={() => navigate(chapterHref)}
        /* motion-safe:[transition-delay:150ms] waits 150ms before applying
           opacity — fast navigations never flash a dim. motion-reduce users
           get the change instantly without animation. While any navigation
           is pending every card stops reacting (pointer-events-none: no
           hover, no press) but only the pressed card dims. */
        style={{
          transitionProperty: "opacity, box-shadow, border-color, transform",
        }}
        className={`group block w-full text-left rounded-2xl p-4 sm:p-5 duration-150 ease-[var(--ease)] focus-visible:outline-3 focus-visible:outline-[var(--color-brand-600)] focus-visible:outline-offset-2 motion-reduce:transition-none active:translate-y-0 motion-safe:hover:-translate-y-0.5 ${
          isPending
            ? "pointer-events-none opacity-70 motion-safe:[transition-delay:150ms]"
            : isAnyPending
              ? "pointer-events-none"
              : "cursor-pointer"
        } ${
          isPreview
            ? "border border-[var(--color-line-2)] bg-[var(--color-surface)] hover:border-[var(--color-brand-600)] hover:shadow-xs"
            : isActive
              ? "border-2 border-[var(--color-brand-600)] bg-[var(--color-surface)] shadow-xs hover:shadow-sm "
              : isComplete
                ? "border border-[var(--color-ok)]/30 bg-[var(--color-surface)] hover:border-[var(--color-ok)]/60 hover:shadow-xs"
                : "border border-[var(--color-line-2)] bg-[var(--color-surface)] hover:border-[var(--color-line)] hover:shadow-xs"
        }`}
      >
        {content}
      </button>
    </li>
  );
}
