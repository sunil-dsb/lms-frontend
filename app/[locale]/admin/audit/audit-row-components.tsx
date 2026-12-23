"use client";

import * as React from "react";
import { LuChevronDown, LuChevronRight } from "react-icons/lu";
import { StatusPill } from "@/components/ui/status-pill";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AuditChanges, AuditLogRow } from "@/services/audit/types";
import {
  ACTION_TONE,
  type AuditLabels,
  formatWhen,
  getChangedBlockDiffs,
  getQuestionDiffs,
  hasFieldChanges,
} from "./audit-diff-utils";

/** One entry — shared by the mobile stack; the desktop table has its own cells. */
export function AuditEntry({
  row,
  locale,
  labels,
  expanded,
  onToggle,
  fieldLabel,
  formatValue,
}: {
  row: AuditLogRow;
  locale: string;
  labels: AuditLabels;
  expanded: boolean;
  onToggle: () => void;
  fieldLabel: (key: string) => string;
  formatValue: (value: unknown, field?: string) => string;
}): React.ReactElement {
  const expandable = hasFieldChanges(row.changes);
  return (
    <button
      type="button"
      onClick={expandable ? onToggle : undefined}
      aria-expanded={expandable && expanded}
      className={cn(
        "w-full p-4 text-left transition-colors",
        expandable && "hover:bg-[var(--color-panel)]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={ACTION_TONE[row.action] ?? "neutral"}>
              {labels.action[row.action] ?? row.action}
            </StatusPill>
            <span className="text-sm font-medium text-[var(--color-ink)]">
              {row.userName}
            </span>
          </div>
          <div className="mt-1 truncate text-sm text-[var(--color-ink-2)]">
            <span className="font-medium text-[var(--color-ink)]">
              {row.itemName ?? row.itemId}
            </span>
            <span className="ml-2 text-[var(--color-ink-3)]">
              {labels.itemType[row.itemType]}
            </span>
          </div>
          <div className="mt-1 text-xs text-[var(--color-ink-3)]">
            {formatWhen(row.createdAt, locale)}
          </div>
        </div>
        {expandable ? (
          <span className="shrink-0 text-[var(--color-ink-3)]">
            {expanded ? (
              <LuChevronDown aria-hidden="true" />
            ) : (
              <LuChevronRight aria-hidden="true" />
            )}
          </span>
        ) : null}
      </div>

      {expandable && expanded ? (
        <div className="mt-3 border-t border-[var(--color-line-2)] pt-3">
          <ChangeList
            changes={row.changes}
            noneLabel={labels.changesNone}
            fieldLabel={fieldLabel}
            formatValue={formatValue}
            labels={labels}
          />
        </div>
      ) : null}
    </button>
  );
}

/** `dueDate: Nov 18 → Nov 25`, one styled card per changed field. */
export function ChangeList({
  changes,
  noneLabel,
  fieldLabel,
  formatValue,
  labels,
}: {
  changes: AuditChanges | null;
  noneLabel: string;
  fieldLabel: (key: string) => string;
  formatValue: (value: unknown, field?: string) => string;
  labels: AuditLabels;
}): React.ReactElement {
  const entries = changes ? Object.entries(changes) : [];

  if (entries.length === 0) {
    return (
      <p className="text-xs text-[var(--color-ink-3)] italic py-1">
        {noneLabel}
      </p>
    );
  }

  return (
    <div className="rounded-lg border border-[var(--color-line-2)] bg-[var(--color-wash)] p-3 text-left">
      <dl className="grid gap-3">
        {entries.map(([key, change]) => {
          const isNewlySet =
            change.from === null ||
            change.from === undefined ||
            change.from === "";
          // Chapter-level keys look like `Chapter “Intro” · quizId`; the tail
          // is the field, which lets formatValue pick an id-specific fallback.
          const field = key.includes(" · ")
            ? (key.split(" · ").pop() ?? key)
            : key;
          return (
            <div
              key={key}
              className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3 text-xs"
            >
              <dt className="min-w-[130px] shrink-0 font-semibold text-[var(--color-ink-2)] pt-0_5">
                {fieldLabel(key)}:
              </dt>
              <dd className="flex-1 min-w-0 flex flex-wrap items-center gap-2 text-[var(--color-ink)]">
                {(() => {
                  const questionDiffs =
                    field === "quizQuestions"
                      ? getQuestionDiffs(change.from, change.to)
                      : null;
                  if (questionDiffs) {
                    return (
                      <div className="flex flex-col gap-2 w-full">
                        {questionDiffs.map((d, idx) => {
                          const status =
                            d.kind === "added"
                              ? labels.questionAdded
                              : d.kind === "removed"
                                ? labels.questionRemoved
                                : labels.questionChanged;
                          return (
                            <div
                              key={`${d.kind}-${d.index}-${idx}`}
                              className="flex flex-col gap-1 rounded-md border border-[var(--color-line-2)] bg-[var(--color-surface)] p-2"
                            >
                              <span className="text-[11px] font-semibold text-[var(--color-ink-3)]">
                                {labels.questionLabel} {d.index + 1} · {status}
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                {d.kind !== "added" ? (
                                  <span className="rounded bg-[var(--color-panel-2)]/70 px-2 py-0_5 text-[var(--color-ink-3)] line-through">
                                    {d.kind === "changed" ? d.fromText : d.text}
                                  </span>
                                ) : null}
                                {d.kind === "changed" ? (
                                  <span
                                    className="text-[var(--color-ink-3)] font-bold"
                                    aria-hidden="true"
                                  >
                                    →
                                  </span>
                                ) : null}
                                {d.kind !== "removed" ? (
                                  <span className="rounded bg-[var(--color-panel)] border border-[var(--color-line-2)] px-2 py-0_5 font-medium text-[var(--color-ink)] shadow-xs">
                                    {d.kind === "changed" ? d.toText : d.text}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  }
                  const blockDiffs = getChangedBlockDiffs(
                    change.from,
                    change.to,
                    false,
                  );
                  if (blockDiffs) {
                    return (
                      <div className="flex flex-col gap-2 w-full">
                        {blockDiffs.map((d, idx) => (
                          <div
                            key={idx}
                            className="flex flex-col gap-1 rounded-md border border-[var(--color-line-2)] bg-[var(--color-surface)] p-2"
                          >
                            <span className="text-[11px] font-semibold text-[var(--color-ink-3)]">
                              {d.label}
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded bg-[var(--color-panel-2)]/70 px-2 py-0_5 text-[var(--color-ink-3)] line-through">
                                {d.fromText}
                              </span>
                              <span
                                className="text-[var(--color-ink-3)] font-bold"
                                aria-hidden="true"
                              >
                                →
                              </span>
                              <span className="rounded bg-[var(--color-panel)] border border-[var(--color-line-2)] px-2 py-0_5 font-medium text-[var(--color-ink)] shadow-xs">
                                {d.toText}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return (
                    <>
                      {!isNewlySet ? (
                        <>
                          <span className="rounded bg-[var(--color-panel-2)]/70 px-2 py-0_5 text-[var(--color-ink-3)] line-through">
                            {formatValue(change.from, field)}
                          </span>
                          <span
                            className="text-[var(--color-ink-3)] font-bold"
                            aria-hidden="true"
                          >
                            →
                          </span>
                        </>
                      ) : null}
                      <span className="rounded bg-[var(--color-panel)] border border-[var(--color-line-2)] px-2 py-0_5 font-medium text-[var(--color-ink)] shadow-xs">
                        {formatValue(change.to, field)}
                      </span>
                    </>
                  );
                })()}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function AuditTableSkeleton({
  labels,
}: {
  labels: AuditLabels;
}): React.ReactElement {
  return (
    <>
      {/* Mobile skeleton */}
      <div className="divide-y divide-[var(--color-line)] md:hidden p-4 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="py-3 space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>

      {/* Desktop skeleton table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="atable min-w-[720px]">
          <thead>
            <tr>
              <th>{labels.thWhen}</th>
              <th>{labels.thWho}</th>
              <th>{labels.thAction}</th>
              <th>{labels.thWhat}</th>
              <th>
                <span className="sr-only">{labels.thChanges}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }).map((_, i) => (
              <tr key={i} className="border-b border-[var(--color-line)]">
                <td className="p-4">
                  <Skeleton className="h-4 w-28" />
                </td>
                <td className="p-4">
                  <Skeleton className="h-4 w-24" />
                </td>
                <td className="p-4">
                  <Skeleton className="h-5 w-20 rounded-full" />
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </td>
                <td className="p-4 w-8">
                  <Skeleton className="h-4 w-4 rounded-full" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
