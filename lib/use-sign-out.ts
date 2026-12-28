"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { logout } from "@/lib/api";
import { toast } from "@/components/ui/toast";

/**
 * Signs the person out and opens the login page. If the server can't end the
 * session they stay where they are and see why, so they can try again.
 */
export function useSignOut(locale: string): {
  signingOut: boolean;
  signOut: () => Promise<void>;
} {
  const t = useTranslations("common");
  const [signingOut, setSigningOut] = React.useState(false);

  async function signOut(): Promise<void> {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
    } catch {
      setSigningOut(false);
      toast.error(t("signOutFailed"));
      return;
    }
    window.location.assign(`/${locale}/login`);
  }

  return { signingOut, signOut };
}
