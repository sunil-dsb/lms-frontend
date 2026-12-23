"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LuSearch,
  LuX,
  LuRotateCcw,
  LuChevronDown,
  LuChevronRight,
  LuLockKeyhole,
} from "react-icons/lu";
import { Card, CardContent } from "@/components/ui/card";
import { Button, buttonClassName } from "@/components/ui/button";
import { ApiException } from "@/lib/errors";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";
import { FilterChips } from "@/components/ui/filter-chips";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { StatusPill, type StatusTone } from "@/components/ui/status-pill";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { listQuizRefs, type QuizRef } from "@/lib/api/library";
import { useAuditLogs } from "@/services/audit/hooks";
import { useStations } from "@/services/stations/hooks";
import { useEmployees } from "@/services/employees/hooks";
import { useAllSubcategories } from "@/services/categories/hooks";
import type {
  AuditAction,
  AuditChanges,
  AuditItemType,
  AuditLogRow,
} from "@/services/audit/types";

/**
 * Rows whose diff came back empty (legacy no-op saves, action-only entries)
 * have nothing to expand into — no chevron, no toggle, no dead-end
 * "No field-level changes recorded." panel.
 */
function hasFieldChanges(changes: AuditChanges | null): boolean {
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
function localDayString(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function localDayStartIso(day: string): string {
  return new Date(`${day}T00:00:00`).toISOString();
}

function localDayEndIso(day: string): string {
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

function getChangedBlockDiffs(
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

type QuestionDiffRow =
  | { kind: "added"; index: number; text: string }
  | { kind: "removed"; index: number; text: string }
  | { kind: "changed"; index: number; fromText: string; toText: string };

/**
 * Align two summarized question lists so the audit log can say *which*
 * questions changed instead of dumping two opaque quiz ids. Uses a small LCS
 * so inserting one question does not mark every later question as edited;
 * adjacent add/remove pairs are reported as a changed question.
 */
function getQuestionDiffs(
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

interface AuditLabels {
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

interface AuditClientTableProps {
  locale: string;
  initialItemType?: AuditItemType | "all";
  initialSearch?: string;
  labels: AuditLabels;
}

const ITEM_TYPES: readonly (AuditItemType | "all")[] = [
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

const ACTIONS: readonly (AuditAction | "all")[] = [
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

const PAGE_SIZE = 20;

/** Lifecycle actions read as good news, destructive ones as bad. */
const ACTION_TONE: Record<string, StatusTone> = {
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

export function AuditClientTable({
  locale,
  initialItemType = "all",
  initialSearch = "",
  labels,
}: AuditClientTableProps): React.ReactElement {
  const router = useRouter();
  const isEs = locale === "es";

  const [itemType, setItemType] = React.useState<AuditItemType | "all">(
    initialItemType,
  );
  const [action, setAction] = React.useState<AuditAction | "all">("all");
  const [datePreset, setDatePreset] = React.useState<string>("all");
  const [search, setSearch] = React.useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = React.useState(initialSearch);
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  // Typing should not fire a request per keystroke — the query runs on the
  // debounced copy instead.
  React.useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(id);
  }, [search]);

  // Sync filter changes to URL search params without hard reloads
  React.useEffect(() => {
    const params = new URLSearchParams();
    if (itemType !== "all") params.set("itemType", itemType);
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
    const qs = params.toString();
    const nextUrl = `/${locale}/admin/audit${qs ? `?${qs}` : ""}`;
    window.history.replaceState(null, "", nextUrl);
  }, [itemType, debouncedSearch, locale]);

  const filters = React.useMemo(
    () => ({
      itemType,
      action,
      search: debouncedSearch,
      from: from ? localDayStartIso(from) : undefined,
      to: to ? localDayEndIso(to) : undefined,
      page,
    }),
    [itemType, action, debouncedSearch, from, to, page],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAuditLogs(filters);

  // The diff stores raw field values — station ids, assigned-user ids, a
  // subcategory id and quiz ids among them. Map them to names the admin
  // recognises; anything missing (deleted record, >200 employees) falls back
  // to the raw value, so the entry still says what changed rather than showing
  // nothing.
  const { data: stations } = useStations();
  const { employees } = useEmployees();
  const { data: subcategories } = useAllSubcategories();
  const { data: quizData } = useQuery({
    queryKey: ["quizzes", "audit-ref-map"],
    queryFn: listQuizRefs,
    staleTime: 5 * 60 * 1000,
  });

  const quizRefById = React.useMemo(() => {
    const map = new Map<string, QuizRef>();
    for (const q of quizData ?? []) map.set(q.id, q);
    return map;
  }, [quizData]);

  const nameById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const s of stations ?? []) map.set(s.id, s.name);
    for (const e of employees ?? []) map.set(e.id, e.name);
    for (const sc of subcategories ?? []) {
      const name = locale === "es" ? sc.nameEs : sc.nameEn;
      map.set(sc.id, name || sc.nameEn || sc.nameEs);
    }
    for (const q of quizData ?? []) {
      const name = locale === "es" ? q.nameEs : q.nameEn;
      const resolved = name || q.nameEn || q.nameEs;
      if (resolved) map.set(q.id, resolved);
    }
    return map;
  }, [stations, employees, subcategories, quizData, locale]);

  /** One before/after value as it should read: names, localized words, no raw ids. */
  const formatValue = React.useCallback(
    (value: unknown, field?: string): string => {
      if (value === null || value === undefined || value === "")
        return isEs ? "Ninguno" : "None";
      if (typeof value === "boolean") return value ? labels.yes : labels.no;
      if (Array.isArray(value)) {
        // If the array contains null/undefined alongside valid values, filter them out so we don't display "—, Nov 25, 2026"
        const cleanValues = value.filter(
          (v) => v !== null && v !== undefined && v !== "",
        );
        const targetList = cleanValues.length > 0 ? cleanValues : value;
        if (targetList.length === 0) return "—";
        // Array of objects (the content blocks of a procedure): the objects
        // ARE the document body — a count is the only shape that reads.
        if (targetList.some((v) => v !== null && typeof v === "object")) {
          return String(targetList.length);
        }
        const joined = targetList
          .map((v) => {
            if (v === null || v === undefined || v === "") return "—";
            if (
              typeof v === "string" &&
              /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?/.test(v)
            ) {
              const d = new Date(v);
              if (!Number.isNaN(d.getTime())) {
                return d.toLocaleString(isEs ? "es-MX" : "en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: v.includes("T") ? "2-digit" : undefined,
                  minute: v.includes("T") ? "2-digit" : undefined,
                });
              }
            }
            const s = String(v);
            return nameById.get(s) ?? labels.status[s] ?? s;
          })
          .join(", ");
        return joined.length > 96 ? `${joined.slice(0, 95)}…` : joined;
      }
      if (typeof value === "object" && value !== null) {
        const maybeBlocks = (value as { blocks?: unknown[] }).blocks;
        if (Array.isArray(maybeBlocks)) {
          const count = maybeBlocks.length;
          return isEs
            ? `${count} ${count === 1 ? "bloque" : "bloques"}`
            : `${count} ${count === 1 ? "block" : "blocks"}`;
        }
        const json = JSON.stringify(value);
        return json.length > 160 ? `${json.slice(0, 159)}…` : json;
      }
      const s = String(value);

      // Summarize JSON-encoded procedure content blocks instead of dumping raw JSON
      if (s.startsWith("{") && s.includes('"blocks"')) {
        try {
          const parsed = JSON.parse(s) as { blocks?: unknown[] };
          if (Array.isArray(parsed?.blocks)) {
            const count = parsed.blocks.length;
            return isEs
              ? `${count} ${count === 1 ? "bloque" : "bloques"}`
              : `${count} ${count === 1 ? "block" : "blocks"}`;
          }
        } catch {
          // Not valid JSON — fall through to normal formatting
        }
      }

      // Check if value is an ISO date string (e.g. overrideUntil, or a date diff)
      if (
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?/.test(value)
      ) {
        const d = new Date(value);
        if (!Number.isNaN(d.getTime())) {
          return d.toLocaleString(isEs ? "es-MX" : "en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: value.includes("T") ? "2-digit" : undefined,
            minute: value.includes("T") ? "2-digit" : undefined,
          });
        }
      }

      // Exact-match lookup: maps are keyed by opaque ids and enum words, so
      // a plain title/prose value can never collide with them.
      const resolved = nameById.get(s) ?? labels.status[s] ?? s;
      if (
        resolved === s &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          s,
        )
      ) {
        // The referenced quiz/procedure no longer exists (deleted or
        // archived), so its name cannot be resolved. A friendly label beats
        // leaking a raw UUID into the audit log.
        if (field === "quizId") return labels.removedQuiz;
        if (field === "procedureId") return labels.removedProcedure;
      }
      return resolved.length > 160 ? `${resolved.slice(0, 159)}…` : resolved;
    },
    [labels, nameById, isEs],
  );

  const actionOptions: SelectOption[] = React.useMemo(
    () =>
      ACTIONS.map((a) => ({
        value: a,
        label:
          a === "all"
            ? isEs
              ? "Todas las acciones"
              : "All actions"
            : (labels.action[a] ?? a),
      })),
    [labels, isEs],
  );

  const dateOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "all", label: isEs ? "Todo el tiempo" : "All time" },
      { value: "today", label: isEs ? "Hoy" : "Today" },
      { value: "7d", label: isEs ? "Últimos 7 días" : "Last 7 days" },
      { value: "30d", label: isEs ? "Últimos 30 días" : "Last 30 days" },
      { value: "90d", label: isEs ? "Últimos 90 días" : "Last 90 days" },
      { value: "custom", label: isEs ? "Personalizado..." : "Custom range..." },
    ],
    [isEs],
  );

  const handleDatePresetChange = (preset: string) => {
    setDatePreset(preset);
    setPage(1);
    if (preset === "all") {
      setFrom("");
      setTo("");
    } else if (preset === "today") {
      setFrom(localDayString(0));
      setTo("");
    } else if (preset === "7d") {
      setFrom(localDayString(6));
      setTo("");
    } else if (preset === "30d") {
      setFrom(localDayString(29));
      setTo("");
    } else if (preset === "90d") {
      setFrom(localDayString(89));
      setTo("");
    } else if (preset === "custom") {
      // Start the custom range from what the last preset showed, ending today,
      // so switching to it does not silently widen the results.
      setTo(localDayString(0));
    }
  };

  const auditLogs = data?.auditLogs;
  const meta = data?.meta;

  // Older course audits stored the old/new quiz ids. Once the lightweight
  // quiz refs arrive, rewrite those rows in memory: show question-level diffs
  // when question content changed, and drop the field entirely when the save
  // only re-created an identical quiz (the common case that made the log look
  // like `uuid → uuid`).
  const resolvedRows = React.useMemo(() => {
    if (!quizData || !auditLogs || auditLogs.length === 0) {
      return auditLogs ?? [];
    }
    return auditLogs.map((row) => {
      if (!row.changes) return row;
      let rewritten = false;
      const changes: AuditChanges = { ...row.changes };
      for (const [key, change] of Object.entries(changes)) {
        if (!key.endsWith("quizId")) continue;
        const fromRef =
          typeof change.from === "string"
            ? quizRefById.get(change.from)
            : undefined;
        const toRef =
          typeof change.to === "string"
            ? quizRefById.get(change.to)
            : undefined;
        if (!fromRef || !toRef) continue;

        delete changes[key];
        rewritten = true;
        if (
          JSON.stringify(fromRef.questions) !== JSON.stringify(toRef.questions)
        ) {
          const nextKey = key.endsWith(" · quizId")
            ? `${key.slice(0, -"quizId".length)}quizQuestions`
            : "quizQuestions";
          changes[nextKey] = { from: fromRef.questions, to: toRef.questions };
        }
      }
      return rewritten ? { ...row, changes } : row;
    });
  }, [auditLogs, quizData, quizRefById]);

  // Any filter change invalidates the current page — page 7 of a narrower
  // result set may not exist. Reset during render rather than in an effect:
  // React discards the current render's output and re-renders immediately.
  const filterKey = `${itemType}|${action}|${datePreset}|${debouncedSearch}|${from}|${to}`;
  const [prevFilterKey, setPrevFilterKey] = React.useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
    setExpandedId(null);
  }

  const hasFilters =
    itemType !== "all" ||
    action !== "all" ||
    datePreset !== "all" ||
    search.trim().length > 0 ||
    from.length > 0 ||
    to.length > 0;

  function clearFilters(): void {
    setItemType("all");
    setAction("all");
    setDatePreset("all");
    setSearch("");
    setFrom("");
    setTo("");
    setPage(1);
    setExpandedId(null);
    router.replace(`/${locale}/admin/audit`, { scroll: false });
  }

  /**
   * Field labels are a flat lookup, except for chapter-diff keys, which the
   * backend writes as `Chapter “Intro” · blocks` (the head carries data — a
   * chapter title — only the tail is a label). Split there, localize the
   * noun via the item type, and keep the `(#2)` marker used when two
   * chapters share a title.
   */
  const fieldLabel = (key: string): string => {
    const sep = key.indexOf(" · ");
    if (sep === -1) return labels.field[key] ?? key;

    const rawTail = key.slice(sep + 3);
    const marker = rawTail.match(/ \(#\d+\)$/)?.[0] ?? "";
    const tail = marker ? rawTail.slice(0, -marker.length) : rawTail;
    const head = key
      .slice(0, sep)
      .replace(/^Chapter /, `${labels.itemType.chapter} `);

    return `${head} · ${labels.field[tail] ?? tail}${marker}`;
  };

  if (isError && error instanceof ApiException && error.status === 403) {
    return (
      <EmptyState
        icon={LuLockKeyhole}
        title={labels.noAccessTitle}
        body={labels.noAccessBody}
        action={
          <Link
            href={`/${locale}/admin`}
            className={buttonClassName({ variant: "neutral" })}
          >
            {labels.noAccessBack}
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Entity / Item Type FilterChips (using design system .chipbar) */}
      <FilterChips
        label={labels.filterType}
        value={itemType}
        onChange={(val) => {
          setItemType(val as AuditItemType | "all");
          setPage(1);
        }}
        chips={ITEM_TYPES.map((type) => ({
          value: type,
          label:
            type === "all"
              ? labels.filterAll
              : (labels.itemType[type as AuditItemType] ?? type),
        }))}
      />

      {/* 2. Controls toolbar: search on left, action dropdown + date range on right */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Search using standard house .find component */}
        <div className="find max-w-card w-full sm:w-auto" role="search">
          <LuSearch aria-hidden="true" className="i" />
          <label className="sr-only" htmlFor="audit-search">
            {labels.searchLabel}
          </label>
          <input
            id="audit-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={labels.searchPlaceholder}
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="shrink-0 text-[var(--color-ink-3)] hover:text-[var(--color-ink)]"
            >
              <LuX aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Right filters: Action select, Date preset / custom range, Clear button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-[170px] shrink-0">
            <CustomSelect
              value={action}
              onChange={(val) => {
                setAction(val as AuditAction | "all");
                setPage(1);
              }}
              options={actionOptions}
              size="sm"
              className="h-tap-admin text-sm"
            />
          </div>

          <div className="w-[160px] shrink-0">
            <CustomSelect
              value={datePreset}
              onChange={handleDatePresetChange}
              options={dateOptions}
              size="sm"
              className="h-tap-admin text-sm"
            />
          </div>

          {datePreset === "custom" && (
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-xs text-[var(--color-ink-2)]">
                <span className="font-medium shrink-0">
                  {labels.fromLabel}:
                </span>
                <input
                  id="audit-from"
                  type="date"
                  value={from}
                  max={to || localDayString(0)}
                  onChange={(e) => {
                    setFrom(e.target.value);
                    setPage(1);
                  }}
                  className="h-tap-admin rounded-[var(--radius-md)] border border-[var(--color-line-3)] bg-[var(--color-field)] px-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-1 text-xs text-[var(--color-ink-2)]">
                <span className="font-medium shrink-0">{labels.toLabel}:</span>
                <input
                  id="audit-to"
                  type="date"
                  value={to}
                  min={from || undefined}
                  max={localDayString(0)}
                  onChange={(e) => {
                    setTo(e.target.value);
                    setPage(1);
                  }}
                  className="h-tap-admin rounded-[var(--radius-md)] border border-[var(--color-line-3)] bg-[var(--color-field)] px-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none"
                />
              </label>
            </div>
          )}

          {hasFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              icon={LuRotateCcw}
              className="h-tap-admin text-xs font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
            >
              {labels.clearFilter}
            </Button>
          ) : null}
        </div>
      </div>

      {/* 3. Table Card */}
      <Card>
        <CardContent className="p-0">
          {isLoading && !data ? (
            <AuditTableSkeleton labels={labels} />
          ) : isError ? (
            <div className="p-6">
              <EmptyState
                title={labels.empty}
                body={error instanceof Error ? error.message : labels.emptyBody}
                action={
                  <Button variant="neutral" onClick={() => void refetch()}>
                    {labels.retry}
                  </Button>
                }
              />
            </div>
          ) : resolvedRows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                compact
                icon={LuSearch}
                title={labels.empty}
                body={labels.emptyBody}
                action={
                  hasFilters ? (
                    <Button variant="neutral" onClick={clearFilters}>
                      {labels.clearFilter}
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <div
              className={cn(
                "transition-opacity duration-150",
                isFetching ? "opacity-60" : "opacity-100",
              )}
            >
              {/* Mobile: stacked entries */}
              <div className="divide-y divide-[var(--color-line)] md:hidden">
                {resolvedRows.map((row) => (
                  <AuditEntry
                    key={row.id}
                    row={row}
                    locale={locale}
                    labels={labels}
                    expanded={expandedId === row.id}
                    onToggle={() =>
                      setExpandedId(expandedId === row.id ? null : row.id)
                    }
                    fieldLabel={fieldLabel}
                    formatValue={formatValue}
                  />
                ))}
              </div>

              {/* Desktop: table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="atable w-full table-fixed min-w-[720px]">
                  <thead>
                    <tr>
                      <th className="w-[175px]">{labels.thWhen}</th>
                      <th className="w-[160px]">{labels.thWho}</th>
                      <th className="w-[115px]">{labels.thAction}</th>
                      <th>{labels.thWhat}</th>
                      <th className="w-10">
                        <span className="sr-only">{labels.thChanges}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {resolvedRows.map((row) => {
                      const expandable = hasFieldChanges(row.changes);
                      const open = expandable && expandedId === row.id;
                      return (
                        <React.Fragment key={row.id}>
                          <tr
                            onClick={
                              expandable
                                ? () =>
                                    setExpandedId(
                                      expandedId === row.id ? null : row.id,
                                    )
                                : undefined
                            }
                            className={cn(
                              "transition-colors",
                              expandable &&
                                "cursor-pointer hover:bg-[var(--color-panel)]",
                            )}
                          >
                            <td className="whitespace-nowrap text-sm text-[var(--color-ink-2)]">
                              {formatWhen(row.createdAt, locale)}
                            </td>
                            <td className="text-sm font-medium text-[var(--color-ink)]">
                              {row.userName}
                            </td>
                            <td>
                              <StatusPill
                                tone={ACTION_TONE[row.action] ?? "neutral"}
                              >
                                {labels.action[row.action] ?? row.action}
                              </StatusPill>
                            </td>
                            <td className="text-sm text-[var(--color-ink-2)]">
                              <span className="font-medium text-[var(--color-ink)]">
                                {row.itemName ?? row.itemId}
                              </span>
                              <span className="ml-2 text-[var(--color-ink-3)]">
                                {labels.itemType[row.itemType]}
                              </span>
                            </td>
                            <td className="w-8 text-[var(--color-ink-3)]">
                              {expandable ? (
                                expandedId === row.id ? (
                                  <LuChevronDown aria-hidden="true" />
                                ) : (
                                  <LuChevronRight aria-hidden="true" />
                                )
                              ) : null}
                            </td>
                          </tr>
                          {open ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="bg-[var(--color-panel)] px-4 py-3 break-words whitespace-normal overflow-hidden"
                              >
                                <ChangeList
                                  changes={row.changes}
                                  noneLabel={labels.changesNone}
                                  fieldLabel={fieldLabel}
                                  formatValue={formatValue}
                                  labels={labels}
                                />
                              </td>
                            </tr>
                          ) : null}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Pagination */}
      {meta && meta.total > 0 ? (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          totalItems={meta.total}
          pageSize={meta.limit || PAGE_SIZE}
          onPageChange={(p) => {
            setPage(p);
            setExpandedId(null);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          isEs={isEs}
          itemLabel={isEs ? "registros" : "entries"}
        />
      ) : null}
    </div>
  );
}

/** One entry — shared by the mobile stack; the desktop table has its own cells. */
function AuditEntry({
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
function ChangeList({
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
      <dl className="grid gap-2.5">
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
              className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-3 text-xs"
            >
              <dt className="min-w-[130px] shrink-0 font-semibold text-[var(--color-ink-2)] pt-0.5">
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
                                  <span className="rounded bg-[var(--color-panel-2)]/70 px-2 py-0.5 text-[var(--color-ink-3)] line-through">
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
                                  <span className="rounded bg-[var(--color-panel)] border border-[var(--color-line-2)] px-2 py-0.5 font-medium text-[var(--color-ink)] shadow-xs">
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
                              <span className="rounded bg-[var(--color-panel-2)]/70 px-2 py-0.5 text-[var(--color-ink-3)] line-through">
                                {d.fromText}
                              </span>
                              <span
                                className="text-[var(--color-ink-3)] font-bold"
                                aria-hidden="true"
                              >
                                →
                              </span>
                              <span className="rounded bg-[var(--color-panel)] border border-[var(--color-line-2)] px-2 py-0.5 font-medium text-[var(--color-ink)] shadow-xs">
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
                          <span className="rounded bg-[var(--color-panel-2)]/70 px-2 py-0.5 text-[var(--color-ink-3)] line-through">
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
                      <span className="rounded bg-[var(--color-panel)] border border-[var(--color-line-2)] px-2 py-0.5 font-medium text-[var(--color-ink)] shadow-xs">
                        {isNewlySet
                          ? `${formatValue(change.to, field)}`
                          : formatValue(change.to, field)}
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

function formatWhen(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale === "es" ? "es-MX" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AuditTableSkeleton({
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
