"use client";

import * as React from "react";

interface DiffToken {
  text: string;
  type: "same" | "removed" | "added";
}

function computeWordDiff(before: string, after: string): DiffToken[] {
  const a = before.split(/(\s+)/);
  const b = after.split(/(\s+)/);
  const m = a.length;
  const n = b.length;

  // Guard against very long strings; fall back to simple before/after
  if (m * n > 40000) {
    return [
      { text: before, type: "removed" },
      { text: " ", type: "same" },
      { text: after, type: "added" },
    ];
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? 1 + dp[i + 1][j + 1]
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const tokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      tokens.push({ text: a[i], type: "same" });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      tokens.push({ text: a[i], type: "removed" });
      i++;
    } else {
      tokens.push({ text: b[j], type: "added" });
      j++;
    }
  }
  while (i < m) {
    tokens.push({ text: a[i++], type: "removed" });
  }
  while (j < n) {
    tokens.push({ text: b[j++], type: "added" });
  }
  return tokens;
}

export function InlineWordDiff({
  before,
  after,
  beforeLabel = "Before",
  nowLabel = "Now",
}: {
  before: string;
  after: string;
  beforeLabel?: string;
  nowLabel?: string;
}): React.ReactElement {
  const tokens = React.useMemo(
    () => computeWordDiff(before, after),
    [before, after],
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[var(--color-ink-3)]">
        <span className="rounded bg-[var(--color-bad-tint)] px-2 py-1 text-[var(--color-bad)] line-through">
          {beforeLabel}
        </span>
        <span>→</span>
        <span className="rounded bg-[var(--color-ok-tint)] px-2 py-1 text-[var(--color-ok)]">
          {nowLabel}
        </span>
      </div>
      <p className="whitespace-pre-wrap leading-relaxed">
        {tokens.map((tok, idx) => {
          if (tok.type === "removed") {
            return (
              <del
                key={idx}
                className="rounded bg-[var(--color-bad-tint)] px-1 text-[var(--color-bad)] line-through"
              >
                {tok.text}
              </del>
            );
          }
          if (tok.type === "added") {
            return (
              <ins
                key={idx}
                className="rounded bg-[var(--color-ok-tint)] px-1 font-medium text-[var(--color-ok)] no-underline"
              >
                {tok.text}
              </ins>
            );
          }
          return <React.Fragment key={idx}>{tok.text}</React.Fragment>;
        })}
      </p>
    </div>
  );
}
