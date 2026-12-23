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
import { StatusPill } from "@/components/ui/status-pill";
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
} from "@/services/audit/types";
import {
  ACTION_TONE,
  ACTIONS,
  type AuditLabels,
  ITEM_TYPES,
  PAGE_SIZE,
  formatWhen,
  hasFieldChanges,
  localDayEndIso,
  localDayStartIso,
  localDayString,
} from "./audit-diff-utils";
import {
  AuditEntry,
  AuditTableSkeleton,
  ChangeList,
} from "./audit-row-components";

interface AuditClientTableProps {
  locale: string;
  initialItemType?: AuditItemType | "all";
  initialSearch?: string;
  labels: AuditLabels;
}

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
