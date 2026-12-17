"use client";

import * as React from "react";
import { LuCircleAlert, LuRotateCcw } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export interface ErrorStateProps {
  /** Short heading in the current locale. */
  title: string;
  /** One or two plain-language lines explaining what to do. */
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  /** Compact when the error replaces a panel or list body rather than a whole screen. */
  compact?: boolean;
}

/**
 * Shared recoverable-error state: short message plus a "Try again" action.
 * Use inside a panel for panel failures, or full-size when the whole screen
 * could not load.
 */
export function ErrorState({
  title,
  message,
  retryLabel = "Try again",
  onRetry,
  compact = false,
}: ErrorStateProps): React.ReactElement {
  return (
    <div role="alert">
      <EmptyState
        icon={LuCircleAlert}
        title={title}
        body={message}
        compact={compact}
        action={
          onRetry ? (
            <Button
              type="button"
              variant="secondary"
              size={compact ? "sm" : "default"}
              icon={LuRotateCcw}
              onClick={onRetry}
            >
              {retryLabel}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
