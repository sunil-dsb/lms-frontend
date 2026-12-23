import type { StatusTone } from "@/components/ui/status-pill";
import type {
  AuditAction,
  AuditChanges,
  AuditItemType,
} from "@/services/audit/types";

/**
 * Rows whose diff came back empty (legacy no-op saves, action-only entries)
 * have nothing to expand into — no chevron, no toggle, no dead-end
 * "No field-level changes recorded." panel.
 */
export function hasFieldChanges(changes: AuditChanges | null): boolean {
  return Boolean(changes && Object.keys(changes).length > 0);
}

type DocBlock = {
  id?: string;
  kind?: string;
  text?: { en?: string; es?: string };
  body?: { en?: string; es?: string };
  steps?: Array<{ id?: string; body?: { en?: string; es?: string } }>;
  alt?: { en?: string; es?: string };
};

function parseBlocks(val: unknown): DocBlock[] | null {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    const maybe = (val as { blocks?: unknown }).blocks;
    if (Array.isArray(maybe)) return maybe as DocBlock[];
  }
  if (
    typeof val === "string" &&
    val.startsWith("{") &&
    val.includes('"blocks"')
  ) {
    try {
      const parsed = JSON.parse(val) as { blocks?: unknown };
      if (Array.isArray(parsed?.blocks)) return parsed.blocks as DocBlock[];
    } catch {
      return null;
    }
  }
  return null;
}

function blockToText(block: DocBlock | undefined, isEs: boolean): string {
  if (!block) return isEs ? "Ninguno" : "None";
  const lang = isEs ? "es" : "en";
  const fallback = isEs ? "en" : "es";
  if (block.text) {
    return (
      block.text[lang] || block.text[fallback] || `[${block.kind ?? "heading"}]`
    );
  }
  if (block.body) {
    return (
      block.body[lang] || block.body[fallback] || `[${block.kind ?? "text"}]`
    );
  }
  if (Array.isArray(block.steps)) {
    return block.steps
      .map(
        (s, idx) => `${idx + 1}. ${s.body?.[lang] || s.body?.[fallback] || ""}`,
      )
      .join(" | ");
  }
  if (block.alt) {
    return (
      block.alt[lang] || block.alt[fallback] || `[${block.kind ?? "image"}]`
    );
  }
  return `[${block.kind ?? "block"}]`;
}

/**
 * Date filters work in the admin's own days. The inputs hold local
 * YYYY-MM-DD strings; the API gets the exact start / end instant of that
 * local day. (toISOString().slice(0, 10) gave the UTC date, which is the day
 * before for anyone east of UTC, and the server read bare dates as UTC days.)
 */
export function localDayString(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function localDayStartIso(day: string): string {
  return new Date(`${day}T00:00:00`).toISOString();
}

export function localDayEndIso(day: string): string {
  return new Date(`${day}T23:59:59.999`).toISOString();
}

function trimCommonPrefix(a: string, b: string): { from: string; to: string } {
  let i = 0;
  const minLen = Math.min(a.length, b.length);
  while (i < minLen && a[i] === b[i]) i++;
  // Step back to word boundary if we trimmed a long prefix
  if (i > 40) {
    const spaceIdx = a.lastIndexOf(" ", i - 15);
    const cut = spaceIdx > 0 ? spaceIdx + 1 : i - 15;
    const f = `…${a.slice(cut)}`;
    const t = `…${b.slice(cut)}`;
    return {
      from: f.length > 180 ? `${f.slice(0, 179)}…` : f,
      to: t.length > 180 ? `${t.slice(0, 179)}…` : t,
    };
  }
  return {
    from: a.length > 180 ? `${a.slice(0, 179)}…` : a,
    to: b.length > 180 ? `${b.slice(0, 179)}…` : b,
  };
}

export function getChangedBlockDiffs(
  fromVal: unknown,
  toVal: unknown,
  isEs: boolean,
): Array<{ label: string; fromText: string; toText: string }> | null {
  const fromBlocks = parseBlocks(fromVal);
  const toBlocks = parseBlocks(toVal);
  if (!fromBlocks || !toBlocks) return null;

  const maxLen = Math.max(fromBlocks.length, toBlocks.length);
  const diffs: Array<{ label: string; fromText: string; toText: string }> = [];
  for (let i = 0; i < maxLen; i++) {
    const fb = fromBlocks[i];
    const tb = toBlocks[i];
    if (JSON.stringify(fb) === JSON.stringify(tb)) continue;

    const kind = tb?.kind ?? fb?.kind ?? "block";
    const blockNum = i + 1;

    // If both are method blocks with steps, diff individual steps so only changed steps show
    if (
      kind === "method" &&
      Array.isArray(fb?.steps) &&
      Array.isArray(tb?.steps)
    ) {
      const lang = isEs ? "es" : "en";
      const fallback = isEs ? "en" : "es";
      const maxSteps = Math.max(fb.steps.length, tb.steps.length);
      let pushedStep = false;
      for (let s = 0; s < maxSteps; s++) {
        const fs = fb.steps[s];
        const ts = tb.steps[s];
        if (JSON.stringify(fs) === JSON.stringify(ts)) continue;
        const rawFrom =
          fs?.body?.[lang] ||
          fs?.body?.[fallback] ||
          (isEs ? "Ninguno" : "None");
        const rawTo =
          ts?.body?.[lang] ||
          ts?.body?.[fallback] ||
          (isEs ? "Ninguno" : "None");
        if (rawFrom === rawTo) continue;
        const { from, to } = trimCommonPrefix(rawFrom, rawTo);
        diffs.push({
          label: isEs
            ? `Bloque ${blockNum} · Paso ${s + 1}`
            : `Block ${blockNum} · Step ${s + 1}`,
          fromText: from,
          toText: to,
        });
        pushedStep = true;
      }
      if (pushedStep) continue;
    }

    const rawFrom = blockToText(fb, isEs);
    const rawTo = blockToText(tb, isEs);
    if (rawFrom === rawTo) continue;
    const { from, to } = trimCommonPrefix(rawFrom, rawTo);
    const kindLabel = kind.charAt(0).toUpperCase() + kind.slice(1);
    diffs.push({
      label: isEs
        ? `Bloque ${blockNum} (${kindLabel})`
        : `Block ${blockNum} (${kindLabel})`,
      fromText: from,
      toText: to,
    });
  }
  return diffs.length > 0 ? diffs : null;
}

export type QuestionDiffRow =
  | { kind: "added"; index: number; text: string }
  | { kind: "removed"; index: number; text: string }
  | { kind: "changed"; index: number; fromText: string; toText: string };

/**
 * Align two summarized question lists so the audit log can say *which*
 * questions changed instead of dumping two opaque quiz ids. Uses a small LCS
 * so inserting one question does not mark every later question as edited;
 * adjacent add/remove pairs are reported as a changed question.
 */
export function getQuestionDiffs(
  fromVal: unknown,
  toVal: unknown,
): QuestionDiffRow[] | null {
  if (!Array.isArray(fromVal) || !Array.isArray(toVal)) return null;
  const from = fromVal.map((v) => String(v));
  const to = toVal.map((v) => String(v));
  const n = from.length;
  const m = to.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array<number>(m + 1).fill(0),
  );
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        from[i] === to[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const ops: Array<
    | { kind: "equal" }
    | { kind: "remove"; fromIndex: number }
    | { kind: "add"; toIndex: number }
  > = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (from[i] === to[j]) {
      ops.push({ kind: "equal" });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ kind: "remove", fromIndex: i });
      i++;
    } else {
      ops.push({ kind: "add", toIndex: j });
      j++;
    }
  }
  while (i < n) ops.push({ kind: "remove", fromIndex: i++ });
  while (j < m) ops.push({ kind: "add", toIndex: j++ });

  const rows: QuestionDiffRow[] = [];
  for (let k = 0; k < ops.length;) {
    if (ops[k].kind === "equal") {
      k++;
      continue;
    }
    const removed: number[] = [];
    const added: number[] = [];
    while (k < ops.length && ops[k].kind !== "equal") {
      const op = ops[k];
      if (op.kind === "remove") removed.push(op.fromIndex);
      else if (op.kind === "add") added.push(op.toIndex);
      k++;
    }
    const paired = Math.min(removed.length, added.length);
    for (let p = 0; p < paired; p++) {
      rows.push({
        kind: "changed",
        index: added[p],
        fromText: from[removed[p]],
        toText: to[added[p]],
      });
    }
    for (let p = paired; p < removed.length; p++) {
      rows.push({
        kind: "removed",
        index: removed[p],
        text: from[removed[p]],
      });
    }
    for (let p = paired; p < added.length; p++) {
      rows.push({
        kind: "added",
        index: added[p],
        text: to[added[p]],
      });
    }
  }
  return rows.length > 0 ? rows : null;
}

export function formatWhen(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale === "es" ? "es-MX" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export interface AuditLabels {
  heading: string;
  empty: string;
  emptyBody: string;
  loading: string;
  thWhen: string;
  thWho: string;
  thAction: string;
  thWhat: string;
  thChanges: string;
  filterType: string;
  filterAction: string;
  filterAll: string;
  clearFilter: string;
  fromLabel: string;
  toLabel: string;
  yes: string;
  no: string;
  /** Localized values for diffed status fields (draft/published/…). */
  status: Record<string, string>;
  questionLabel: string;
  questionAdded: string;
  questionRemoved: string;
  questionChanged: string;
  searchLabel: string;
  searchPlaceholder: string;
  changesNone: string;
  removedQuiz: string;
  removedProcedure: string;
  retry: string;
  noAccessTitle: string;
  noAccessBody: string;
  noAccessBack: string;
  itemType: Record<AuditItemType, string>;
  action: Record<string, string>;
  field: Record<string, string>;
}

export const ITEM_TYPES: readonly (AuditItemType | "all")[] = [
  "all",
  "course",
  "chapter",
  "quiz",
  "procedure",
  "assignment",
  "station",
  "location",
  "job",
];

export const ACTIONS: readonly (AuditAction | "all")[] = [
  "all",
  "create",
  "update",
  "delete",
  "publish",
  "archive",
  "unarchive",
  "assign",
  "unassign",
  "reorder",
  "override",
  "revoke_override",
];

export const PAGE_SIZE = 20;

/** Lifecycle actions read as good news, destructive ones as bad. */
export const ACTION_TONE: Record<string, StatusTone> = {
  create: "ok",
  publish: "ok",
  unarchive: "ok",
  assign: "info",
  unassign: "warn",
  update: "neutral",
  reorder: "neutral",
  archive: "warn",
  delete: "bad",
  override: "warn",
  revoke_override: "neutral",
};
