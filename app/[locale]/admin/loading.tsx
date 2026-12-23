import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Instant paint for /admin while the server dashboard resolves.
 * Holds the layout (header, 4 stat cards, 2 content cards) using the shared
 * Skeleton primitive so colour/radius/reduced-motion stay in one place.
 */
export default function AdminHomeLoading(): React.ReactElement {
  return (
    <div
      className="mx-auto max-w-page space-y-8 pb-12"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-72" />
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="space-y-2 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4"
          >
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      {/* Content sections */}
      {[0, 1].map((i) => (
        <div
          key={i}
          className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-6"
        >
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </div>
      ))}
    </div>
  );
}
