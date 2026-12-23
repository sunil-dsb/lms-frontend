import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Matches the real Settings page:
 * - PageHeader (Settings + subtitle)
 * - 3-column card grid (Stations, Roles, Locations), each with item rows
 *   and a full-width secondary "+ Add …" pill button at the bottom.
 */
export default function SettingsLoading(): React.ReactElement {
  const columns = [
    { headingWidth: "w-[96px]", rows: 5 },
    { headingWidth: "w-[72px]", rows: 3 },
    { headingWidth: "w-[104px]", rows: 1 },
  ];

  return (
    <div
      className="mx-auto w-full max-w-page space-y-6 pb-12"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-[144px]" />
        <Skeleton className="h-4 w-[320px] max-w-full" />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
        {columns.map((col, idx) => (
          <div
            key={idx}
            className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-5"
          >
            <Skeleton className={`h-5 ${col.headingWidth}`} />
            <div className="space-y-2">
              {Array.from({ length: col.rows }, (_, row) => (
                <Skeleton
                  key={row}
                  className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-wash)]"
                />
              ))}
            </div>
            <Skeleton className="h-10 w-full rounded-full bg-[var(--color-brand-tint)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
