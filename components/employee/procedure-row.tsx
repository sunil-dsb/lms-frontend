import * as React from "react";
import Link from "next/link";
import { LuChevronRight } from "react-icons/lu";
import { Icon } from "@/components/ui/icon";
import { HoverImagePreview } from "@/components/ui/hover-image-preview";
import {
  getCategoryIcon,
  getProcedureIcon,
  getSubcategoryIcon,
} from "@/lib/category-icons";
import { StatusPill } from "@/components/ui/status-pill";
import type { Category, Subcategory } from "@/lib/types";

export interface ProcedureFlags {
  allergens: string[];
  hasCriticalStep: boolean;
  notInYourLanguage: boolean;
}

export interface FlagLabels {
  allergen: (list: string) => string;
  critical: string;
  english: string;
}

export function ProcedureRow({
  href,
  cover,
  iconImageUrl,
  category,
  subcategory,
  title,
  purpose,
  meta,
  flags,
  flagLabels,
  version,
  isVersioned,
  isUpdated,
  updatedLabel,
}: {
  href: string;
  cover?: string;
  iconImageUrl?: string | null;
  category?: Category | null;
  /** Slim subcategory — id and slug are all the icon resolver needs. */
  subcategory?: Pick<Subcategory, "id" | "slug"> | null;
  title: string;
  purpose?: string | null;
  meta: string;
  flags?: ProcedureFlags;
  flagLabels?: FlagLabels;
  version?: number | null;
  /** True when the procedure belongs to a version lineage (v2+, or an older
   *  snapshot that was unarchived back into the live list). Shows `v{n}`. */
  isVersioned?: boolean;
  isUpdated?: boolean;
  updatedLabel?: string;
}): React.ReactElement {
  const isRenderable = (u?: string | null): u is string =>
    typeof u === "string" && u.length > 0 && !u.startsWith("blob:");
  const photo = isRenderable(cover) ? cover : null;
  const override = isRenderable(iconImageUrl) ? iconImageUrl : null;

  /*
   * IMPORTANT: use explicit inline pixel values for ALL thumbnail sizing.
   * Tailwind v4 resets --spacing-*: initial, so size-16 / w-16 / h-16
   * produce no CSS and images render at their natural width, breaking layout.
   */
  const THUMB_PX = 64;
  const thumbStyle: React.CSSProperties = {
    width: `${THUMB_PX}px`,
    height: `${THUMB_PX}px`,
    minWidth: `${THUMB_PX}px`,
    flexShrink: 0,
  };

  const thumbContent = photo ? (
    <HoverImagePreview src={photo} alt="">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo}
        alt=""
        className="block rounded-lg object-cover object-top"
        style={thumbStyle}
        loading="lazy"
      />
    </HoverImagePreview>
  ) : override ? (
    <HoverImagePreview src={override} alt="">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={override}
        alt=""
        className="block rounded-lg bg-[var(--color-panel)] object-contain p-2"
        style={thumbStyle}
        loading="lazy"
      />
    </HoverImagePreview>
  ) : (
    <span
      aria-hidden="true"
      className="flex items-center justify-center rounded-lg bg-[var(--color-panel)] text-[var(--color-ink-2)]"
      style={thumbStyle}
    >
      <Icon
        icon={getProcedureIcon(
          { iconImageUrl: null, subcategoryId: subcategory?.id ?? null },
          subcategory ?? null,
        )}
        className="text-2xl"
      />
    </span>
  );

  const body = (
    <>
      {/* Thumbnail — explicit inline 64×64 px */}
      <span
        className="relative shrink-0 overflow-hidden rounded-lg"
        style={{
          width: `${THUMB_PX}px`,
          minWidth: `${THUMB_PX}px`,
          height: `${THUMB_PX}px`,
        }}
      >
        {thumbContent}
      </span>

      {/* Text content */}
      <span
        className="min-w-0 flex-1"
        style={{ paddingTop: "10px", paddingBottom: "10px" }}
      >
        <span className="flex items-center gap-2 text-sm font-semibold leading-snug text-[var(--color-ink)]">
          <span className="truncate">{title}</span>
          {version && (version > 1 || isVersioned) ? (
            <StatusPill tone="info">v{version}</StatusPill>
          ) : null}
          {isUpdated ? (
            <StatusPill tone="warn" className="font-semibold">
              {updatedLabel ?? "Updated"}
            </StatusPill>
          ) : null}
        </span>
        {purpose ? (
          <span
            className="block text-xs font-normal leading-normal line-clamp-1 text-[var(--color-ink-2)]"
            style={{ marginTop: "2px" }}
          >
            {purpose}
          </span>
        ) : null}
        <span
          className="block text-xs font-semibold leading-normal text-[var(--color-ink)]"
          style={{ marginTop: "2px" }}
        >
          {meta}
        </span>
      </span>

      {/* Chevron */}
      <span className="flex shrink-0 items-center justify-center self-center text-[var(--color-ink-3)] group-hover:text-[var(--color-ink)]">
        <LuChevronRight
          aria-hidden="true"
          className="text-lg transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </span>
    </>
  );

  return (
    <Link
      href={href}
      className="group flex items-center gap-3 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] transition-all duration-200 hover:border-[var(--color-line-2)] hover:shadow-xs active:scale-[0.995]"
      style={{ paddingLeft: "12px", paddingRight: "12px" }}
    >
      {body}
    </Link>
  );
}

export { getCategoryIcon, getProcedureIcon, getSubcategoryIcon };
