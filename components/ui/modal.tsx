"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { LuX } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The dialog's name comes from the header it holds. Modals built their own <h2>
// and never passed `title`, so every dialog on the category pages reached a
// screen reader with no name at all.
const ModalTitleId = React.createContext<string | undefined>(undefined);

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  /**
   * The card fills most of the viewport (88vh) with no body padding — for
   * viewers, where the content is the point. A prop, so call sites get the
   * shape instead of restyling half of the card from outside.
   */
  fullHeight?: boolean;
  /**
   * "bottom" anchors the card near the bottom edge (a sheet over the screen,
   * thumb-reachable on phones) with a light, unblurred scrim so the screen
   * behind stays readable. Default "center".
   */
  placement?: "center" | "bottom";
  /** Light unblurred backdrop (keeps underlying content readable). */
  unblurred?: boolean;
  /** Optional classes for the outer overlay container (e.g. sidebar offset). */
  overlayClassName?: string;
}

const sizeClasses: Record<NonNullable<ModalProps["size"]>, string> = {
  sm: "max-w-card",
  md: "max-w-note",
  lg: "max-w-narrow",
  xl: "max-w-doc",
  "2xl": "max-w-[860px]",
};

export function Modal({
  open,
  onClose,
  title,
  children,
  className,
  size = "md",
  fullHeight = false,
  placement = "center",
  unblurred = false,
  overlayClassName,
}: ModalProps): React.ReactElement | null {
  const isBottom = placement === "bottom";
  const modalRef = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  React.useEffect(() => {
    if (!open) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const getFocusable = (): HTMLElement[] => {
      const root = modalRef.current;
      if (!root) return [];
      return Array.from(
        root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(
        (el) =>
          !el.hasAttribute("disabled") &&
          el.getAttribute("aria-hidden") !== "true" &&
          (el.offsetParent !== null || el === document.activeElement),
      );
    };

    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;

      const root = modalRef.current;
      if (!root) return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        e.preventDefault();
        root.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !root.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !root.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    // Move focus into the dialog unless content already focused itself.
    const focusFrame = window.requestAnimationFrame(() => {
      const root = modalRef.current;
      if (!root) return;
      if (root.contains(document.activeElement)) return;
      const focusable = getFocusable();
      const firstInput = focusable.find((el) =>
        el.matches("input, textarea, select"),
      );
      (firstInput ?? focusable[0] ?? root).focus();
    });

    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  // Portal to <body> so the dialog escapes any ancestor stacking context
  // created by `opacity`, `filter`, or `transform`. Without this, a modal
  // rendered inside an element with `opacity: 0.75` (e.g. an archived
  // category card) inherits that opacity and appears transparent.
  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-modal flex justify-center p-3 sm:p-4 md:p-6 overflow-y-auto",
        isBottom ? "items-end" : "items-center",
        overlayClassName,
      )}
      style={
        isBottom
          ? {
              paddingBottom:
                "max(1.5rem, calc(env(safe-area-inset-bottom) + 1rem))",
            }
          : undefined
      }
      role="dialog"
      aria-modal="true"
      aria-label={title}
      aria-labelledby={title ? undefined : titleId}
    >
      {/* Backdrop */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close backdrop"
        onClick={onClose}
        // animate-in / fade-in came from tailwindcss-animate, which this project
        // does not install, so the dialog has been appearing with no animation at
        // all. These two are ours.
        className={cn(
          "scrim-in fixed inset-0 bg-scrim",
          isBottom || unblurred ? "opacity-60" : "backdrop-blur-sm",
        )}
      />

      {/* Modal Dialog Card */}
      <div
        ref={modalRef}
        tabIndex={-1}
        className={cn(
          "dialog-in relative flex max-h-[calc(100vh-2.5rem)] w-full flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-e3 focus:outline-none sm:max-h-[calc(100vh-4rem)]",
          sizeClasses[size],
          fullHeight && "h-[88vh] max-h-[88vh] p-0",
          isBottom && "rounded-2xl",
          className,
        )}
      >
        <ModalTitleId.Provider value={titleId}>
          {children}
        </ModalTitleId.Provider>
      </div>
    </div>,
    document.body,
  );
}

/**
 * The top of a dialog: what it is, the one line that says what it is for, and
 * the way out. Every dialog on the category pages built this by hand -- a title
 * in the display face at 18px (the display face is for 28px and up), a 12px
 * description, and a close button, one of them with no label. It is the same
 * object in every dialog, so it is this.
 */
export function ModalHeader({
  title,
  description,
  onClose,
  closeLabel = "Close",
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  onClose: () => void;
  closeLabel?: string;
  /** Extra controls beside the close button — the viewer's zoom and links. */
  actions?: React.ReactNode;
}): React.ReactElement {
  const id = React.useContext(ModalTitleId);
  const hasActions = actions != null;
  return (
    <header
      className={cn(
        "flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4",
        hasActions && "flex-wrap",
      )}
    >
      <div className="min-w-0 flex-1">
        <h2
          id={id}
          className="font-ui text-md font-semibold tracking-snug text-ink"
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm text-ink-2">{description}</p>
        ) : null}
      </div>
      {/* With controls in the header (the viewer's zoom and links), the row
          drops beneath the title on narrow screens instead of crushing it. */}
      <div
        className={cn(
          "flex shrink-0 items-center gap-2",
          hasActions && "w-full justify-between sm:w-auto sm:justify-start",
        )}
      >
        {actions}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label={closeLabel}
        >
          <LuX aria-hidden="true" className="text-lg" />
        </Button>
      </div>
    </header>
  );
}

/** The dialog's content, at the padding every dialog shares. */
export function ModalBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}): React.ReactElement {
  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overflow-x-hidden space-y-4 p-5 sm:p-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * The actions, bottom right, on the faintest ground so they read as the end of
 * the dialog. One primary at most; Cancel is neutral.
 */
export function ModalFooter({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}): React.ReactElement {
  return (
    <footer
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line bg-wash px-5 py-3",
        className,
      )}
    >
      {children}
    </footer>
  );
}
