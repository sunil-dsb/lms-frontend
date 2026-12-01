import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { LuClock } from "react-icons/lu";
import type { StatusTone } from "@/components/ui/status-pill";
import type {
  FlagLabels,
  ProcedureFlags,
} from "@/components/employee/procedure-row";
import type { Category, Subcategory } from "@/lib/types";
import { Greeting } from "./Greeting";
import { PromoSection } from "./PromoSection";
import { StationSection } from "./StationSection";
import { LockedProceduresPreview } from "./LockedProceduresPreview";
import type { EmployeeRequiredTrainingStatus } from "@/services/courses/types";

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
 * When `onboarding` is set (orientation not yet complete), the page renders
 * the onboarding-required view instead: greeting → OnboardingState card →
 * LockedProceduresPreview (procedures dimmed + dashed, tap → /employee/training).
 * The toggle next to the greeting switches between this and the regular view.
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
  /** When true, the row renders dimmed + dashed + a lock glyph, and tapping
   *  pushes to `lockedHref` instead of opening the procedure. */
  locked?: boolean;
  lockedHref?: string;
  lockedReason?: string;
  version?: number | null;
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
  isOnboarding = false,
  requiredTraining,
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
  /** When true, renders Scenario A (onboarding pending, locked procedures) */
  isOnboarding?: boolean;
  requiredTraining?: EmployeeRequiredTrainingStatus | null;
  /** Optional right-aligned slot inside the Greeting — the HomeViewToggle */
  greetingTrailing?: React.ReactNode;
}): React.ReactElement {
  const tTraining = useTranslations("employee.training");
  const tOverride = useTranslations("admin.training.override");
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
        isOnboarding={isOnboarding}
      />

      {requiredTraining?.isOverridden && requiredTraining.overrideUntil ? (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--color-warn)]/40 bg-[var(--color-warn-tint)] p-4 text-sm text-[var(--color-warn-ink)] shadow-xs">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-warn)] text-white shadow-xs">
            <LuClock className="size-4" />
          </div>
          <p className="leading-relaxed font-medium pt-0.5">
            {tOverride("activeBanner", {
              until: new Date(
                requiredTraining.overrideUntil,
              ).toLocaleDateString(locale || "en", {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }),
            })}
          </p>
        </div>
      ) : null}

      {isOnboarding ? (
        <>
          {requiredTraining ? (
            <section className="mt-5 rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-4 sm:p-5">
              <h2 className="font-semibold text-[var(--color-ink)]">
                {tTraining("requiredTrainingHeading")}
              </h2>
              <p className="mt-1 text-sm text-[var(--color-ink-2)]">
                {tTraining("requiredTrainingProgress", {
                  completed: requiredTraining.completedCount,
                  total: requiredTraining.requiredCount,
                })}
                {requiredTraining.lockedCount > 0
                  ? ` ${tTraining("requiredTrainingLocked", { count: requiredTraining.lockedCount })}`
                  : ""}
              </p>
              <Link
                href={`/${locale}/employee/training`}
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-[var(--color-brand-700)]"
              >
                {tTraining("requiredTrainingAction")}
              </Link>
            </section>
          ) : null}
          <LockedProceduresPreview
            promo={promo}
            assigned={assigned}
            station={station}
            loading={loading}
            lockedHref={`/${locale}/employee/training`}
            lockedReason={tTraining("requiredTrainingLockReason")}
            flagLabels={flagLabels}
          />
        </>
      ) : (
        <>
          <PromoSection
            heading={promo.heading}
            rows={promo.rows.map((r) => ({
              ...r,
              locked: r.locked ?? false,
              lockedHref: r.lockedHref,
              lockedReason: r.lockedReason,
            }))}
            all={promo.all}
            empty={promo.empty}
            flagLabels={flagLabels}
            loading={loading}
          />
          {assigned && (assigned.rows.length > 0 || loading) ? (
            <StationSection
              id="assigned-h"
              heading={assigned.heading}
              rows={assigned.rows.map((r) => ({
                ...r,
                locked: r.locked ?? false,
                lockedHref: r.lockedHref,
                lockedReason: r.lockedReason,
              }))}
              flagLabels={flagLabels}
              loading={loading}
            />
          ) : null}
          <StationSection
            id="station-h"
            heading={station.heading}
            rows={station.rows.map((r) => ({
              ...r,
              locked: r.locked ?? false,
              lockedHref: r.lockedHref,
              lockedReason: r.lockedReason,
            }))}
            flagLabels={flagLabels}
            all={station.all}
            empty={station.empty}
            loading={loading}
          />
        </>
      )}
    </>
  );
}
