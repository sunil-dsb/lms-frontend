import * as React from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { IconType } from "react-icons";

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
