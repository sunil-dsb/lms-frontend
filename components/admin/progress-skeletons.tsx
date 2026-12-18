import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading placeholders for the Progress tab. Each one mirrors the real
 * layout (same card, same `.atable` rows, same column count) so nothing
 * jumps when the data lands.
 */

/** Table-shaped placeholder: desktop table on md+, card list below. */
export function ProgressTableSkeleton({
  columns = 4,
  rows = 6,
}: {
  columns?: number;
  rows?: number;
}): React.ReactElement {
  return (
    <div aria-hidden="true">
      <Card className="hidden md:block">
        <CardContent className="p-0">
          <table className="atable w-full">
            <thead>
              <tr>
                {Array.from({ length: columns }, (_, i) => (
                  <th key={i}>
                    <Skeleton className="h-3 w-20" />
                  </th>
                ))}
                <th className="w-12" />
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rows }, (_, r) => (
                <tr key={r}>
                  <td>
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="mt-2 h-3 w-44" />
                  </td>
                  {Array.from({ length: columns - 2 }, (_, c) => (
                    <td key={c}>
                      <Skeleton className={c === 0 ? "h-4 w-14" : "h-4 w-40"} />
                    </td>
                  ))}
                  <td>
                    <Skeleton className="h-5 w-20" />
                  </td>
                  <td className="w-12">
                    <Skeleton className="ml-auto size-5" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card className="md:hidden">
        <CardContent className="divide-y divide-[var(--color-line-2)] p-0">
          {Array.from({ length: Math.min(rows, 5) }, (_, r) => (
            <div key={r} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-44" />
                </div>
                <Skeleton className="h-5 w-20" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="size-4" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

/** "Showing 1–10 of N" + page buttons under the list. */
export function PaginationSkeleton(): React.ReactElement {
  return (
    <div
      aria-hidden="true"
      className="flex flex-wrap items-center justify-between gap-3 pt-2"
    >
      <Skeleton className="h-4 w-40" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
    </div>
  );
}

/** The whole Progress list page while the server fetch runs. */
export function ProgressPageSkeleton(): React.ReactElement {
  return (
    <div
      className="mx-auto max-w-page space-y-6 pb-12"
      role="status"
      aria-busy="true"
    >
      <div className="pb-2">
        <Skeleton className="mb-1 h-4 w-20" />
        <Skeleton className="h-7 w-40 sm:h-8" />
        <Skeleton className="mt-3 h-5 w-96 max-w-full" />
      </div>
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <Skeleton className="h-10 w-64 rounded-full" />
          <Skeleton className="h-9 w-full rounded-full sm:w-[420px]" />
        </div>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <Skeleton className="h-9 w-full max-w-[320px]" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-32 rounded-full" />
            <Skeleton className="h-9 w-32 rounded-full" />
          </div>
        </div>
        <ProgressTableSkeleton columns={4} rows={10} />
        <PaginationSkeleton />
      </div>
    </div>
  );
}

/** Employee / course drill-down: back link, meta card, then the table. */
export function ProgressDetailSkeleton({
  columns,
  withAvatar = false,
  withAction = false,
}: {
  columns: number;
  /** Employee page shows an avatar left of the name. */
  withAvatar?: boolean;
  /** Course page shows "Manage assignments" next to the status. */
  withAction?: boolean;
}): React.ReactElement {
  return (
    <div
      className="mx-auto max-w-page space-y-6 pb-12"
      role="status"
      aria-busy="true"
    >
      <Skeleton className="h-4 w-32" />
      <Card>
        <CardContent className="flex flex-wrap items-start gap-4 p-4 sm:flex-nowrap sm:p-6">
          {withAvatar ? (
            <Skeleton className="size-10 shrink-0 rounded-full" />
          ) : null}
          <div className="flex-1 space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-40" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
          {withAction ? (
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-44 rounded-full" />
              <Skeleton className="h-5 w-20" />
            </div>
          ) : null}
        </CardContent>
      </Card>
      <ProgressTableSkeleton columns={columns} rows={5} />
    </div>
  );
}
