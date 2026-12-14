"use client";

import Link from "next/link";
import { LuGraduationCap } from "react-icons/lu";
import { buttonClassName } from "@/components/ui/button";

export function LockedSupervisorBanner({
  locale,
}: {
  locale: string;
}): React.ReactElement {
  const isEs = locale === "es";
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-line-2)] bg-[var(--color-surface)] px-4 py-3 shadow-e1">
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-tint)] text-[var(--color-brand-700)]">
          <LuGraduationCap aria-hidden="true" className="text-lg" />
        </span>
        <p className="text-sm font-medium text-[var(--color-ink)]">
          {isEs
            ? "Completa tu capacitación en Mi capacitación para desbloquear esta sección."
            : "Finish your training in My Training to unlock this section."}
        </p>
      </div>
      <Link
        href={`/${locale}/admin/my-training`}
        className={buttonClassName({ variant: "primary", size: "sm" })}
      >
        {isEs ? "Ir a Mi capacitación" : "Go to My Training"}
      </Link>
    </div>
  );
}
