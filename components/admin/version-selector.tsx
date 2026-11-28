"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { LuCheck, LuChevronDown, LuHistory, LuLoader } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { StatusPill } from "@/components/ui/status-pill";

export interface VersionItem {
  id: string;
  version?: number | null;
  slug?: string;
  isArchived?: boolean;
  status?: string;
  changeSummaryEn?: string | null;
  changeSummaryEs?: string | null;
  updatedAt?: string;
}

export interface VersionSelectorProps {
  currentId: string;
  currentVersion: number;
  isCurrentArchived?: boolean;
  versions: VersionItem[];
  isLoading?: boolean;
  locale: string;
  onSelectVersion: (versionId: string) => void;
  className?: string;
}

export function VersionSelector({
  currentId,
  currentVersion,
  isCurrentArchived = false,
  versions = [],
  isLoading = false,
  locale,
  onSelectVersion,
  className,
}: VersionSelectorProps): React.ReactElement | null {
  const isEs = locale === "es";
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(
    null,
  );

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const recompute = React.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const panelWidth = 260;
    const gap = 6;
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    let left = rect.left;
    if (left + panelWidth > vw - 16) {
      left = Math.max(16, vw - panelWidth - 16);
    }

    const panelHeight = Math.min(versions.length * 56 + 48, 300);
    let top = rect.bottom + gap;
    if (top + panelHeight > vh - 16 && rect.top - panelHeight - gap > 16) {
      top = rect.top - panelHeight - gap;
    }

    setPos({ top, left });
  }, [versions.length]);

  React.useEffect(() => {
    if (!open) return;
    recompute();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onScrollOrResize = () => {
      recompute();
    };

    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, recompute]);

  // If loading and no versions known yet: show a pill if version > 1
  if (isLoading && versions.length === 0) {
    if (currentVersion > 1) {
      return (
        <span className={cn("inline-flex items-center gap-1", className)}>
          <StatusPill tone="info">v{currentVersion}</StatusPill>
          <LuLoader className="size-3 animate-spin text-[var(--color-ink-3)]" />
        </span>
      );
    }
    return null;
  }

  // If only 1 version exists: show static status pill only if version > 1
  if (versions.length <= 1) {
    if (currentVersion > 1) {
      return (
        <StatusPill tone="info" className={className}>
          v{currentVersion}
        </StatusPill>
      );
    }
    return null;
  }

  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={isEs ? "Seleccionar versión" : "Select version"}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex items-center gap-2 rounded-full border border-[var(--color-line-2)] bg-[var(--color-surface)] px-3 py-1 text-xs font-semibold text-[var(--color-ink)] shadow-2xs transition-all cursor-pointer",
          "hover:border-[var(--color-brand)] hover:bg-[var(--color-wash)] focus:outline-none focus:ring-1 focus:ring-[var(--color-brand)]",
          open && "border-[var(--color-brand)] bg-[var(--color-wash)]",
        )}
      >
        <span className="font-bold">v{currentVersion}</span>
        {isCurrentArchived ? (
          <span className="rounded px-2 py-1 text-xs font-medium leading-none bg-[var(--color-panel-2)] text-[var(--color-ink-3)]">
            {isEs ? "Archivado" : "Archived"}
          </span>
        ) : (
          <span className="rounded px-2 py-1 text-xs font-semibold leading-none bg-[var(--color-ok-tint)] text-[var(--color-ok)]">
            {isEs ? "Actual" : "Current"}
          </span>
        )}
        <LuChevronDown
          className={cn(
            "size-3 text-[var(--color-ink-3)] transition-transform duration-200",
            open && "rotate-180 text-[var(--color-brand)]",
          )}
        />
      </button>

      {open &&
        mounted &&
        pos &&
        createPortal(
          <div
            ref={panelRef}
            role="listbox"
            tabIndex={-1}
            style={{
              position: "fixed",
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              zIndex: 9999,
            }}
            className="w-[260px] rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] shadow-lg py-1 animate-in fade-in-0 zoom-in-95 duration-100"
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--color-line)]">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-3)]">
                {isEs ? "Historial de versiones" : "Version history"}
              </span>
              <LuHistory className="size-3 text-[var(--color-ink-3)]" />
            </div>

            <div className="max-h-[240px] overflow-y-auto py-1">
              {versions.map((v) => {
                const isSelected = v.id === currentId;
                const isArchived = Boolean(
                  v.isArchived || v.status === "archived",
                );
                const summary = isEs
                  ? v.changeSummaryEs || v.changeSummaryEn
                  : v.changeSummaryEn || v.changeSummaryEs;

                return (
                  <button
                    key={v.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setOpen(false);
                      onSelectVersion(v.id);
                    }}
                    className={cn(
                      "w-full flex items-start justify-between gap-2 px-3 py-2 text-left transition-colors cursor-pointer",
                      "hover:bg-[var(--color-wash)]",
                      isSelected && "bg-[var(--color-brand-tint)]/40",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[var(--color-ink)]">
                          v{v.version || 1}
                        </span>
                        {isArchived ? (
                          <span className="rounded px-2 py-1 text-xs font-medium leading-none bg-[var(--color-panel-2)] text-[var(--color-ink-3)]">
                            {isEs ? "Archivado" : "Archived"}
                          </span>
                        ) : (
                          <span className="rounded px-2 py-1 text-xs font-semibold leading-none bg-[var(--color-ok-tint)] text-[var(--color-ok)]">
                            {isEs ? "Actual" : "Current"}
                          </span>
                        )}
                      </div>
                      {summary ? (
                        <p className="mt-1 text-xs text-[var(--color-ink-2)] line-clamp-2 leading-tight">
                          {summary}
                        </p>
                      ) : null}
                    </div>
                    {isSelected ? (
                      <LuCheck className="size-4 text-[var(--color-brand)] shrink-0 mt-1" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
