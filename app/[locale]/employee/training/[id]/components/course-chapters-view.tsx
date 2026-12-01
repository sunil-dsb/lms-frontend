"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { LuSparkles, LuArrowDown } from "react-icons/lu";
import type { CourseChaptersViewData } from "@/lib/course-chapters-data";
import { CourseChaptersHeader } from "./course-chapters-header";
import { CourseChapterItem } from "./course-chapter-item";
import { StickyContinueButton } from "./sticky-continue-button";
import { ContentProtection } from "@/components/security/content-protection";
import { recordCourseViewed } from "@/lib/view-tracker";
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
 * - Brand terracotta Progress bar ("3 of 5 Â· 60%")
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
  const isAdministrator =
    isAdmin ??
    Boolean(
      basePath?.includes("/admin/") ||
      employee?.role === "admin" ||
      employee?.role === "super_admin" ||
      employee?.role === "manager",
    );
  const {
    courseId,
    title,
    purpose,
    progressPercent,
    chapters,
    nextChapterNumber,
    allComplete,
    dueAt,
    completedChaptersCount,
    totalChaptersCount,
    estimatedMinutesLeft,
  } = data;

  React.useEffect(() => {
    if (courseId) {
      recordCourseViewed(courseId, data.version);
    }
  }, [courseId, data.version]);

  const effectiveBasePath =
    basePath ?? `/${locale}/employee/training/${courseId}`;

  const effectiveChapters = chapters;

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

  if (effectiveAllComplete) {
    ctaLabel = t("reviewCourse");
    ctaHref = `${effectiveBasePath}?chapter=1`;
  } else if (effectiveNextNumber) {
    if (effectiveProgressPercent > 0) {
      ctaLabel = t("continueChapterN", { n: effectiveNextNumber });
    } else {
      ctaLabel = t("startChapterN", { n: effectiveNextNumber });
    }
    ctaHref = `${effectiveBasePath}?chapter=${effectiveNextNumber}`;
  } else {
    ctaLabel = t("startChapterN", { n: 1 });
    ctaHref = `${effectiveBasePath}?chapter=1`;
  }

  return (
    <ContentProtection
      employeeName={employee?.name || ""}
      locale={locale}
      enabled={!isAdministrator}
      isAdmin={isAdministrator}
      enableCopyProtection={!isAdministrator}
      enablePrintProtection={!isAdministrator}
    >
      <div className="relative min-h-screen bg-[var(--color-bg)]">
        <main
          className="mx-auto w-full max-w-doc space-y-6 px-4 pt-5 sm:px-6 sm:pt-6"
          style={{ paddingBottom: "140px" }}
        >
          {/* Header with Title, Purpose, Badges (Due date, time left) & Progress */}
          <CourseChaptersHeader
            locale={locale}
            title={title}
            purpose={purpose}
            version={data.version}
            progressPercent={effectiveProgressPercent}
            completedChaptersCount={effectiveCompletedCount}
            totalChaptersCount={totalChaptersCount}
            dueAt={dueAt}
            estimatedMinutesLeft={estimatedMinutesLeft}
            backLabel={backLabel ?? t("navTraining")}
            backHref={backHref}
            extraActions={extraHeaderActions}
            showProgress={showProgress}
          />

          {/* Version Changelog & Update Notice Banner (only for employees who already completed the course) */}
          {effectiveAllComplete &&
            (data.changeSummary || data.reassignedAt) && (
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 text-xs shadow-xs">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[var(--color-ink)]">
                    <LuSparkles className="size-4 text-[var(--color-brand)] shrink-0" />
                    <span>
                      {hasVersionUpdate
                        ? locale === "es"
                          ? `Novedades de la versiÃ³n v${data.version}`
                          : `What's new in v${data.version}`
                        : locale === "es"
                          ? "Actualizaciones y cambios recientes"
                          : "Recent Updates & Changes"}
                    </span>
                  </div>
                  {effectiveChapters.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const changedChapter = document.querySelector(
                          "[data-updated-course-chapter='true']",
                        );
                        const target =
                          changedChapter ??
                          document.querySelector(
                            "section[aria-label='Course chapters'] li",
                          );
                        if (target) {
                          target.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                          target.classList.add(
                            "ring-2",
                            "ring-[var(--color-brand)]",
                            "transition-all",
                            "duration-500",
                          );
                          setTimeout(() => {
                            target.classList.remove(
                              "ring-2",
                              "ring-[var(--color-brand)]",
                            );
                          }, 2500);
                        }
                      }}
                      className="inline-flex items-center gap-1  px-3 py-1  rounded-lg bg-[var(--color-brand-600)]/10 hover:bg-[var(--color-brand-600)]/20 text-[var(--color-brand-700)] font-semibold text-xs cursor-pointer transition-colors"
                    >
                      <span>
                        {locale === "es"
                          ? "Ir al capítulo actualizado"
                          : "Jump to updated chapter"}
                      </span>
                      <LuArrowDown className="size-3" />
                    </button>
                  )}
                </div>
                <p className="mt-2 text-xs text-[var(--color-ink-2)] leading-relaxed pl-6">
                  {data.changeSummary || t("courseUpdateFallback")}
                </p>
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
                />
              ))}
            </ul>
          </section>
        </main>

        {/* Sticky Bottom Action Button matching Image 2 */}
        <StickyContinueButton
          label={ctaLabel}
          href={ctaHref}
          sidebarOffsetPx={sidebarOffsetPx}
        />
      </div>
    </ContentProtection>
  );
}
