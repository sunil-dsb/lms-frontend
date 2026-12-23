import * as React from "react";
import Link from "next/link";
import { LuArrowRight, LuArrowUp, LuCalendar } from "react-icons/lu";
import { Icon } from "@/components/ui/icon";
import { Meter } from "@/components/ui/meter";
import { buttonClassName } from "@/components/ui/button";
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
