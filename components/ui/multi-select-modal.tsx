"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { LuCheck, LuSearch, LuX } from "react-icons/lu";
import { cn } from "@/lib/utils";
import type { MultiSelectOption } from "./multi-select-chips";

interface MultiSelectModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  maxSelected?: number;
}

export function MultiSelectModal({
  open,
  onClose,
  title,
  options,
  value,
  onChange,
  maxSelected,
}: MultiSelectModalProps): React.ReactElement | null {
  const [search, setSearch] = React.useState("");
  const [draft, setDraft] = React.useState<string[]>(value);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      setDraft(value);
      setSearch("");
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [open, value]);

  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q)),
    );
  }, [options, search]);

  if (!open || typeof document === "undefined") return null;

  const isSingle = maxSelected != null && maxSelected <= 1;

  const toggle = (optValue: string) => {
    if (isSingle) {
      setDraft([optValue]);
      return;
    }
    setDraft((prev) => {
      if (prev.includes(optValue)) {
        return prev.filter((v) => v !== optValue);
      }
      if (maxSelected != null && prev.length >= maxSelected) {
        return prev;
      }
      return [...prev, optValue];
    });
  };

  const handleSelectAllFiltered = () => {
    if (isSingle) return;
    const next = new Set(draft);
    for (const opt of filtered) {
      if (maxSelected != null && next.size >= maxSelected) break;
      next.add(opt.value);
    }
    setDraft(Array.from(next));
  };

  const handleClear = () => {
    setDraft([]);
  };

  const handleDone = () => {
    onChange(draft);
    onClose();
  };

  return createPortal(
    <div
      style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="flex w-full max-w-[480px] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--color-line)] px-5 py-4">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-[var(--color-ink)]">
              {title}
            </h3>
            <span className="rounded-full bg-[var(--color-panel)] px-2 py-1 text-xs font-medium text-[var(--color-ink-2)]">
              {draft.length} selected
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-ink-2)] hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)]"
          >
            <LuX className="size-4" />
          </button>
        </div>

        <div className="border-b border-[var(--color-line)] px-5 py-3">
          <div className="relative">
            <LuSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-3)]" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-bg)] pl-10 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-3)] focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </div>
          {!isSingle && options.length > 0 && (
            <div className="mt-2 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="font-medium text-[var(--color-brand-600)] hover:underline"
              >
                Select all{search.trim() ? " filtered" : ""}
              </button>
              {draft.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="font-medium text-[var(--color-ink-2)] hover:text-[var(--color-ink)] hover:underline"
                >
                  Clear ({draft.length})
                </button>
              )}
            </div>
          )}
        </div>

        <div className="max-h-80 divide-y divide-[var(--color-line)] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-[var(--color-ink-2)]">
              No matching options found.
            </div>
          ) : (
            filtered.map((opt) => {
              const checked = draft.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggle(opt.value)}
                  className={cn(
                    "flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-[var(--color-panel)]",
                    checked && "bg-[var(--color-panel)]",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded border transition",
                      checked
                        ? "border-[#d4472a] bg-[#d4472a] text-white"
                        : "border-[var(--color-line)] bg-[var(--color-bg)]",
                    )}
                  >
                    {checked && <LuCheck className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-[var(--color-ink)]">
                      {opt.label}
                    </div>
                    {opt.description && (
                      <div className="truncate text-xs text-[var(--color-ink-2)]">
                        {opt.description}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--color-line)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-tap-admin rounded-full bg-[var(--color-panel)] px-4 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-panel-2)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDone}
            className="min-h-tap-admin rounded-full bg-[var(--color-brand-600)] px-5 text-sm font-medium text-white hover:bg-[var(--color-brand-hover)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
