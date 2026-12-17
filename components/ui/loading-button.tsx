"use client";

import * as React from "react";
import { LuLoader } from "react-icons/lu";
import { buttonClassName, type ButtonProps } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export interface LoadingButtonProps extends ButtonProps {
  /** Shows the in-button spinner, disables the control and ignores extra clicks. */
  loading?: boolean;
  /**
   * Label shown while loading (for example "Saving…"). The resting and loading
   * labels are stacked in the same grid cell so the button keeps its width.
   */
  loadingLabel?: React.ReactNode;
}

/**
 * Shared async action button.
 *
 * - One spinner, inside the control that was pressed.
 * - Label changes while pending; width is reserved for both labels.
 * - `disabled` and `aria-busy` are set while loading, so double clicks are ignored.
 */
export const LoadingButton = React.forwardRef<
  HTMLButtonElement,
  LoadingButtonProps
>(function LoadingButton(
  {
    className,
    variant = "primary",
    size = "default",
    type = "button",
    icon,
    loading = false,
    loadingLabel,
    disabled,
    children,
    onClick,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      data-slot="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={(event) => {
        if (loading || disabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={buttonClassName({ variant, size, className })}
      {...props}
    >
      <span className="inline-grid place-items-center">
        <span
          className={cn(
            "col-start-1 row-start-1 inline-flex items-center justify-center gap-2",
            loading && "invisible",
          )}
          aria-hidden={loading || undefined}
        >
          {children}
          {icon ? <Icon icon={icon} className="text-base" /> : null}
        </span>
        <span
          className={cn(
            "col-start-1 row-start-1 inline-flex items-center justify-center gap-2",
            !loading && "invisible",
          )}
          aria-hidden={!loading || undefined}
        >
          <LuLoader
            className="size-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <span>{loadingLabel ?? children}</span>
        </span>
      </span>
    </button>
  );
});
