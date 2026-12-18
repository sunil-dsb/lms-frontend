"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LuLoader } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { TrainingSkeleton } from "../[id]/components/training-skeleton";
import { EmployeeTrainingLoading } from "../(list)/training-loading";

type DestinationSkeleton = "overview" | "learn" | "quiz" | "list";

// Wait this long before swapping to the destination skeleton, so fast
// navigations never flash it.
const SKELETON_DELAY_MS = 150;

/** Which skeleton matches the screen a training URL leads to (null: none). */
function skeletonFor(href: string): DestinationSkeleton | null {
  const target = new URL(href, window.location.origin);
  if (target.pathname !== window.location.pathname) {
    return /\/employee\/training\/?$/.test(target.pathname) ? "list" : null;
  }
  if (target.searchParams.get("mode") === "quiz") return "quiz";
  if (target.searchParams.get("chapter")) return "learn";
  return "overview";
}

interface PendingNavContextValue {
  pendingId: string | null;
  /** The href currently being navigated to; lets separate controls that
   *  target the same destination share one pending state (e.g. the chapter
   *  card and the sticky "Start chapter N" CTA). */
  pendingHref: string | null;
  isPending: boolean;
  navigate: (
    id: string,
    href: string,
    options?: { scrollTop?: boolean },
  ) => void;
}

const PendingNavContext = React.createContext<PendingNavContextValue | null>(
  null,
);

/**
 * Keeps training navigation in one pending state while the route persists
 * across search-param changes. Only the control that was pressed shows the
 * spinner; every other training navigation control is disabled and dimmed.
 * Put this in a layout so its state survives chapter/quiz server renders.
 */
export function PendingNavProvider({
  children,
  showDestinationSkeleton = false,
}: {
  children: React.ReactNode;
  /** While a navigation is slow, show the destination's skeleton in place of
   *  the current screen (employee training flow). */
  showDestinationSkeleton?: boolean;
}): React.ReactElement {
  const router = useRouter();
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);
  const [skeleton, setSkeleton] = React.useState<DestinationSkeleton | null>(
    null,
  );
  const [isPending, startTransition] = React.useTransition();
  // URL at the moment the navigation started; the lock is released when the
  // real URL moves away from it.
  const startUrlRef = React.useRef<string | null>(null);

  const release = React.useCallback((): void => {
    startUrlRef.current = null;
    setPendingId(null);
    setPendingHref(null);
    setSkeleton(null);
  }, []);

  React.useEffect(() => {
    if (!showDestinationSkeleton || !pendingId || !pendingHref) return;
    const timeout = window.setTimeout(
      () => setSkeleton(skeletonFor(pendingHref)),
      SKELETON_DELAY_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [showDestinationSkeleton, pendingId, pendingHref]);

  // The lock is tied to the URL, not to the transition alone: if anything
  // interrupts the transition (e.g. the loading skeleton throws), the lock
  // must still let go, otherwise every control silently ignores clicks.
  // A mounted layout is not guaranteed to re-render when only the page's
  // search params change (admin course chapters/quiz), so watch the URL
  // while a navigation is pending instead of relying on a render.
  React.useEffect(() => {
    if (!pendingId || startUrlRef.current === null) return;
    const startedUrl = startUrlRef.current;
    const check = (): void => {
      if (window.location.href !== startedUrl) release();
    };
    check();
    const interval = window.setInterval(check, 40);
    return () => window.clearInterval(interval);
  }, [pendingId, release]);

  // Runs after every render too, so a committed navigation (or browser back)
  // releases immediately when the provider does re-render.
  React.useEffect(() => {
    if (
      pendingId &&
      startUrlRef.current !== null &&
      window.location.href !== startUrlRef.current
    ) {
      window.setTimeout(release, 0);
    }
  });

  // A navigation to the URL already shown never changes it: release once the
  // transition settles.
  React.useEffect(() => {
    if (!pendingId || isPending || !pendingHref) return;
    const target = new URL(pendingHref, window.location.origin);
    const isSameUrl =
      target.pathname + target.search ===
      window.location.pathname + window.location.search;
    if (!isSameUrl) return;
    const timeout = window.setTimeout(release, 100);
    return () => window.clearTimeout(timeout);
  }, [isPending, pendingId, pendingHref, release]);

  // Safety net: never hold the lock longer than 15 s.
  React.useEffect(() => {
    if (!pendingId) return;
    const timeout = window.setTimeout(release, 15_000);
    return () => window.clearTimeout(timeout);
  }, [pendingId, release]);

  const navigate = React.useCallback(
    (id: string, href: string, options?: { scrollTop?: boolean }): void => {
      if (pendingId) return;
      startUrlRef.current = window.location.href;
      setPendingId(id);
      setPendingHref(href);
      startTransition(() => {
        if (options?.scrollTop !== false && typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "instant" });
        }
        router.push(href);
      });
    },
    [pendingId, router],
  );

  const value = React.useMemo<PendingNavContextValue>(
    () => ({ pendingId, pendingHref, isPending, navigate }),
    [pendingId, pendingHref, isPending, navigate],
  );

  return (
    <PendingNavContext.Provider value={value}>
      {showDestinationSkeleton ? (
        <>
          {/* The current screen stays mounted (hidden) so nothing is lost if
              the navigation is abandoned; the skeleton shows the destination. */}
          <div hidden={skeleton !== null}>{children}</div>
          {skeleton === "list" ? (
            <EmployeeTrainingLoading />
          ) : skeleton ? (
            <TrainingSkeleton variant={skeleton} />
          ) : null}
        </>
      ) : (
        children
      )}
    </PendingNavContext.Provider>
  );
}

/**
 * Shared pending-navigation hook. Works inside PendingNavProvider (one active
 * trigger for the whole screen) and falls back to a local transition when no
 * provider is mounted.
 */
export function usePendingNav() {
  const ctx = React.useContext(PendingNavContext);
  const id = React.useId();
  const router = useRouter();
  const [localPendingId, setLocalPendingId] = React.useState<string | null>(
    null,
  );
  const [localIsPending, startLocalTransition] = React.useTransition();

  React.useEffect(() => {
    if (!ctx && !localIsPending && localPendingId) {
      const timeout = window.setTimeout(() => setLocalPendingId(null), 100);
      return () => window.clearTimeout(timeout);
    }
  }, [ctx, localIsPending, localPendingId]);

  const navigate = React.useCallback(
    (href: string, options?: { scrollTop?: boolean }): void => {
      if (ctx) {
        ctx.navigate(id, href, options);
        return;
      }
      if (localIsPending || localPendingId) return;
      setLocalPendingId(id);
      startLocalTransition(() => {
        if (options?.scrollTop !== false && typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "instant" });
        }
        router.push(href);
      });
    },
    [ctx, id, localIsPending, localPendingId, router],
  );

  const isPending = ctx
    ? ctx.pendingId === id
    : localIsPending || localPendingId === id;
  // With a provider, the lock follows pendingId only (which the provider
  // always releases); the raw transition flag can hang if a render throws.
  const isAnyPending = ctx
    ? ctx.pendingId !== null
    : localIsPending || localPendingId !== null;
  /** True when the currently-pending nav targets `href` — lets sibling
   *  controls pointing at the same destination (e.g. chapter card + sticky
   *  CTA) react together. */
  const isPendingHref = React.useCallback(
    (href: string): boolean => Boolean(ctx && ctx.pendingHref === href),
    [ctx],
  );

  return { isPending, isAnyPending, isPendingHref, navigate };
}

export interface PendingNavButtonProps extends Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  "href" | "onClick"
> {
  href: string;
  scrollTop?: boolean;
  /** Render a custom layout when pending, or let the default spinner replace/trail children.
   *  "none" suppresses the spinner entirely (still disables + dims; use for
   *  secondary navigation like a top back link). */
  spinnerPosition?: "left" | "right" | "replace" | "none";
  spinnerClassName?: string;
  disabled?: boolean;
  /** Optional label to render in place of children while the nav is pending
   *  (e.g. "Starting…" on a "Start chapter 1" CTA). */
  pendingLabel?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}

/**
 * Navigation that stays a real anchor (right click / open in new tab / copy
 * link still work) while showing a pending spinner and locking all other
 * training navigation controls until the new view commits.
 */
export function PendingNavButton({
  href,
  scrollTop = true,
  spinnerPosition = "left",
  spinnerClassName,
  className,
  disabled = false,
  pendingLabel,
  onClick,
  children,
  target,
  ...rest
}: PendingNavButtonProps): React.ReactElement {
  const {
    isPending: isSelfPending,
    isAnyPending,
    isPendingHref,
    navigate,
  } = usePendingNav();
  // A control is "pending" when it was pressed OR when another control is
  // navigating to the same href (same destination = shared feel).
  const isPending = isSelfPending || isPendingHref(href);
  const isDisabled = disabled || isAnyPending;
  const label =
    isPending && pendingLabel !== undefined ? pendingLabel : children;

  return (
    <a
      href={href}
      target={target}
      role="link"
      aria-disabled={isDisabled || undefined}
      aria-busy={isPending || undefined}
      tabIndex={isDisabled ? -1 : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (isDisabled) {
          event.preventDefault();
          return;
        }
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          target === "_blank"
        ) {
          return;
        }
        event.preventDefault();
        navigate(href, { scrollTop });
      }}
      className={cn(
        className,
        /* Locked controls stop reacting entirely (no hover colour, no press
           animation) but keep full opacity; the pressed control's label +
           spinner carries the loading state. Last so it wins over className. */
        isDisabled && "pointer-events-none",
      )}
      {...rest}
    >
      {isPending && spinnerPosition === "replace" ? (
        <LuLoader
          className={cn("animate-spin text-lg shrink-0", spinnerClassName)}
          aria-hidden="true"
        />
      ) : (
        <>
          {isPending && spinnerPosition === "left" ? (
            <LuLoader
              className={cn(
                "animate-spin text-base shrink-0",
                spinnerClassName,
              )}
              aria-hidden="true"
            />
          ) : null}
          {label}
          {isPending && spinnerPosition === "right" ? (
            <LuLoader
              className={cn(
                "animate-spin text-base shrink-0",
                spinnerClassName,
              )}
              aria-hidden="true"
            />
          ) : null}
        </>
      )}
    </a>
  );
}
