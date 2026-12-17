"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { TabBar, type EmployeeTab } from "@/components/employee/tab-bar";

export function EmployeeTabBarFooter({
  active: activeProp,
}: {
  active?: EmployeeTab;
}): React.ReactElement | null {
  const locale = useLocale();
  const pathname = usePathname() ?? "";
  const t = useTranslations("employee.home");

  const active: EmployeeTab | null = React.useMemo(() => {
    if (activeProp) return activeProp;
    if (pathname.endsWith("/employee/home")) return "home";
    if (pathname.endsWith("/employee/training")) return "training";
    if (pathname.endsWith("/procedures")) return "procedures";
    return null;
  }, [activeProp, pathname]);

  if (!active) return null;

  return (
    <TabBar
      locale={locale}
      active={active}
      labels={{
        home: t("tabHome"),
        procedures: t("tabProcedures"),
        training: t("tabTraining"),
        soon: t("tabSoon"),
        nav: t("tabsNav"),
      }}
    />
  );
}
