import * as React from "react";
import type { StatusTone } from "@/components/ui/status-pill";
import type {
  FlagLabels,
  ProcedureFlags,
} from "@/components/employee/procedure-row";
import type { Category, Subcategory } from "@/lib/types";
import { Greeting } from "./Greeting";
import { PromoSection } from "./PromoSection";
import { StationSection } from "./StationSection";

/**
 * The employee's home: greeting, training, promos, then station procedures.
 *
 *   greeting · training · promo dishes · station procedures
 *
 * v1 removed: the Ask search box, the "Changed lately" list, the "Back to a
 * half-read recipe" list, and the Promo summary card. The home is now a single
 * scroll: a line, a card, a few promo rows, then the procedures the cook uses
 * today.
 *
 */

export interface HomeRow {
  key: string;
  slug: string;
  updatedAt: string;
  href: string;
  cover?: string;
  /** Manager-uploaded per-procedure icon override. Renders between the
   *  recipe photo (when present) and the per-subcategory Phosphor mark. */
  iconImageUrl?: string | null;
  category: Category | null;
  subcategory?: Pick<Subcategory, "id" | "slug"> | null;
  title: string;
  purpose?: string | null;
  meta: string;
  flags: ProcedureFlags;
  version?: number | null;
  isVersioned?: boolean;
  isUpdated?: boolean;
  updatedLabel?: string;
}

export interface TrainingSummary {
  heading: string;
  /** "1 of 4 done". Omit for orientation card — heading + chevron only. */
  doneLine?: string;
  /** "1 overdue", only when something is. */
  overdueLine?: string;
  done: number;
  total: number;
  completedChapters?: number;
  totalChapters?: number;
  progressPercent?: number;
  /** The one thing to do next; absent when everything is done. */
  next?: {
    href: string;
    title: string;
    pill: { tone: StatusTone; text: string };
    when: string;
    action: string;
  };
  caughtUp: string;
  all: { href: string; label: string };
}

export function EmployeeHome({
  greeting,
  name,
  roleName,
  stationName,
  training,
  promo,
  assigned,
  station,
  loading = false,
  flagLabels,
  locale = "en",
  greetingTrailing,
}: {
  greeting: string;
  name: string;
  roleName?: string | null;
  stationName?: string | null;
  training: TrainingSummary | null;
  promo: {
    heading: string;
    rows: HomeRow[];
    empty: string;
    all?: { href: string; label: string } | null;
  };
  /** Procedures directly assigned to this person (assignUsers). Rendered
   *  above the station section; null when none. */
  assigned?: { heading: string; rows: HomeRow[] } | null;
  station: {
    heading: string;
    rows: HomeRow[];
    all: { href: string; label: string };
    empty: string;
  };
  /** Procedures query still resolving — greeting/training paint, procedure
   *  rows skeletonize per section. */
  loading?: boolean;
  flagLabels: FlagLabels;
  locale?: string;
  /** Optional right-aligned slot inside the Greeting. */
  greetingTrailing?: React.ReactNode;
}): React.ReactElement {
  return (
    <>
      <Greeting
        line={greeting}
        name={name}
        roleName={roleName}
        stationName={stationName}
        trailing={greetingTrailing}
        training={training}
        locale={locale}
      />
      <PromoSection
        heading={promo.heading}
        rows={promo.rows}
        all={promo.all}
        empty={promo.empty}
        flagLabels={flagLabels}
        loading={loading}
      />
      {assigned && (assigned.rows.length > 0 || loading) ? (
        <StationSection
          id="assigned-h"
          heading={assigned.heading}
          rows={assigned.rows}
          flagLabels={flagLabels}
          loading={loading}
        />
      ) : null}
      <StationSection
        id="station-h"
        heading={station.heading}
        rows={station.rows}
        flagLabels={flagLabels}
        all={station.all}
        empty={station.empty}
        loading={loading}
      />
    </>
  );
}
