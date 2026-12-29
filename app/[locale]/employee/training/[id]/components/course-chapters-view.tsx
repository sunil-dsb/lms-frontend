"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LuSparkles, LuArrowDown, LuCheck, LuLoader } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import type { CourseChaptersViewData } from "@/lib/course-chapters-data";
import { CourseChaptersHeader } from "./course-chapters-header";
import { CourseChapterItem } from "./course-chapter-item";
import { StickyContinueButton } from "./sticky-continue-button";
import { ContentProtection } from "@/components/security/content-protection";
import { markMyTrainingCourseReviewed } from "@/services/courses/api";
import type { Employee } from "@/lib/types";

interface CourseChaptersViewProps {
  data: CourseChaptersViewData;
  locale: string;
  basePath?: string;
  backHref?: string;
  backLabel?: string;
  extraHeaderActions?: React.ReactNode;
  /** Sidebar width in px to offset the fixed sticky button (admin layout). Default 0. */
  sidebarOffsetPx?: number;
  showProgress?: boolean;
  isAdmin?: boolean;
  employee?: Employee;
}

/**
 * Course chapters overview screen matching the user's reference mockup (Image 2):
 * - Back link ("< Training")
 * - Course Title & Subtitle (No "Required" or "Everyone" tags)
 * - Metadata badges: [Due in 2 days] [â± About 8 min left]
 * - Brand terracotta Progress bar ("3 of 5 · 60%")
 * - Connected timeline of chapters with complete checkmark, active terracotta number, and locked states
 * - Fixed bottom CTA ("Continue chapter 4")
 */
export function CourseChaptersView({
  data,
  locale,
  basePath,
  backHref,
  backLabel,
  extraHeaderActions,
  sidebarOffsetPx = 0,
  showProgress = true,
  isAdmin,
  employee,
}: CourseChaptersViewProps): React.ReactElement {
  const t = useTranslations("employee.training");
  const router = useRouter();
  const [reviewSavedFor, setReviewSavedFor] = React.useState<string | null>(
    null,
  );
  const [savingReview, setSavingReview] = React.useState(false);
  const [reviewError, setReviewError] = React.useState(false);
  const isAdministrator =
    isAdmin ??
    Boolean(
      (basePath?.includes("/admin/") &&
        !basePath?.includes("/admin/my-training")) ||
      employee?.role === "admin" ||
      employee?.role === "super_admin",
    );
  const canBypassCopyProtection =
    employee?.role === "admin" || employee?.role === "super_admin";
  const {
    courseId,
    title,
    purpose,
    coverImage,
    progressPercent,
    chapters,
    nextChapterNumber,
    allComplete,
    dueAt,
    completedChaptersCount,
    totalChaptersCount,
    estimatedMinutesLeft,
  } = data;

  const [showFullSummary, setShowFullSummary] = React.useState(false);
  const effectiveBasePath =
    basePath ?? `/${locale}/employee/training/${courseId}`;
  const reviewKey = `${courseId}:${data.contentRevision ?? data.version ?? 1}`;
  const reviewSaved = reviewSavedFor === reviewKey;

  const hasPendingReview =
    !isAdministrator && data.hasUnreviewedChanges === true && !reviewSaved;
  const effectiveChapters = hasPendingReview
    ? chapters
    : chapters.map((chapter) => ({ ...chapter, isUpdated: false }));
  const updatedChapters = effectiveChapters.filter(
    (chapter) => chapter.isUpdated,
  );

  const effectiveCompletedCount = effectiveChapters.filter(
    (c) => c.status === "complete",
  ).length;
  const effectiveAllComplete =
    effectiveChapters.length > 0 &&
    effectiveCompletedCount === effectiveChapters.length;
  const effectiveProgressPercent =
    effectiveChapters.length > 0
      ? Math.round((effectiveCompletedCount / effectiveChapters.length) * 100)
      : progressPercent;
  const hasVersionUpdate = Boolean(
    data.version &&
    (data.completedVersion != null
      ? data.version > data.completedVersion
      : data.version > 1),
  );

  const nextActive = effectiveChapters.find((c) => c.status === "active");
  const effectiveNextNumber = effectiveAllComplete
    ? null
    : (nextActive?.number ?? nextChapterNumber);

  // Determine sticky button label and target href
  let ctaLabel: string;
  let ctaHref: string;
  // Loading label matches the action: "Starting…" only for a first start.
  let ctaIsStart = false;

  if (effectiveAllComplete) {
    ctaLabel = t("reviewCourse");
    ctaHref = `${effectiveBasePath}?chapter=1`;
  } else if (effectiveNextNumber) {
    if (effectiveProgressPercent > 0) {
      ctaLabel = t("continueChapterN", { n: effectiveNextNumber });
    } else {
      ctaLabel = t("startChapterN", { n: effectiveNextNumber });
      ctaIsStart = true;
    }
    ctaHref = `${effectiveBasePath}?chapter=${effectiveNextNumber}`;
  } else {
    ctaLabel = t("startChapterN", { n: 1 });
    ctaHref = `${effectiveBasePath}?chapter=1`;
    ctaIsStart = true;
  }
  const isEs = locale === "es";
  const ctaPendingLabel = ctaIsStart
    ? isEs
      ? "Iniciando…"
      : "Starting…"
    : isEs
      ? "Abriendo…"
      : "Opening…";

  return (
    <ContentProtection
      employeeName={employee?.name || ""}
      locale={locale}
      enabled={!canBypassCopyProtection}
      isAdmin={canBypassCopyProtection}
      enableCopyProtection={!canBypassCopyProtection}
      enablePrintProtection={!canBypassCopyProtection}
    >
      <div className="course-screen relative min-h-screen bg-[var(--color-bg)]">
        <main
          className="mx-auto w-full max-w-doc space-y-6 px-4 pt-5 sm:px-6 sm:pt-6"
          style={{ paddingBottom: "140px" }}
        >
          {/* Header with Title, Purpose, Badges (Due date, time left) & Progress */}
          <CourseChaptersHeader
            locale={locale}
            title={title}
            purpose={purpose}
            coverImage={coverImage}
            version={data.version}
            progressPercent={effectiveProgressPercent}
            completedChaptersCount={effectiveCompletedCount}
            totalChaptersCount={totalChaptersCount}
            dueAt={effectiveAllComplete ? undefined : dueAt}
            estimatedMinutesLeft={estimatedMinutesLeft}
            backLabel={backLabel ?? t("navTraining")}
            backHref={backHref}
            extraActions={extraHeaderActions}
            showProgress={showProgress}
            inAdmin={sidebarOffsetPx > 0}
          />

          {/* Course update notice and direct links to changed chapters. */}
          {hasPendingReview && (
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 text-xs shadow-xs">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 font-semibold text-sm text-[var(--color-ink)]">
                  <LuSparkles className="size-4 text-[var(--color-brand)] shrink-0" />
                  <span>
                    {hasVersionUpdate
                      ? locale === "es"
                        ? `Novedades de la versión v${data.version}`
                        : `What's new in v${data.version}`
                      : locale === "es"
                        ? "Actualizaciones y cambios recientes"
                        : "Recent Updates & Changes"}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={savingReview}
                  onClick={async () => {
                    setSavingReview(true);
                    setReviewError(false);
                    try {
                      await markMyTrainingCourseReviewed(
                        courseId,
                        data.contentRevision ?? data.version ?? 1,
                      );
                      setReviewSavedFor(reviewKey);
                      router.refresh();
                    } catch {
                      setReviewError(true);
                    } finally {
                      setSavingReview(false);
                    }
                  }}
                >
                  {savingReview ? (
                    <>
                      <LuLoader className="size-4 animate-spin" />
                      <span>{locale === "es" ? "Guardando…" : "Saving…"}</span>
                    </>
                  ) : (
                    <>
                      <LuCheck className="size-4" />
                      <span>
                        {locale === "es"
                          ? "Marcar cambios revisados"
                          : "Mark changes reviewed"}
                      </span>
                    </>
                  )}
                </Button>
              </div>
              {(() => {
                const summaryText =
                  data.changeSummary || t("courseUpdateFallback");
                const isLong = summaryText.length > 140;
                return (
                  <div className="mt-2 pl-6">
                    <p className="text-xs text-[var(--color-ink-2)] leading-relaxed">
                      {isLong && !showFullSummary
                        ? `${summaryText.slice(0, 140).trimEnd()}…`
                        : summaryText}
                    </p>
                    {isLong && (
                      <button
                        type="button"
                        onClick={() =>
                          setShowFullSummary((prev: boolean) => !prev)
                        }
                        className="mt-1 text-xs font-semibold text-[var(--color-brand-600)] hover:underline cursor-pointer"
                      >
                        {showFullSummary
                          ? locale === "es"
                            ? "Ver menos"
                            : "Show less"
                          : locale === "es"
                            ? "Leer más"
                            : "Read more"}
                      </button>
                    )}
                  </div>
                );
              })()}
              {updatedChapters.length > 0 && (
                <div
                  className="mt-3 flex flex-wrap gap-2 pl-6"
                  aria-label={
                    locale === "es"
                      ? "Capítulos actualizados"
                      : "Updated chapters"
                  }
                >
                  {updatedChapters.map((chapter) => (
                    <Button
                      key={chapter.id}
                      type="button"
                      variant="surface"
                      size="sm"
                      onClick={() => {
                        const target = document.getElementById(
                          `course-chapter-${chapter.id}`,
                        );
                        if (!target) return;
                        target.scrollIntoView({
                          behavior: "smooth",
                          block: "center",
                        });
                        target.classList.add(
                          "ring-2",
                          "ring-[var(--color-brand)]",
                          "transition-shadow",
                          "duration-500",
                        );
                        setTimeout(
                          () =>
                            target.classList.remove(
                              "ring-2",
                              "ring-[var(--color-brand)]",
                            ),
                          2500,
                        );
                      }}
                    >
                      <span>{chapter.title}</span>
                      <LuArrowDown className="size-4" />
                    </Button>
                  ))}
                </div>
              )}
              {reviewError ? (
                <p
                  role="alert"
                  className="mt-2 pl-6 text-xs text-[var(--color-bad)]"
                >
                  {locale === "es"
                    ? "No se pudo guardar la revisión. Inténtalo de nuevo."
                    : "Could not save your review. Please try again."}
                </p>
              ) : null}
            </div>
          )}

          {/* Course Chapters Cards List */}
          <section aria-label="Course chapters" className="pt-2">
            <ul className="flex flex-col gap-4">
              {effectiveChapters.map((ch) => (
                <CourseChapterItem
                  key={ch.id}
                  chapter={ch}
                  locale={locale}
                  courseId={courseId}
                  basePath={effectiveBasePath}
                  isPreview={isAdmin === true}
                  inAdmin={sidebarOffsetPx > 0}
                />
              ))}
            </ul>
          </section>
        </main>

        {/* Sticky Bottom Action Button matching Image 2 */}
        <StickyContinueButton
          label={ctaLabel}
          href={ctaHref}
          pendingLabel={ctaPendingLabel}
          sidebarOffsetPx={sidebarOffsetPx}
        />
      </div>
    </ContentProtection>
  );
}
