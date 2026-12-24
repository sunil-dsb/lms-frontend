"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LuChevronRight } from "react-icons/lu";
import type { CourseProgressRow } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import {
  ProgressAttentionCell,
  ProgressCombinedCell,
} from "./progress-breakdown";
import { courseTitle } from "./progress-row";
import { ProgressTableShell } from "./progress-table-shell";

interface CourseProgressTableProps {
  locale: string;
  rows: CourseProgressRow[];
}

export function CourseProgressTable({
  locale,
  rows,
}: CourseProgressTableProps): React.ReactElement {
  const t = useTranslations("admin.training.progress");
  const tTraining = useTranslations("admin.training");
  const router = useRouter();

  function openRow(courseId: string): void {
    router.push(`/${locale}/admin/training/progress/course/${courseId}`);
  }

  return (
    <>
      {/* Mobile Card List (< md) */}
      <Card className="block md:hidden">
        <CardContent className="divide-y divide-[var(--color-line-2)] p-0">
          {rows.map((row) => {
            const title = courseTitle(row.course, locale);
            return (
              <div
                key={row.course.id}
                role="link"
                tabIndex={0}
                aria-label={title}
                onClick={() => openRow(row.course.id)}
                onKeyDown={(ev) => {
                  const target = ev.target as HTMLElement | null;
                  if (target?.closest("button, a, input, select, textarea"))
                    return;
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    openRow(row.course.id);
                  }
                }}
                className="cursor-pointer space-y-3 p-4 transition-colors hover:bg-[var(--color-panel)] focus-visible:bg-[var(--color-panel)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-brand-600)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-base font-semibold leading-snug text-[var(--color-ink)]">
                      {title}
                    </div>
                    <div className="mt-1 text-xs text-[var(--color-ink-3)]">
                      {tTraining("totalAssigned", { count: row.peopleTotal })}
                    </div>
                  </div>
                  <LuChevronRight
                    className="mt-1 size-4 shrink-0 text-[var(--color-ink-3)]"
                    aria-hidden="true"
                  />
                </div>

                <ProgressCombinedCell
                  done={row.peopleDone}
                  total={row.peopleTotal}
                />

                <ProgressAttentionCell
                  done={row.peopleDone}
                  total={row.peopleTotal}
                  breakdown={row.breakdown}
                  nextDueDate={row.nextDueDate}
                  locale={locale}
                  countUnit="employee"
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block">
        <ProgressTableShell
          label={t("tableLabel")}
          columns={[
            t("thCourse"),
            t("thPeopleDone"),
            t("thNeedsAttention"),
            "",
          ]}
        >
          {rows.map((row) => {
            const title = courseTitle(row.course, locale);
            return (
              <tr
                key={row.course.id}
                role="link"
                tabIndex={0}
                aria-label={title}
                onClick={() => openRow(row.course.id)}
                onKeyDown={(ev) => {
                  const target = ev.target as HTMLElement | null;
                  if (target?.closest("button, a, input, select, textarea"))
                    return;
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    openRow(row.course.id);
                  }
                }}
                className="cursor-pointer align-middle transition-colors hover:bg-[var(--color-panel)] focus-visible:bg-[var(--color-panel)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-brand-600)]"
              >
                <td className="w-[26%]">
                  <div className="font-medium text-[var(--color-ink)]">
                    {title}
                  </div>
                  <div className="text-xs text-[var(--color-ink-3)]">
                    {tTraining("totalAssigned", { count: row.peopleTotal })}
                  </div>
                </td>
                <td className="w-[46%]">
                  <ProgressCombinedCell
                    done={row.peopleDone}
                    total={row.peopleTotal}
                  />
                </td>
                <td className="w-[24%]">
                  <ProgressAttentionCell
                    done={row.peopleDone}
                    total={row.peopleTotal}
                    breakdown={row.breakdown}
                    nextDueDate={row.nextDueDate}
                    locale={locale}
                    countUnit="employee"
                  />
                </td>
                <td className="w-12 text-right">
                  <span aria-hidden="true">
                    <LuChevronRight className="inline-block size-4 text-[var(--color-ink-3)]" />
                  </span>
                  <span className="sr-only">{t("openDetail")}</span>
                </td>
              </tr>
            );
          })}
        </ProgressTableShell>
      </div>
    </>
  );
}
