"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { LuMaximize2, LuMinimize2, LuX } from "react-icons/lu";

/**
 * Drawer — DESIGN.md §3.6 overlay.
 *
 * Slides in from the right (desktop) or bottom (mobile). Same a11y
 * shape as a modal dialog: ESC closes, backdrop click closes, body
 * scroll is locked while open, focus moves into the drawer on open
 * and returns to the trigger on close. `role="dialog"` +
 * `aria-modal="true"` for assistive tech.
 *
 * Animation uses `--dur` / `--ease` from §2.4. The keyframes are
 * defined once in app/lms.css under `.drawer-in` / `.drawer-in-bottom`.
 *
 * The body of the drawer uses the same Card shape as everywhere
 * else so the visual language stays consistent.
 */

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Optional close-button label (used for aria-label only). */
  closeLabel?: string;
  children: React.ReactNode;
  /** Footer slot — typically [Cancel] + [Primary]. */
  footer?: React.ReactNode;
  /** sm = 24rem, md = 32rem (default), lg = 40rem. */
  size?: "sm" | "md" | "lg";
  /** Show an Expand / Collapse button to toggle full-screen reading view. */
  expandable?: boolean;
  /** Initial expanded state when `expandable` is true. */
  defaultExpanded?: boolean;
  /** Accessible label for the expand button. */
  expandLabel?: string;
  /** Accessible label for the collapse button. */
  collapseLabel?: string;
}

const sizeClasses: Record<NonNullable<DrawerProps["size"]>, string> = {
  sm: "w-drawer-sm max-w-sheet",
  md: "w-drawer-md max-w-sheet",
  lg: "w-drawer-lg max-w-sheet",
};

export function Drawer({
  open,
  onClose,
  title,
  closeLabel = "Close",
  children,
  footer,
  size = "md",
  expandable = false,
  defaultExpanded = false,
  expandLabel = "Expand preview",
  collapseLabel = "Collapse preview",
}: DrawerProps): React.ReactElement | null {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLElement | null>(null);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;
  const [expanded, setExpanded] = React.useState(defaultExpanded);

  // Remember which element opened the drawer so we can return focus
  // to it when the drawer closes, and reset expanded state on open.
  React.useEffect(() => {
    if (open) {
      triggerRef.current = document.activeElement as HTMLElement | null;
      setExpanded(defaultExpanded);
    }
  }, [open, defaultExpanded]);

  // Escape closes; lock body scroll while open; return focus on close.
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== "Escape") return;
      // Escape belongs to the topmost dialog only. A PDF viewer opened from
      // the drawer's preview is stacked above this drawer; closing it must
      // not slam the preview shut with it.
      const dialogs = document.querySelectorAll(
        '[role="dialog"][aria-modal="true"]',
      );
      const top = dialogs[dialogs.length - 1];
      if (top && top !== rootRef.current) return;
      onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into the panel.
    const t = window.setTimeout(() => {
      panelRef.current?.focus();
    }, 0);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      const trigger = triggerRef.current;
      if (trigger && typeof trigger.focus === "function") {
        trigger.focus();
      }
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={rootRef}
      className={cn(
        "fixed inset-y-0 right-0 z-modal left-0",
        expanded && "lg:left-[var(--sidebar-w)]",
      )}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-[var(--color-scrim)]",
          expanded && "backdrop-blur-[2px]",
        )}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "absolute flex flex-col outline-none bg-[var(--color-surface)] shadow-[var(--e-3)]",
          "transition-all duration-[var(--dur)] ease-[var(--ease)]",
          expanded
            ? "inset-4 sm:inset-6 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] overflow-hidden"
            : cn(
                "inset-y-0 right-0 border-l border-[var(--color-line)]",
                sizeClasses[size],
              ),
          "animate-[drawer-in_var(--dur)_var(--ease)]",
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-line)] px-5 py-4">
          <h2 className="font-[family-name:var(--font-ui)] text-md font-semibold tracking-tight text-[var(--color-ink)]">
            {title}
          </h2>
          <div className="flex shrink-0 items-center gap-1">
            {expandable ? (
              <button
                type="button"
                aria-label={expanded ? collapseLabel : expandLabel}
                title={expanded ? collapseLabel : expandLabel}
                onClick={() => setExpanded((prev) => !prev)}
                className={cn(
                  "inline-flex h-tap-admin cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--color-line-2)] bg-[var(--color-wash)] px-3 text-xs font-semibold",
                  "text-[var(--color-ink-2)] transition-colors duration-[var(--dur)] ease-[var(--ease)]",
                  "hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] active:translate-y-px",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-2",
                )}
              >
                {expanded ? (
                  <>
                    <LuMinimize2 aria-hidden="true" className="text-sm" />
                    <span className="hidden sm:inline">{collapseLabel}</span>
                  </>
                ) : (
                  <>
                    <LuMaximize2 aria-hidden="true" className="text-sm" />
                    <span className="hidden sm:inline">{expandLabel}</span>
                  </>
                )}
              </button>
            ) : null}
            <button
              type="button"
              aria-label={closeLabel}
              onClick={onClose}
              className={cn(
                "inline-flex h-tap-admin w-tap-admin cursor-pointer items-center justify-center rounded-[var(--radius-md)]",
                "text-[var(--color-ink)] transition-colors duration-[var(--dur)] ease-[var(--ease)]",
                "hover:bg-[var(--color-panel)] active:translate-y-px",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-2",
              )}
            >
              <LuX aria-hidden="true" className="text-lg" />
            </button>
          </div>
        </div>

        <div
          className={cn(
            "flex-1 overflow-y-auto px-5 py-4",
            expanded && "bg-[var(--color-ground)] py-6",
          )}
        >
          <div className={cn(expanded && "mx-auto w-full max-w-page")}>
            {children}
          </div>
        </div>

        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--color-line)] bg-[var(--color-wash)] px-5 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
