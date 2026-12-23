import * as React from "react";
import Link from "next/link";
import type { TrainingPerson, TrainingSummary } from "./home-data";
import { LuCheck, LuChevronRight, LuGraduationCap } from "react-icons/lu";
import { Meter } from "@/components/ui/meter";
import { CountBadge } from "@/components/ui/status-pill";
import { PersonTrainingRow } from "./PersonTrainingRow";
import { TONE_DOT } from "./home-attention-list";

/* -------------------------------------------------------------- training -- */

/**
 * The team's training, first on the page. The owner's question is not how
 * much content exists but whether people are trained and who to chase today,
 * so this replaced the four count cards (procedures, drafts, people, and a
 * training figure that was a hard-coded sample).
 *
 * Two groups in the same shape as "Needs attention" -- a dot, a title, a count
 * -- so the page has one way of saying "these need you". The group carries the
 * status; the rows are people, once each, with the date in plain text. A pill
 * on every row made seven red and yellow badges that all shouted at once.
 */
/**
 * "Continue my training": the supervisor's own next courses, laid out exactly
 * like the Team training section (heading + "see all" link, then rows).
 */
export function ContinueTraining({
  heading,
  seeAll,
  items,
}: {
  heading: string;
  seeAll: { href: string; label: string };
  items: Array<{
    key: string;
    href: string;
    title: string;
    /** "Chapter 2 of 4" or "Not started yet". */
    detail: string;
    due: string;
    overdue: boolean;
  }>;
}): React.ReactElement {
  return (
    <section
      aria-labelledby="continue-h"
      className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4 py-5 shadow-e1 sm:px-6 sm:py-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="continue-h"
          className="text-lg font-semibold leading-heading tracking-snug text-[var(--color-ink)]"
        >
          {heading}
        </h2>
        <Link
          href={seeAll.href}
          className="inline-flex min-h-tap-admin shrink-0 items-center gap-1 text-sm font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
        >
          {seeAll.label}
          <LuChevronRight aria-hidden="true" />
        </Link>
      </div>
      <ul className="mt-3">
        {items.map((item) => {
          const dueClass = item.overdue
            ? "font-semibold text-[var(--color-bad)]"
            : "text-[var(--color-ink-2)]";
          return (
            <li
              key={item.key}
              className="border-b border-[var(--color-line)] last:border-b-0"
            >
              <Link
                href={item.href}
                className="-mx-2 flex min-w-0 items-center gap-4 rounded-[var(--radius-md)] px-2 py-3 text-left transition-colors hover:bg-[var(--color-wash)]"
              >
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel)] text-lg text-[var(--color-ink-2)]"
                >
                  <LuGraduationCap />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-[var(--color-ink)]">
                    {item.title}
                  </span>
                  <span className="block text-sm leading-meta text-[var(--color-ink-2)]">
                    {item.detail}
                  </span>
                  <span className={`block text-sm sm:hidden ${dueClass}`}>
                    {item.due}
                  </span>
                </span>
                <span
                  className={`hidden shrink-0 text-right text-sm sm:block ${dueClass}`}
                >
                  {item.due}
                </span>
                <LuChevronRight
                  aria-hidden="true"
                  className="shrink-0 text-lg text-[var(--color-ink-3)]"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function TeamTraining({
  summary,
  heading,
  progress,
  seeAll,
  groups,
  dueLabel,
  more,
  empty,
  locale,
  isBlurred = false,
  notStarted,
}: {
  summary: TrainingSummary;
  heading: string;
  progress: string;
  seeAll: { href: string; label: string };
  groups: { overdue: string; dueThisWeek: string };
  dueLabel: (person: TrainingPerson, overdue: boolean) => string;
  more: (count: number) => string;
  empty: { title: string; body: string };
  locale: string;
  isBlurred?: boolean;
  /** Optional third group: people who have not opened any assigned course
   *  yet (supervisor home). Shown after overdue / due this week. */
  notStarted?: {
    title: string;
    people: TrainingPerson[];
    dueLabel: (person: TrainingPerson) => string;
  };
}): React.ReactElement {
  const sections = [
    {
      key: "overdue",
      title: groups.overdue,
      people: summary.overdue,
      overdue: true,
    },
    {
      key: "week",
      title: groups.dueThisWeek,
      people: summary.dueThisWeek,
      overdue: false,
    },
    ...(notStarted
      ? [
          {
            key: "not-started",
            title: notStarted.title,
            people: notStarted.people,
            overdue: false,
          },
        ]
      : []),
  ].filter((s) => s.people.length > 0);
  // Two a group on the home; the count says how many there are, and the rest
  // are one link away. Every name made the card the length of the page.
  const SHOWN = 2;

  const content = (
    <section
      aria-labelledby="training-h"
      className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4 py-5 shadow-e1 sm:px-6 sm:py-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="training-h"
          className="text-lg font-semibold leading-heading tracking-snug text-[var(--color-ink)]"
        >
          {heading}
        </h2>
        <Link
          href={seeAll.href}
          className="inline-flex min-h-tap-admin shrink-0 items-center gap-1 text-sm font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
        >
          {seeAll.label}
          <LuChevronRight aria-hidden="true" />
        </Link>
      </div>
      {/* Under the heading row, not inside it: beside the link it had a third
          of a phone's width and broke over three lines. */}
      {summary.total ? (
        <p className="mt-1 flex items-center gap-2 text-sm text-[var(--color-ink-2)]">
          <Meter
            value={summary.complete}
            total={summary.total}
            size={16}
            stroke={3}
          />
          {progress}
        </p>
      ) : null}

      {sections.length === 0 ? (
        <p className="mt-5 flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-ok-tint)] text-[var(--color-ok)]"
          >
            <LuCheck />
          </span>
          <span>
            <span className="block font-semibold text-[var(--color-ink)]">
              {empty.title}
            </span>
            <span className="block text-[var(--color-ink-2)]">
              {empty.body}
            </span>
          </span>
        </p>
      ) : (
        sections.map((s, i) => (
          <div
            key={s.key}
            className={
              i === 0 ? "mt-5" : "mt-2 border-t border-[var(--color-line)] pt-5"
            }
          >
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-2)]">
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${s.overdue ? TONE_DOT.bad : s.key === "not-started" ? TONE_DOT.ink : TONE_DOT.warn}`}
              />
              {s.title}
              <CountBadge
                tone={
                  s.overdue
                    ? "bad"
                    : s.key === "not-started"
                      ? "neutral"
                      : "warn"
                }
              >
                {s.people.length}
              </CountBadge>
            </h3>
            <ul className="mt-1">
              {s.people.slice(0, SHOWN).map((p) => (
                <PersonTrainingRow
                  key={p.key}
                  href={`/${locale}/admin/training/progress/${p.key}`}
                  name={p.name}
                  initials={p.initials}
                  courses={p.courses.join(" · ")}
                  due={
                    s.key === "not-started" && notStarted
                      ? notStarted.dueLabel(p)
                      : dueLabel(p, s.overdue)
                  }
                  overdue={s.overdue}
                />
              ))}
            </ul>
            {s.people.length > SHOWN ? (
              <Link
                href={
                  s.overdue
                    ? `/${locale}/admin/training/progress?status=overdue`
                    : s.key === "not-started"
                      ? `/${locale}/admin/training/progress?status=not_started`
                      : `/${locale}/admin/training/progress?status=due_soon`
                }
                className="mt-1 inline-flex min-h-tap-admin items-center gap-1 text-sm font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
              >
                {more(s.people.length - SHOWN)}
                <LuChevronRight aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        ))
      )}
    </section>
  );

  if (isBlurred) {
    return (
      <div
        className="relative"
        style={{
          filter: "blur(4px)",
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        {content}
      </div>
    );
  }
  return content;
}
