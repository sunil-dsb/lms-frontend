"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LuTriangleAlert } from "react-icons/lu";
import { Modal, ModalFooter } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

/**
 * Guards unsaved work in an editor.
 *
 * While `when` is true:
 * - closing or reloading the tab shows the browser's own "Leave site?" prompt;
 * - clicking any in-app link (sidebar, breadcrumb, header, a `<Link>` Cancel)
 *   is held and a dialog asks first;
 * - `confirmLeave(fn)` runs `fn` straight away when clean, or after the same
 *   dialog when dirty — use it for in-page Cancel / Back buttons.
 *
 * Render `dialog` once in the editor.
 */
/**
 * Navigate away from a guarded editor. While dirty, the current history entry
 * is the guard's Back-button sentinel (a copy of the editor URL); pushing on
 * top of it would leave the editor in history twice, so Back from the next
 * page would land on the editor, then on the editor again. Replacing the
 * sentinel keeps exactly one editor entry. Use it for every "leave" the
 * editor triggers itself (post-save redirects); guarded link clicks use it too.
 */
export function navigateAway(
  router: { push: (href: string) => void; replace: (href: string) => void },
  href: string,
): void {
  const state =
    typeof window === "undefined"
      ? null
      : (window.history.state as Record<string, unknown> | null);
  if (state?.__leaveGuard) router.replace(href);
  else router.push(href);
}

export function useLeaveGuard(
  when: boolean,
  locale: string,
): {
  dialog: React.ReactElement;
  confirmLeave: (proceed: () => void) => void;
} {
  const router = useRouter();
  const [pendingLeave, setPendingLeave] = React.useState<(() => void) | null>(
    null,
  );
  const isEs = locale === "es";

  // Tab close / reload / typing a new URL.
  React.useEffect(() => {
    if (!when) return;
    const warn = (e: BeforeUnloadEvent): void => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [when]);

  // In-app links. Capture phase, so it runs before Next's <Link> handler.
  React.useEffect(() => {
    if (!when) return;
    const onClick = (e: MouseEvent): void => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // Same page (only the hash differs): nothing is lost.
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const href = url.pathname + url.search + url.hash;
      setPendingLeave(() => () => navigateAway(router, href));
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [when, router]);

  // Browser Back button. Back can't be cancelled, so while dirty the page sits
  // one "sentinel" history entry deep: Back pops only the sentinel (same URL,
  // nothing changes on screen), we put it back and ask. "Discard" then goes
  // back two entries — past the sentinel to the page before the editor.
  //
  // The sentinel copies the current history.state: the App Router reloads the
  // page on a popstate whose state lacks its own `__NA` data.
  const leavingRef = React.useRef(false);
  React.useEffect(() => {
    if (!when) return;
    leavingRef.current = false;
    const current = (window.history.state ?? {}) as Record<string, unknown>;
    if (!current.__leaveGuard) {
      window.history.pushState(
        { ...current, __leaveGuard: true },
        "",
        window.location.href,
      );
    }
    const onPopState = (e: PopStateEvent): void => {
      if (leavingRef.current) return;
      const state = (e.state ?? {}) as Record<string, unknown>;
      if (state.__leaveGuard) return; // Forward onto the sentinel: nothing to do.
      // Back popped the sentinel: restore it, then ask.
      window.history.pushState(
        { ...state, __leaveGuard: true },
        "",
        window.location.href,
      );
      setPendingLeave(() => () => {
        leavingRef.current = true;
        window.history.go(-2);
      });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [when]);

  const confirmLeave = React.useCallback(
    (proceed: () => void) => {
      if (!when) {
        proceed();
        return;
      }
      setPendingLeave(() => proceed);
    },
    [when],
  );

  const keepEditing = (): void => setPendingLeave(null);
  const leave = (): void => {
    const go = pendingLeave;
    setPendingLeave(null);
    go?.();
  };
  const title = isEs ? "¿Descartar los cambios?" : "Discard unsaved changes?";

  // Icon + title + one line, the safe choice focused first (Enter / Esc keep
  // you here), the destructive one a deliberate second click (DESIGN.md §3.6).
  const dialog = (
    <Modal
      open={pendingLeave !== null}
      onClose={keepEditing}
      title={title}
      size="sm"
    >
      <div className="flex gap-4 px-5 pb-5 pt-6">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-warn-tint)] text-[var(--color-warn-ink)]"
        >
          <LuTriangleAlert className="size-5" />
        </span>
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-semibold text-[var(--color-ink)]">
            {title}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
            {isEs
              ? "Tienes cambios sin guardar en esta página. Si sales ahora, se perderán."
              : "You have changes on this page that are not saved yet. If you leave now, they will be lost."}
          </p>
        </div>
      </div>
      <ModalFooter>
        <Button
          type="button"
          variant="neutral"
          size="sm"
          autoFocus
          onClick={keepEditing}
        >
          {isEs ? "Seguir editando" : "Keep editing"}
        </Button>
        <Button type="button" variant="destructive" size="sm" onClick={leave}>
          {isEs ? "Descartar y salir" : "Discard and leave"}
        </Button>
      </ModalFooter>
    </Modal>
  );

  return { dialog, confirmLeave };
}
