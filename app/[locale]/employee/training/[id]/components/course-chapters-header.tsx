"use client";

import * as React from "react";
import { PendingNavButton } from "../../components/pending-nav";
import { LuArrowLeft, LuChevronLeft, LuClock } from "react-icons/lu";
import { DueDateBadge } from "../../components/due-date-badge";
import { StatusPill } from "@/components/ui/status-pill";
import { HoverImagePreview } from "@/components/ui/hover-image-preview";

interface CourseChaptersHeaderProps {
  locale: string;
  title: string;
  purpose: string;
  coverImage?: string | null;
  version?: number;
  progressPercent: number;
  completedChaptersCount: number;
  totalChaptersCount: number;
  dueAt?: string;
  estimatedMinutesLeft?: number;
  backLabel: string;
  backHref?: string;
  extraActions?: React.ReactNode;
  showProgress?: boolean;
  /** Inside the admin panel: plain arrow and plain time text. */
  inAdmin?: boolean;
}

/**
 * Top header for the course chapter overview screen matching Image 2:
 * - Back link ("< Training")
 * - Course Title & Purpose
 * - Metadata badges row: [Due in 2 days] [⏱ About 8 min left]
 *   (Strictly NO Required / Everyone tags per user instruction)
 * - Progress bar row: terracotta fill + "3 of 5 · 60%" (hidden in admin view)
 */
export function CourseChaptersHeader({
  locale,
  title,
  purpose,
  coverImage,
  version,
  progressPercent,
  completedChaptersCount,
  totalChaptersCount,
  dueAt,
  estimatedMinutesLeft,
  backLabel,
  backHref,
  extraActions,
  showProgress = true,
  inAdmin = false,
}: CourseChaptersHeaderProps): React.ReactElement {
  const isEs = locale === "es";

  const progressLabel = isEs
    ? `${completedChaptersCount} de ${totalChaptersCount} · ${progressPercent}%`
    : `${completedChaptersCount} of ${totalChaptersCount} · ${progressPercent}%`;

  const timeLeftText = showProgress
    ? isEs
      ? `Aprox. ${estimatedMinutesLeft ?? 0} min restantes`
      : `About ${estimatedMinutesLeft ?? 0} min left`
    : isEs
      ? `Aprox. ${estimatedMinutesLeft ?? 0} min`
      : `About ${estimatedMinutesLeft ?? 0} min`;

  return (
    <header className="space-y-4">
      {/* Top navigation link & optional actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <PendingNavButton
          href={backHref ?? `/${locale}/employee/training`}
          spinnerPosition="none"
          className="inline-flex min-h-tap items-center gap-2 text-sm font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)] transition-colors active:translate-x-[-2px]"
        >
          {inAdmin ? (
            <LuArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <LuChevronLeft className="text-lg" aria-hidden="true" />
          )}
          <span>{backLabel}</span>
        </PendingNavButton>
        {extraActions}
      </div>

      {/* Course Title & Purpose, with the optional cover thumbnail */}
      <div className="flex items-start gap-4">
        {coverImage ? (
          <HoverImagePreview
            src={coverImage}
            alt=""
            className="hidden sm:inline-flex"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverImage}
              alt=""
              className="size-16 shrink-0 rounded-lg object-cover object-center"
              loading="lazy"
            />
          </HoverImagePreview>
        ) : null}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
              {title}
            </h1>
            {version && version > 1 ? (
              <StatusPill tone="info">v{version}</StatusPill>
            ) : null}
          </div>
          {purpose ? (
            <p className="text-sm sm:text-base font-normal leading-relaxed text-[var(--color-ink-2)]">
              {purpose}
            </p>
          ) : null}
        </div>
      </div>

      {/* Metadata Badges Row: Due date badge + Estimated time left */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {dueAt && <DueDateBadge dueAt={dueAt} locale={locale} />}

        {estimatedMinutesLeft !== undefined &&
        estimatedMinutesLeft > 0 &&
        inAdmin ? (
          <span className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-2)]">
            <LuClock className="size-4 shrink-0" aria-hidden="true" />
            <span>{timeLeftText}</span>
          </span>
        ) : estimatedMinutesLeft !== undefined && estimatedMinutesLeft > 0 ? (
          <span
            className="inline-flex items-center rounded-full border border-[var(--color-line-2)] bg-[var(--color-wash)] text-[var(--color-ink)] select-none shadow-2xs"
            style={{
              paddingLeft: "12px",
              paddingRight: "12px",
              paddingTop: "5px",
              paddingBottom: "5px",
              fontSize: "var(--t-xs)",
              lineHeight: "1.2",
              fontWeight: "500",
              gap: "6px",
            }}
          >
            <LuClock
              className="w-4 h-4 text-[var(--color-ink-2)] shrink-0"
              aria-hidden="true"
            />
            <span>{timeLeftText}</span>
          </span>
        ) : null}
      </div>

      {/* Progress Bar Row - Hidden in Admin View */}
      {showProgress && (
        <div className="pt-2 flex items-center gap-3">
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${title} progress`}
            className="h-2 flex-1 rounded-full bg-[var(--color-panel-2)] overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[var(--color-ok)] transition-all duration-[var(--dur)] ease-[var(--ease)]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="shrink-0 text-right font-[family-name:var(--font-ui)] text-xs sm:text-sm font-bold text-[var(--color-ink)] min-w-[70px]">
            {progressLabel}
          </span>
        </div>
      )}
    </header>
  );
}
