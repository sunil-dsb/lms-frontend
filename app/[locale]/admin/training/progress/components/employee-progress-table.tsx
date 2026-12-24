"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LuChevronRight } from "react-icons/lu";
import type { EmployeeProgressRow } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import {
  ProgressAttentionCell,
  ProgressCombinedCell,
} from "./progress-breakdown";
import { ProgressTableShell } from "./progress-table-shell";

interface EmployeeProgressTableProps {
  locale: string;
  rows: EmployeeProgressRow[];
}

export function EmployeeProgressTable({
  locale,
  rows,
}: EmployeeProgressTableProps): React.ReactElement {
  const t = useTranslations("admin.training.progress");
  const router = useRouter();

  function openRow(employeeId: string): void {
    router.push(`/${locale}/admin/training/progress/${employeeId}`);
  }

  return (
    <>
      {/* Mobile Card List (< md) */}
      <Card className="block md:hidden">
        <CardContent className="divide-y divide-[var(--color-line-2)] p-0">
          {rows.map((row) => (
            <div
              key={row.employeeId}
              role="link"
              tabIndex={0}
              aria-label={row.name}
              onClick={() => openRow(row.employeeId)}
              onKeyDown={(ev) => {
                const target = ev.target as HTMLElement | null;
                if (target?.closest("button, a, input, select, textarea"))
                  return;
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  openRow(row.employeeId);
                }
              }}
              className="cursor-pointer space-y-3 p-4 transition-colors hover:bg-[var(--color-panel)] focus-visible:bg-[var(--color-panel)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-brand-600)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-semibold leading-snug text-[var(--color-ink)]">
                    {row.name}
                  </div>
                  {row.station ? (
                    <div className="mt-1 truncate text-xs text-[var(--color-ink-3)]">
                      {row.station}
                    </div>
                  ) : null}
                </div>
                <LuChevronRight
                  className="mt-1 size-4 shrink-0 text-[var(--color-ink-3)]"
                  aria-hidden="true"
                />
              </div>

              <ProgressCombinedCell
                done={row.coursesDone}
                total={row.coursesTotal}
              />

              <ProgressAttentionCell
                done={row.coursesDone}
                total={row.coursesTotal}
                breakdown={row.breakdown}
                nextDueDate={row.nextDueDate}
                locale={locale}
                countUnit="course"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block">
        <ProgressTableShell
          label={t("tableLabel")}
          columns={[
            t("thEmployee"),
            t("thCoursesDone"),
            t("thNeedsAttention"),
            "",
          ]}
        >
          {rows.map((row) => (
            <tr
              key={row.employeeId}
              role="link"
              tabIndex={0}
              aria-label={row.name}
              onClick={() => openRow(row.employeeId)}
              onKeyDown={(ev) => {
                const target = ev.target as HTMLElement | null;
                if (target?.closest("button, a, input, select, textarea"))
                  return;
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  openRow(row.employeeId);
                }
              }}
              className="cursor-pointer align-middle transition-colors hover:bg-[var(--color-panel)] focus-visible:bg-[var(--color-panel)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-brand-600)]"
            >
              <td className="w-[26%]">
                <div className="font-medium text-[var(--color-ink)]">
                  {row.name}
                </div>
                {row.station ? (
                  <div className="text-xs text-[var(--color-ink-3)]">
                    {row.station}
                  </div>
                ) : null}
              </td>
              <td className="w-[46%]">
                <ProgressCombinedCell
                  done={row.coursesDone}
                  total={row.coursesTotal}
                />
              </td>
              <td className="w-[24%]">
                <ProgressAttentionCell
                  done={row.coursesDone}
                  total={row.coursesTotal}
                  breakdown={row.breakdown}
                  nextDueDate={row.nextDueDate}
                  locale={locale}
                  countUnit="course"
                />
              </td>
              <td className="w-12 text-right">
                <span aria-hidden="true">
                  <LuChevronRight className="inline-block size-4 text-[var(--color-ink-3)]" />
                </span>
                <span className="sr-only">{t("openDetail")}</span>
              </td>
            </tr>
          ))}
        </ProgressTableShell>
      </div>
    </>
  );
}
