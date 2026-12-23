import * as React from "react";
import Link from "next/link";
import type {
  AttentionGroup,
  AttentionItem,
  TrainingPerson,
  TrainingSummary,
} from "./home-data";
import {
  LuArrowRight,
  LuArrowUp,
  LuCalendar,
  LuCheck,
  LuChevronRight,
  LuFileText,
  LuGraduationCap,
  LuPencil,
} from "react-icons/lu";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { Meter } from "@/components/ui/meter";
import { CountBadge, StatusPill } from "@/components/ui/status-pill";
import { Button, buttonClassName } from "@/components/ui/button";
import { PersonTrainingRow } from "./PersonTrainingRow";
import type { IconType } from "react-icons";

/**
 * Simple stat card for locked supervisor dashboard
 */
export function StatCard({
  label,
  value,
  icon,
  note,
  href,
  tone = "info",
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  note: string;
  href: string;
  tone?: "info" | "ok" | "warn" | "bad" | "caution";
}): React.ReactElement {
  const toneColors = {
    info: "border-brand-300 bg-brand-50 text-brand-700",
    ok: "border-ok-tint-2 bg-ok-tint text-ok",
    warn: "border-warn-tint-2 bg-warn-tint text-warn",
    bad: "border-bad-tint bg-bad-tint text-bad",
    caution: "border-warn-tint-2 bg-warn-tint text-warn",
  };
  return (
    <Link
      href={href}
      className={`rounded-[var(--radius-lg)] border ${toneColors[tone]} p-5 sm:p-6 shadow-e1`}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-700">
          {icon}
        </span>
        <div>
          <p className="text-sm font-semibold text-ink-2">{label}</p>
          <p className="font-[family-name:var(--font-display)] text-2xl font-bold leading-display tracking-tight text-ink">
            {value}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-2">{note}</p>
    </Link>
  );
}

/*
 * One column. White surfaces sit on the admin ground where there is something
 * to read or act on; nothing is boxed twice, and nothing moves on hover except
 * the controls themselves.
 */

/* ---------------------------------------------------------------- header -- */

export function HomeHeader({
  place,
  headline,
  actions,
}: {
  place: string;
  headline: string;
  actions: { href: string; label: string; icon: IconType; primary?: boolean }[];
}): React.ReactElement {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink-2)]">
          <LuCalendar aria-hidden="true" />
          {place}
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold leading-display tracking-tight text-[var(--color-ink)] sm:text-2xl">
          {headline}
        </h1>
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Link
            key={a.label}
            href={a.href}
            className={buttonClassName({
              variant: a.primary ? "primary" : "surface",
            })}
          >
            {a.label}
            <Icon icon={a.icon} className="text-base" />
          </Link>
        ))}
      </div>
    </header>
  );
}

/* ----------------------------------------------------------------- stats -- */

export interface Stat {
  label: string;
  icon: IconType;
  value: string;
  note: string;
  /** Both halves must be real. A tile with nothing to measure gets no ring. */
  meter?: { value: number; total: number; tone?: "ok" | "warn" };
  /** up: something was added. caution: something is waiting on the manager.
   *  bad: something is late. muted: nothing to count yet. */
  tone?: "up" | "caution" | "bad" | "muted";
  /** The page the number is about: a card is the way to it. */
  href: string;
}

/** Four numbers the owner acts on, each on its own card: how trained the team
 *  is, who is late, who has not joined, and what the library is missing. Each
 *  card opens the page its number is about. */
export function StatStrip({ stats }: { stats: Stat[] }): React.ReactElement {
  return (
    <ul
      className={`grid grid-cols-2 gap-3 sm:gap-4 ${stats.length > 2 ? "lg:grid-cols-4" : ""}`}
    >
      {stats.map((s) => (
        <li key={s.label} className="min-w-0">
          <Link
            href={s.href}
            className="flex h-full min-w-0 flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4 py-3 shadow-e1 transition-colors duration-[var(--dur)] ease-[var(--ease)] hover:border-[var(--color-line-hover)] sm:px-5 sm:py-4"
          >
            {/* The icon sits on the label, not in a grey tile of its own: four cards
              each carrying an identical rounded tile is the shape that makes a
              dashboard read as generated rather than designed. */}
            <span className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-2)]">
              <Icon
                icon={s.icon}
                className="text-base text-[var(--color-ink-3)]"
              />
              {s.label}
              {/* How full, as a mark on the label's line. Beside the figure it took
                the room the note needed and pushed it onto a second line, so this
                card came out taller than the three beside it. */}
              {s.meter ? (
                <span className="ml-auto">
                  <Meter
                    value={s.meter.value}
                    total={s.meter.total}
                    tone={s.meter.tone}
                    size={20}
                    stroke={3}
                  />
                </span>
              ) : null}
            </span>
            {/* One shape for all four. The share used to be a 64px ring with the
              figure inside it, and the grid stretched the other three cards to
              that ring's height, so every card carried a band of empty white. A
              share is now a figure like the counts, with a small ring on the label
              line saying how full -- the same height as its neighbours.
              Number and note share a baseline, so a card reads as one sentence
              ("5, none added this week"); the note drops under the number only
              when the card is too narrow to hold both. */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
                {/* A tile with nothing to count says so in words. An em dash standing
                  where the number goes reads as a value that failed to load, and
                  beside the note it reads as a strikethrough. */}
                {s.value ? (
                  <span
                    className={`font-[family-name:var(--font-display)] font-bold leading-display tracking-tight text-xl ${
                      s.tone === "muted"
                        ? "text-[var(--color-ink-3)]"
                        : "text-[var(--color-ink)]"
                    }`}
                  >
                    {s.value}
                  </span>
                ) : null}
                <span
                  className={`flex min-w-0 items-baseline gap-1 leading-meta ${s.value ? "text-sm" : "text-md"} ${
                    s.tone === "bad"
                      ? "font-semibold text-[var(--color-bad)]"
                      : s.tone === "caution"
                        ? "font-semibold text-[var(--color-warn-ink)]"
                        : s.tone === "up"
                          ? "font-semibold text-[var(--color-ink)]"
                          : "text-[var(--color-ink-2)]"
                  }`}
                >
                  {s.tone === "caution" ? (
                    <span
                      aria-hidden="true"
                      className="mr-1 size-2 shrink-0 -translate-y-0.5 rounded-full bg-[var(--color-warn)]"
                    />
                  ) : null}
                  {s.tone === "up" ? (
                    <LuArrowUp aria-hidden="true" className="shrink-0" />
                  ) : null}
                  {s.note}
                </span>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------- overview cards -- */

/* The two cards from the design canvas ("C · Full sidebar · 3 cards"): how far
 * the team's training has got, and who is on the team. The app's own type sizes,
 * the design's layout. Each card opens the page its numbers are about. */

const OVERVIEW_CARD =
  "flex h-full min-w-0 flex-col gap-4 rounded-xl border border-line-2 bg-surface px-5 py-5 transition-colors duration-[var(--dur)] ease-[var(--ease)] hover:border-line-hover sm:px-6";

function CardLabel({
  icon,
  children,
}: {
  icon: IconType;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <span className="flex items-center gap-2 text-sm font-semibold text-ink-2">
      <Icon icon={icon} className="text-base text-ink-3" />
      {children}
    </span>
  );
}

function LegendRow({
  swatch,
  label,
  value,
}: {
  swatch: string;
  label: string;
  value: number;
}): React.ReactElement {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={`size-3 shrink-0 rounded-xs ${swatch}`}
      />
      <span className="flex-1 text-ink-2">{label}</span>
      <b className="font-semibold text-ink">{value}</b>
    </li>
  );
}

export function TrainingCompletionCard({
  href,
  icon,
  label,
  done,
  open,
  overdue,
  copy,
  isBlurred = false,
}: {
  href: string;
  icon: IconType;
  label: string;
  done: number;
  open: number;
  overdue: number;
  copy: {
    complete: string;
    legendComplete: string;
    legendOpen: string;
    legendOverdue: string;
    aria: string;
  };
  isBlurred?: boolean;
}): React.ReactElement {
  const total = done + open + overdue;
  const pct = total ? Math.round((done / total) * 100) : 0;
  // Ring segments in drawing order: complete, to do, overdue.
  const R = 40;
  const C = 2 * Math.PI * R;
  const parts = [
    { value: done, stroke: "stroke-ok" },
    { value: open, stroke: "stroke-warn" },
    { value: overdue, stroke: "stroke-bad" },
  ];
  let start = 0;
  const arcs = parts.map((p) => {
    const len = total ? (p.value / total) * C : 0;
    const arc = { ...p, len, start };
    start += len;
    return arc;
  });

  const content = (
    <Link href={href} className={OVERVIEW_CARD}>
      <CardLabel icon={icon}>{label}</CardLabel>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <div className="relative shrink-0">
          <svg
            width="120"
            height="120"
            viewBox="0 0 104 104"
            role="img"
            aria-label={copy.aria}
            className="-rotate-90"
          >
            <circle
              cx="52"
              cy="52"
              r={R}
              fill="none"
              strokeWidth="8"
              className="stroke-panel-2"
            />
            {arcs.map((a) =>
              a.len > 0 ? (
                <circle
                  key={a.stroke}
                  cx="52"
                  cy="52"
                  r={R}
                  fill="none"
                  strokeWidth="8"
                  strokeDasharray={`${a.len} ${C - a.len}`}
                  strokeDashoffset={-a.start}
                  className={a.stroke}
                />
              ) : null,
            )}
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center leading-heading">
            <b className="font-[family-name:var(--font-display)] text-lg font-bold text-ink">
              {pct}%
            </b>
            <span className="text-xs text-ink-2">{copy.complete}</span>
          </span>
        </div>
        <ul className="flex min-w-field-xs flex-1 flex-col gap-2 text-sm">
          <LegendRow swatch="bg-ok" label={copy.legendComplete} value={done} />
          <LegendRow swatch="bg-warn" label={copy.legendOpen} value={open} />
          <LegendRow
            swatch="bg-bad"
            label={copy.legendOverdue}
            value={overdue}
          />
        </ul>
      </div>
    </Link>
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

export function TeamCard({
  href,
  icon,
  label,
  total,
  joined,
  invited,
  people,
  copy,
  isBlurred = false,
}: {
  href: string;
  icon: IconType;
  label: string;
  total: number;
  joined: number;
  invited: number;
  /** The first few people, in display order, with their illustrated face. */
  people: { key: string; name: string; avatar: string }[];
  copy: {
    summary: string;
    invited: string;
    allJoined: string;
    barAria: string;
  };
  isBlurred?: boolean;
}): React.ReactElement {
  const SHOWN = 5;
  const pct = total ? Math.round((joined / total) * 100) : 0;
  const rest = Math.max(0, total - SHOWN);

  const content = (
    <Link href={href} className={OVERVIEW_CARD}>
      <CardLabel icon={icon}>{label}</CardLabel>
      <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-[family-name:var(--font-display)] text-xl font-bold leading-display tracking-tight text-ink">
          {total}
        </span>
        {total > 0 ? (
          <span className="text-sm text-ink-2">{copy.summary}</span>
        ) : (
          <span className="text-sm text-ink-2">
            {copy.summary.split("·")[0]?.trim()}
          </span>
        )}
      </span>
      {people.length ? (
        <span aria-hidden="true" className="flex items-center">
          {people.slice(0, SHOWN).map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p.key}
              src={p.avatar}
              alt=""
              title={p.name}
              width={40}
              height={40}
              className={`size-10 shrink-0 rounded-full border-2 border-surface bg-panel ${i ? "-ml-2" : ""}`}
            />
          ))}
          {rest ? (
            <span className="-ml-2 flex size-10 items-center justify-center rounded-full border-2 border-surface bg-panel text-xs font-semibold text-ink-2">
              +{rest}
            </span>
          ) : null}
        </span>
      ) : null}
      {total > 0 ? (
        <span
          role="img"
          aria-label={copy.barAria}
          className="flex h-2 overflow-hidden rounded-full bg-panel-2"
        >
          <span className="bg-ok" style={{ width: `${pct}%` }} />
        </span>
      ) : null}
      <span
        className={`text-sm ${invited ? "font-semibold text-warn-ink" : "text-ink-2"}`}
      >
        {invited ? copy.invited : copy.allJoined}
      </span>
    </Link>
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

export function LibraryHealthCard({
  href,
  icon,
  label,
  bilingual,
  missingSpanish,
  drafts,
  copy,
  isBlurred = false,
}: {
  href: string;
  icon: IconType;
  label: string;
  /** Published, in both languages. */
  bilingual: number;
  /** Published, Spanish still missing. */
  missingSpanish: number;
  drafts: number;
  copy: {
    summary: string;
    legendBilingual: string;
    legendMissing: string;
    legendDraft: string;
    barAria: string;
  };
  isBlurred?: boolean;
}): React.ReactElement {
  const total = bilingual + missingSpanish + drafts;
  const pct = total ? Math.round((bilingual / total) * 100) : 0;
  const segments = [
    { key: "ok", value: bilingual, fill: "bg-ok" },
    { key: "warn", value: missingSpanish, fill: "bg-warn" },
    { key: "draft", value: drafts, fill: "bg-line-hover" },
  ].filter((s) => s.value > 0);

  const content = (
    <Link href={href} className={OVERVIEW_CARD}>
      <CardLabel icon={icon}>{label}</CardLabel>
      <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-[family-name:var(--font-display)] text-xl font-bold leading-display tracking-tight text-ink">
          {pct}%
        </span>
        <span className="text-sm text-ink-2">{copy.summary}</span>
      </span>
      <span
        role="img"
        aria-label={copy.barAria}
        className="flex h-2 gap-0_5 overflow-hidden rounded-full bg-panel-2"
      >
        {segments.map((s) => (
          <span key={s.key} className={s.fill} style={{ flexGrow: s.value }} />
        ))}
      </span>
      <ul className="flex flex-col gap-2 text-sm">
        <LegendRow
          swatch="bg-ok"
          label={copy.legendBilingual}
          value={bilingual}
        />
        <LegendRow
          swatch="bg-warn"
          label={copy.legendMissing}
          value={missingSpanish}
        />
        <LegendRow
          swatch="bg-line-hover"
          label={copy.legendDraft}
          value={drafts}
        />
      </ul>
    </Link>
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

function Thumb({
  src,
  icon,
  initials,
  small,
}: {
  src?: string;
  icon?: IconType;
  initials?: string;
  tint?: boolean;
  small?: boolean;
}): React.ReactElement {
  if (src) {
    // Covers are posters: a title across the top and a light margin round the
    // edge. At 48px the whole poster read as a small picture in a pale frame, so
    // the thumbnail crops in on the middle of it, where the subject is.
    return (
      <span
        className={`${small ? "size-10" : "size-12"} shrink-0 overflow-hidden rounded-[var(--radius-md)]`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="size-full origin-[50%_60%] scale-[1.6] object-cover"
        />
      </span>
    );
  }
  if (initials)
    return <Avatar initials={initials} size={small ? "sm" : "md"} />;
  return (
    <span
      aria-hidden="true"
      className={`flex ${small ? "size-10" : "size-12"} shrink-0 items-center justify-center rounded-[var(--radius-md)] ${"bg-[var(--color-panel)] text-[var(--color-ink-2)]"}`}
    >
      <Icon icon={icon ?? LuFileText} className="text-lg" />
    </span>
  );
}

/* ------------------------------------------------------------- attention -- */

export interface GroupCopy {
  title: string;
  action: string;
  tone: "warn" | "bad" | "ink";
}

const TONE_DOT: Record<GroupCopy["tone"], string> = {
  warn: "bg-[var(--color-warn)]",
  bad: "bg-[var(--color-bad-fill)]",
  ink: "bg-[var(--color-ink-3)]",
};

/**
 * A row's action is neutral, always — including the drafts group, which used to
 * take the peach secondary.
 *
 * Peach said "this one matters more", but the row is not what matters: the group
 * is, and the group already says so with its dot, its heading and its place in
 * the order. Five peach pills down a card are five claims of "most important" on
 * one screen, and the screen has exactly one of those — Continue, on the resume
 * line. Same reason the library's row actions are neutral.
 */
function AttentionRow({
  item,
  action,
}: {
  item: AttentionItem;
  action: string;
}): React.ReactElement {
  return (
    // The same row as Team training's: 40px mark, 16px name, one meta line.
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--color-line)] py-3 last:border-b-0">
      <Thumb
        src={item.image?.src}
        icon={item.icon}
        initials={item.initials}
        small
      />
      <div className="min-w-0 flex-1 basis-[var(--field-md)]">
        <p className="font-semibold text-[var(--color-ink)]">{item.title}</p>
        <p className="text-sm leading-meta text-[var(--color-ink-2)]">
          {item.meta.join(" · ")}
        </p>
      </div>
      <Link href={item.href} className="ml-12 sm:ml-0">
        <Button type="button" variant="neutral" size="sm">
          {action}
          <span className="sr-only">: {item.title}</span>
        </Button>
      </Link>
    </li>
  );
}

export function AttentionList({
  heading,
  groups,
  copy,
  empty,
  isBlurred = false,
}: {
  heading: string;
  groups: AttentionGroup[];
  copy: Record<AttentionGroup["kind"], GroupCopy>;
  empty: { title: string; body: string };
  isBlurred?: boolean;
}): React.ReactElement {
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const content = (
    <section
      aria-labelledby="attn-h"
      className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4 py-5 shadow-e1 sm:px-6 sm:py-6"
    >
      <div className="flex items-center gap-3">
        <h2
          id="attn-h"
          className="text-lg font-semibold leading-heading tracking-snug text-[var(--color-ink)]"
        >
          {heading}
        </h2>
        {total > 0 ? <CountBadge tone="warn">{total}</CountBadge> : null}
      </div>

      {groups.length === 0 ? (
        <p className="mt-4 flex items-start gap-3">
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
        groups.map((g, i) => {
          const c = copy[g.kind];
          return (
            <div
              key={g.kind}
              className={
                i === 0
                  ? "mt-5"
                  : "mt-2 border-t border-[var(--color-line)] pt-5"
              }
            >
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-2)]">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${TONE_DOT[c.tone]}`}
                />
                {c.title}
                <CountBadge
                  tone={
                    c.tone === "bad"
                      ? "bad"
                      : c.tone === "warn"
                        ? "warn"
                        : "info"
                  }
                >
                  {g.items.length}
                </CountBadge>
              </h3>
              <ul className="mt-1">
                {g.items.map((it) => (
                  <AttentionRow key={it.key} item={it} action={c.action} />
                ))}
              </ul>
            </div>
          );
        })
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

/* ---------------------------------------------------------------- recent -- */

/** One card in "Recently updated" — a procedure or a course, normalized to
 *  the same chrome so the section reads as one list of things, not two. */
export interface RecentCard {
  key: string;
  href: string;
  title: string;
  meta: string;
  statusLabel: string;
  statusTone?: "ok" | "neutral";
  cover?: { src: string; alt: string };
  icon?: IconType;
  /** The small badge above the title (category for procedures, "Course" for
   *  courses). Null/undefined = no badge. */
  badgeLabel?: string | null;
  badgeIcon?: IconType;
}

/**
 * The library and courses at a glance, with their photographs: the one part of
 * the home that shows the restaurant rather than a to-do list. Last on the
 * page, because nothing in it asks anything of the manager.
 */
export function RecentSection({
  heading,
  seeAll,
  seeAllHref,
  cards,
  isBlurred = false,
}: {
  heading: string;
  seeAll: string;
  seeAllHref: string;
  cards: RecentCard[];
  isBlurred?: boolean;
}): React.ReactElement | null {
  if (cards.length === 0) return null;

  const content = (
    <section aria-labelledby="recent-h">
      <div className="flex items-center justify-between gap-3">
        <h2
          id="recent-h"
          className="text-lg font-semibold leading-heading tracking-snug text-[var(--color-ink)]"
        >
          {heading}
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex min-h-tap-admin shrink-0 items-center gap-1 text-sm font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
        >
          {seeAll}
          <LuChevronRight aria-hidden="true" />
        </Link>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          return (
            <li key={c.key}>
              <Link
                href={c.href}
                className="flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] shadow-e1"
              >
                <span className="relative flex aspect-video items-center justify-center overflow-hidden bg-[var(--color-panel)]">
                  {c.cover ? (
                    // Fills the card, anchored to the top: these covers carry their
                    // own title across the top, so what gets cropped is the floor,
                    // not the heading.
                    <img
                      src={c.cover.src}
                      alt=""
                      className="size-full object-cover object-center"
                    />
                  ) : (
                    <Icon
                      icon={c.icon ?? LuFileText}
                      className="text-3xl text-[var(--color-ink-3)]"
                    />
                  )}
                  <StatusPill
                    tone={c.statusTone === "ok" ? "ok" : "neutral"}
                    withDot
                    className="absolute left-3 top-3 font-semibold shadow-e1"
                  >
                    {c.statusLabel}
                  </StatusPill>
                </span>
                <span className="flex flex-1 flex-col p-4">
                  {/* On a card the badge stands alone above the title, so it is
                      a badge and wears the badge shape. In a list row it sits in a
                      meta sentence — "Station Procedures · EN/ES · Updated Sep 4" —
                      where a badge would be a box around one word of a line. */}
                  {c.badgeLabel ? (
                    <StatusPill tone="info" className="self-start gap-2">
                      {c.badgeIcon ? (
                        <Icon icon={c.badgeIcon} className="text-base" />
                      ) : null}
                      {c.badgeLabel}
                    </StatusPill>
                  ) : null}
                  <span className="mt-3 block text-md font-semibold leading-heading text-[var(--color-ink)]">
                    {c.title}
                  </span>
                  <span className="mt-auto block pt-2 text-sm text-[var(--color-ink-2)]">
                    {c.meta}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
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
