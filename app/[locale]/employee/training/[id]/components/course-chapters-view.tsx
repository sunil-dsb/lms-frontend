"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { LuSparkles, LuTriangleAlert } from "react-icons/lu";
import type { CourseChaptersViewData } from "@/lib/course-chapters-data";
import { CourseChaptersHeader } from "./course-chapters-header";
import { CourseChapterItem } from "./course-chapter-item";
import { StickyContinueButton } from "./sticky-continue-button";
import { ContentProtection } from "@/components/security/content-protection";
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
 * - Metadata badges: [Due in 2 days] [⏱ About 8 min left]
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

          {/* Retake Required Warning Banner */}
          {data.needsRetake && (
            <div className="rounded-xl border border-[var(--color-warn)] bg-[var(--color-warn-tint)] p-4 text-xs text-[var(--color-warn-ink)] flex items-start gap-3 shadow-xs">
              <LuTriangleAlert className="size-5 shrink-0 text-[var(--color-warn)] mt-0.5" />
              <div className="space-y-1 min-w-0 flex-1">
                <span className="font-semibold text-sm text-[var(--color-ink)] block">
                  {locale === "es"
                    ? "Curso actualizado — Requiere repetir"
                    : "Course Updated — Retake Required"}
                </span>
                <p className="leading-relaxed text-[var(--color-ink-2)]">
                  {locale === "es"
                    ? "Este curso ha sido actualizado a una nueva versión. Revisa el contenido actualizado y completa los capítulos requeridos."
                    : "This course has been updated to a new version. Please review the updated materials and complete the chapters."}
                </p>
              </div>
            </div>
          )}

          {/* Version Changelog Notice Banner */}
          {data.changeSummary && (
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 text-xs shadow-xs">
              <div className="flex items-center gap-2 font-semibold text-sm text-[var(--color-ink)]">
                <LuSparkles className="size-4 text-[var(--color-brand)] shrink-0" />
                <span>
                  {locale === "es"
                    ? `Novedades de la versión v${data.version || 2}`
                    : `What's new in v${data.version || 2}`}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--color-ink-2)] leading-relaxed pl-6">
                {data.changeSummary}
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
