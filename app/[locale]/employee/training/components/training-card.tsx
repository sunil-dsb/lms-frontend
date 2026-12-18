"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { LuGraduationCap } from "react-icons/lu";
import { HoverImagePreview } from "@/components/ui/hover-image-preview";
import type { EmployeeTrainingItem } from "../lib/training-view-types";
import { DueDateBadge } from "./due-date-badge";
import { CircularProgress } from "./circular-progress";
import { TrainingStatusBadge } from "./training-status-badge";
import { StatusPill } from "@/components/ui/status-pill";

interface TrainingCardProps {
  item: EmployeeTrainingItem;
  locale: string;
  basePath?: string;
}

/**
 * Clean Training Card matching updated user design:
 * - Station tag (if any, e.g. "Front of house") on top.
 * - Title and metadata line ("X chapters · about Y min") on left.
 * - Circular percentage progress ring on top-right where due date was.
 * - Warm amber Due Date badge placed below metadata where badges were.
 * - Responsive padding and gap: p-4 on mobile (< sm) for max horizontal room, p-6 on desktop.
 */
export function TrainingCard({
  item,
  locale,
  basePath,
}: TrainingCardProps): React.ReactElement {
  const resolvedBasePath = basePath ?? `/${locale}/employee/training`;
  const t = useTranslations("employee.training");
  const isEs = locale === "es";

  const estimatedMin = item.estimatedMinutes ?? item.chapterCount * 5;

  const metaLine = isEs
    ? `${item.chapterCount} ${
        item.chapterCount === 1 ? "capítulo" : "capítulos"
      } · aprox. ${estimatedMin} min`
    : `${item.chapterCount} ${
        item.chapterCount === 1 ? "chapter" : "chapters"
      } · about ${estimatedMin} min`;

  return (
    <li className="list-none">
      <Link
        href={`${resolvedBasePath}/${item.courseId}`}
        className="group block rounded-[24px] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-4 sm:p-6 transition-all duration-[var(--dur)] ease-[var(--ease)] hover:border-[var(--color-brand-tint)] hover:shadow-sm focus-visible:outline-3 focus-visible:outline-[var(--color-brand-600)] focus-visible:outline-offset-2"
      >
        {/* Station tag if any */}
        {item.stationTag ? (
          <div className="mb-2">
            <span className="text-xs font-bold tracking-wider uppercase text-[var(--color-brand-700)]">
              {item.stationTag}
            </span>
          </div>
        ) : null}

        {/* Content row: cover thumb + Title/Meta on left, Circular percentage on right */}
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
            {/* Optional course cover image; falls back to the course icon. */}
            {item.coverImage ? (
              <HoverImagePreview src={item.coverImage} alt={item.title}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.coverImage}
                  alt=""
                  loading="lazy"
                  className="shrink-0 rounded-lg object-cover object-center"
                  style={{ width: 64, height: 64, minWidth: 64 }}
                />
              </HoverImagePreview>
            ) : (
              <span
                aria-hidden="true"
                className="flex shrink-0 items-center justify-center rounded-lg bg-[var(--color-panel)] text-[var(--color-ink-2)]"
                style={{ width: 64, height: 64, minWidth: 64 }}
              >
                <LuGraduationCap className="text-2xl" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              {/* Title line: Required pill rides just after the title text */}
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-[family-name:var(--font-ui)] text-base sm:text-lg font-bold leading-snug text-[var(--color-ink)] group-hover:text-[var(--color-brand-700)] transition-colors duration-[var(--dur)]">
                  {item.title}
                </h2>
                {item.version && item.version > 1 ? (
                  <StatusPill tone="info">v{item.version}</StatusPill>
                ) : null}
                {item.isRequired ? (
                  <span className="shrink-0 rounded-full bg-[var(--color-brand-600)]/10 px-2 py-1 text-xs font-semibold text-[var(--color-brand-700)]">
                    {t("requiredCourseBadge")}
                  </span>
                ) : null}
              </div>

              {item.purpose ? (
                <p className="mt-1 line-clamp-2 text-xs sm:text-sm text-[var(--color-ink-2)] font-normal">
                  {item.purpose}
                </p>
              ) : null}

              {/* Meta Line: chapters count & duration */}
              <p className="mt-1 text-sm text-[var(--color-ink-2)] font-normal mb-1">
                {metaLine}
              </p>

              {/* Status badge & Due Date Badge below the meta */}
              <div
                className="mt-4 flex flex-wrap items-center"
                style={{ gap: "8px" }}
              >
                {item.isUpdated || item.needsRetake ? (
                  <StatusPill tone="warn" className="font-semibold">
                    {item.hasUnreviewedChanges
                      ? isEs
                        ? "Revisar cambios"
                        : "Review changes"
                      : isEs
                        ? "Actualizado"
                        : "Updated"}
                  </StatusPill>
                ) : null}
                <TrainingStatusBadge status={item.status} locale={locale} />
                {item.dueAt &&
                item.status !== "complete" &&
                item.status !== "overdue" ? (
                  <DueDateBadge dueAt={item.dueAt} locale={locale} />
                ) : null}
              </div>
            </div>
          </div>

          {/* Circular Percentage Progress Ring (right edge) */}
          <CircularProgress
            percent={item.progressPercent}
            size={48}
            className="mt-0.5 shrink-0"
          />
        </div>
      </Link>
    </li>
  );
}
