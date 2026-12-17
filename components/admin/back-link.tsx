import * as React from "react";
import Link from "next/link";
import { LuArrowLeft } from "react-icons/lu";
import { cn } from "@/lib/utils";

/**
 * The one admin "back" control: ← + label, 14px semibold, ink-2 → ink on
 * hover, arrow nudges left. Used by PageHeader's eyebrow and every page that
 * links back to its parent, so they can't drift apart. Pass `href` to
 * navigate, or `onClick` for in-page back (e.g. leaving an editor step).
 */
const BACK_LINK_CLASS =
  "group inline-flex items-center gap-2 rounded-[var(--radius-sm)] text-sm font-semibold text-[var(--color-ink-2)] transition-colors hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] cursor-pointer";

function BackArrow(): React.ReactElement {
  return (
    <LuArrowLeft
      aria-hidden="true"
      className="size-4 shrink-0 transition-transform group-hover:-translate-x-0.5"
    />
  );
}

type BackLinkProps = {
  children: React.ReactNode;
  className?: string;
} & ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

export function BackLink({
  children,
  className,
  href,
  onClick,
}: BackLinkProps): React.ReactElement {
  if (href !== undefined) {
    return (
      <Link href={href} className={cn(BACK_LINK_CLASS, className)}>
        <BackArrow />
        <span>{children}</span>
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(BACK_LINK_CLASS, className)}
    >
      <BackArrow />
      <span>{children}</span>
    </button>
  );
}
