import * as React from "react";
import Link from "next/link";
import type { AttentionGroup, AttentionItem } from "./home-data";
import { LuCheck, LuFileText } from "react-icons/lu";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { CountBadge } from "@/components/ui/status-pill";
import { Button } from "@/components/ui/button";
import type { IconType } from "react-icons";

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

export const TONE_DOT: Record<GroupCopy["tone"], string> = {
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
