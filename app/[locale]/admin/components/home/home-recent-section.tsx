import * as React from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { StatusPill } from "@/components/ui/status-pill";
import { LuChevronRight, LuFileText } from "react-icons/lu";
import type { IconType } from "react-icons";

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
