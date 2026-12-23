"use client";

import * as React from "react";
import { LuCalendar, LuCheck, LuClock, LuPlus, LuTrash2 } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { Meter } from "@/components/ui/meter";
import { StatusPill } from "@/components/ui/status-pill";
import { FormSection } from "@/components/admin/form-section";
import { trainingStatusTone } from "@/components/admin/training-summary";
import type { TrainingAssignmentStatus } from "@/lib/types";
import {
  TrainingCount,
  formatDate,
  trainingStatusKey,
} from "./employee-detail-helpers";

interface TrainingRowLike {
  assignment: {
    id: string;
    courseId: string;
    dueAt: string;
    acknowledgedAt?: string | null;
  };
  course: {
    titleEn: string;
    titleEs?: string;
    chapterCount?: number;
    completedChapterCount?: number;
  };
  effectiveStatus: TrainingAssignmentStatus;
}

interface TrainingSummaryLike {
  total: number;
  complete: number;
  inProgress: number;
  notStarted: number;
  overdue: number;
  share: number;
}

interface EmployeeDetailTrainingTabProps {
  locale: string;
  isEs: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
  trainingSummary: TrainingSummaryLike;
  trainingRows: TrainingRowLike[];
  isLoading: boolean;
  canAssignToThisEmployee: boolean;
  onOpenAssignCourse: () => void;
  onChangeDueDate: (target: {
    courseId: string;
    courseTitle: string;
    dueDate: string;
  }) => void;
  onUnassignCourse: (target: { id: string; title: string }) => void;
}

export function EmployeeDetailTrainingTab({
  locale,
  isEs,
  t,
  trainingSummary,
  trainingRows,
  isLoading,
  canAssignToThisEmployee,
  onOpenAssignCourse,
  onChangeDueDate,
  onUnassignCourse,
}: EmployeeDetailTrainingTabProps): React.ReactElement {
  return (
    <div className="space-y-6">
      <FormSection
        icon={LuCheck}
        title={t("detailTrainingHeading")}
        subtitle={
          trainingSummary.total > 0
            ? t("detailTrainingCount", {
                done: trainingSummary.complete,
                total: trainingSummary.total,
              })
            : t("detailTrainingHint")
        }
      >
        {trainingSummary.total === 0 ? (
          isLoading ? (
            <p className="text-sm text-[var(--color-ink-3)]">…</p>
          ) : (
            <p className="text-sm text-[var(--color-ink-2)]">
              {t("detailTrainingEmpty")}
            </p>
          )
        ) : (
          <div className="flex flex-wrap items-center gap-6">
            <Meter
              value={trainingSummary.complete}
              total={trainingSummary.total}
              size={70}
              stroke={7}
              tone={trainingSummary.overdue > 0 ? "warn" : "ok"}
              label={`${trainingSummary.share}%`}
            />
            <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
              <TrainingCount
                label={t("detailTrainingCompleted")}
                value={trainingSummary.complete}
                tone="ok"
              />
              <TrainingCount
                label={t("detailTrainingInProgress")}
                value={trainingSummary.inProgress}
                tone="neutral"
              />
              <TrainingCount
                label={t("detailTrainingNotStarted")}
                value={trainingSummary.notStarted}
                tone="neutral"
              />
              <TrainingCount
                label={t("detailTrainingOverdue")}
                value={trainingSummary.overdue}
                tone="bad"
              />
            </dl>
          </div>
        )}
      </FormSection>

      <FormSection
        icon={LuClock}
        title={t("detailAssignedHeading")}
        subtitle={t("detailAssignedHint")}
        headerAction={
          canAssignToThisEmployee ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={LuPlus}
              onClick={onOpenAssignCourse}
              className="gap-2"
            >
              <span>{isEs ? "Asignar curso" : "Assign course"}</span>
            </Button>
          ) : null
        }
      >
        {trainingRows.length === 0 ? (
          isLoading ? (
            <p className="text-sm text-[var(--color-ink-3)]">…</p>
          ) : (
            <div className="py-6 text-center">
              <p className="text-sm text-[var(--color-ink-2)]">
                {t("detailAssignedEmpty")}
              </p>
              {canAssignToThisEmployee && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  icon={LuPlus}
                  onClick={onOpenAssignCourse}
                  className="mt-3 gap-2"
                >
                  <span>
                    {isEs ? "Asignar primer curso" : "Assign First Course"}
                  </span>
                </Button>
              )}
            </div>
          )
        ) : (
          <ul className="divide-y divide-[var(--color-line)]">
            {trainingRows.map((row) => {
              const chapterCount = row.course.chapterCount ?? 0;
              const completedCount = row.course.completedChapterCount ?? 0;
              const subtitle =
                row.effectiveStatus === "complete"
                  ? t("detailAssignedCompleted", {
                      when: formatDate(
                        row.assignment.acknowledgedAt ?? row.assignment.dueAt,
                        locale,
                      ),
                    })
                  : [
                      chapterCount > 0
                        ? t("detailAssignedProgress", {
                            done: completedCount,
                            total: chapterCount,
                          })
                        : null,
                      t("detailAssignedDueAt", {
                        when: formatDate(row.assignment.dueAt, locale),
                      }),
                    ]
                      .filter(Boolean)
                      .join(" · ");
              const courseTitle =
                isEs && row.course.titleEs
                  ? row.course.titleEs
                  : row.course.titleEn;

              return (
                <li
                  key={row.assignment.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-[family-name:var(--font-ui)] text-base font-semibold text-[var(--color-ink)]">
                      {courseTitle}
                    </p>
                    <p className="mt-1 text-sm text-[var(--color-ink-3)]">
                      {subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusPill tone={trainingStatusTone(row.effectiveStatus)}>
                      {t(trainingStatusKey(row.effectiveStatus))}
                    </StatusPill>
                    {canAssignToThisEmployee && (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            onChangeDueDate({
                              courseId: row.assignment.courseId,
                              courseTitle,
                              dueDate: row.assignment.dueAt,
                            })
                          }
                          title={
                            isEs
                              ? "Cambiar fecha de vencimiento"
                              : "Change due date"
                          }
                          className="text-[var(--color-ink-3)] hover:bg-[var(--color-brand-tint)] hover:text-[var(--color-brand-600)]"
                          aria-label={
                            isEs
                              ? `Cambiar fecha de ${courseTitle}`
                              : `Change due date for ${courseTitle}`
                          }
                        >
                          <LuCalendar className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            onUnassignCourse({
                              id: row.assignment.courseId,
                              title: courseTitle,
                            })
                          }
                          title={isEs ? "Desasignar curso" : "Unassign course"}
                          className="text-[var(--color-ink-3)] hover:bg-[var(--color-bad-tint)] hover:text-[var(--color-bad)]"
                          aria-label={
                            isEs
                              ? `Desasignar ${courseTitle}`
                              : `Unassign ${courseTitle}`
                          }
                        >
                          <LuTrash2 className="size-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </FormSection>
    </div>
  );
}
