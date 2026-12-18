"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Toaster as SonnerToaster } from "sonner";

export { toast } from "sonner";

/**
 * The app toast (DESIGN.md §3.6, `.toast` in lms.css):
 * - status-tinted card: success on the green tint, error on the red tint,
 *   warning on the amber tint (Sonner rich colours);
 * - a × to dismiss early;
 * - the action (Undo, Publish now) is the `secondary` pill: dark terracotta
 *   on peach, solid terracotta on hover;
 * - 6 s; bottom of the screen on admin, top on employee, so on a phone it
 *   never sits under the thumb or the sticky CTA.
 */
export function Toaster(): React.ReactElement {
  const pathname = usePathname() ?? "";
  const isEmployee = /^\/(en|es)\/employee(\/|$)/.test(pathname);
  return (
    <SonnerToaster
      position={isEmployee ? "top-center" : "bottom-right"}
      richColors
      closeButton
      toastOptions={{
        duration: 6000,
        className:
          "lms-toast font-medium text-xs shadow-e3 rounded-[var(--radius-lg)]",
        classNames: {
          title: "!text-sm !font-semibold",
          description: "!text-xs !font-normal !leading-relaxed",
          actionButton:
            "!ml-2 !h-8 !shrink-0 !self-center !rounded-full !bg-[var(--color-brand-tint)] !px-3 !text-xs !font-semibold !text-[var(--color-brand-700)] transition-colors hover:!bg-[var(--color-brand-600)] hover:!text-white",
        },
      }}
    />
  );
}
