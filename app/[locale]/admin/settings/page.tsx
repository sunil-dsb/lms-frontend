import * as React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  fetchMe,
  listLocations,
  listRoles,
  listStations,
  ApiException,
} from "@/lib/api";
import { canManageSettings } from "@/lib/rbac";
import type { Location, Role, Station } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { SettingsView } from "./settings-view";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export default async function SettingsPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { locale } = await params;
  setRequestLocale(locale);

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  try {
    const { employee } = await fetchMe(cookieHeader);
    if (!canManageSettings(employee.role)) {
      redirect(`/${locale}/admin`);
    }
  } catch (err) {
    if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT"))
      throw err;
    redirect(`/${locale}/login?reason=session`);
  }

  let stations: Station[] = [];
  let roles: Role[] = [];
  let locations: Location[] = [];
  let loadError: string | null = null;

  await Promise.all([
    listRoles(cookieHeader)
      .then((r) => {
        roles = r.roles;
      })
      .catch((err: unknown) => {
        loadError = err instanceof ApiException ? err.code : "UNKNOWN";
      }),
    listLocations(cookieHeader)
      .then((r) => {
        locations = r.locations;
      })
      .catch((err: unknown) => {
        loadError = err instanceof ApiException ? err.code : "UNKNOWN";
      }),
    listStations(undefined, cookieHeader)
      .then((r) => {
        stations = r.stations;
      })
      .catch((err: unknown) => {
        loadError = err instanceof ApiException ? err.code : "UNKNOWN";
      }),
  ]);

  const t = await getTranslations("admin");

  return (
    <div className="mx-auto w-full max-w-page space-y-5">
      <PageHeader
        title={t("settingsHeading")}
        subtitle={t("settingsSubtitle")}
      />

      <SettingsView
        stations={stations}
        roles={roles}
        locations={locations}
        loadError={loadError}
      />
    </div>
  );
}
