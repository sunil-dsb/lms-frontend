"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Employee, SystemRole } from "@/lib/types";
import { formatSystemRole, normalizeRole } from "@/lib/rbac";
import {
  LuChartColumn,
  LuChefHat,
  LuCirclePlus,
  LuClipboardList,
  LuFolders,
  LuGraduationCap,
  LuHistory,
  LuHouse,
  LuLogOut,
  LuUserPlus,
  LuUsers,
  LuX,
} from "react-icons/lu";
import { Icon } from "@/components/ui/icon";
import { logout } from "@/lib/api";
import type { IconType } from "react-icons";

export type NavItem = {
  href: string;
  icon: IconType;
  labelKey: string;
  soon?: boolean;
  /**
   * Restrict this row to these system roles (omit = every role that can
   * reach the admin shell). The audit log is super_admin-only, matching
   * the API's `requireRoles(['super_admin'])`.
   */
  roles?: readonly SystemRole[];
  /**
   * For supervisors only: hidden until `supervisorPortalUnlocked` is true.
   * Courses, My Team and Team Progress live behind this gate.
   */
  requiresUnlock?: boolean;
};

export type NavGroup = {
  headingKey:
    | "groupWorkspace"
    | "groupLibrary"
    | "groupTraining"
    | "groupTeam"
    | "groupPeople"
    | "groupSettings";
  items: NavItem[];
};

export const SUPERVISOR_NAV_GROUPS: NavGroup[] = [
  {
    headingKey: "groupWorkspace",
    items: [{ href: "", icon: LuHouse, labelKey: "navHome" }],
  },
  {
    headingKey: "groupLibrary",
    items: [
      { href: "/library", icon: LuClipboardList, labelKey: "navProcedures" },
      {
        href: "/training",
        icon: LuGraduationCap,
        labelKey: "navCourses",
        requiresUnlock: true,
      },
    ],
  },
  {
    headingKey: "groupTraining",
    items: [
      {
        href: "/my-training",
        icon: LuGraduationCap,
        labelKey: "navMyTraining",
      },
    ],
  },
  {
    headingKey: "groupTeam",
    items: [
      {
        href: "/employees",
        icon: LuUsers,
        labelKey: "navEmployees",
        requiresUnlock: true,
      },
      {
        href: "/training/progress",
        icon: LuChartColumn,
        labelKey: "navTeamProgress",
        requiresUnlock: true,
      },
    ],
  },
];

export const NAV_GROUPS: NavGroup[] = [
  {
    headingKey: "groupWorkspace",
    items: [{ href: "", icon: LuHouse, labelKey: "navHome" }],
  },
  {
    headingKey: "groupLibrary",
    items: [
      { href: "/library", icon: LuClipboardList, labelKey: "navProcedures" },
      {
        href: "/library/categories",
        icon: LuFolders,
        labelKey: "navCategories",
        roles: ["super_admin", "manager"],
      },
      {
        href: "/library/new",
        icon: LuCirclePlus,
        labelKey: "navNewProcedure",
        roles: ["super_admin", "manager"],
      },
    ],
  },
  {
    headingKey: "groupTraining",
    items: [
      { href: "/training", icon: LuGraduationCap, labelKey: "navCourses" },
      {
        href: "/training/progress",
        icon: LuChartColumn,
        labelKey: "navProgress",
      },
    ],
  },
  {
    headingKey: "groupPeople",
    items: [
      { href: "/employees", icon: LuUsers, labelKey: "navEmployees" },
      {
        href: "/employees/new",
        icon: LuUserPlus,
        labelKey: "inviteEmployee",
        roles: ["super_admin", "manager"],
      },
    ],
  },
  {
    headingKey: "groupSettings",
    items: [
      {
        href: "/settings",
        icon: LuChefHat,
        labelKey: "navSettings",
        roles: ["super_admin"],
      },
      {
        href: "/audit",
        icon: LuHistory,
        labelKey: "navAuditLog",
        roles: ["super_admin"],
      },
    ],
  },
];

export interface SidebarProps {
  locale: string;
  employee: Pick<Employee, "id" | "name" | "role" | "supervisorPortalUnlocked">;
  workspace: string;
  groups: NavGroup[];
  labelFor: (key: string) => string;
  headingFor: (key: NavGroup["headingKey"]) => string;
  isActive: (href: string) => boolean;
  onNavigate: () => void;
  signOutLabel: string;
  titleLabel: string;
  soonLabel: string;
  className?: string;
  /** In the phone drawer: the close button sits on the photo band, and the
   *  rail fills the drawer instead of keeping the desktop width. */
  onClose?: () => void;
  closeLabel?: string;
}

export function Sidebar({
  locale,
  employee,
  workspace,
  groups,
  labelFor,
  headingFor,
  isActive,
  onNavigate,
  signOutLabel,
  titleLabel,
  soonLabel,
  className,
  onClose,
  closeLabel,
}: SidebarProps): React.ReactElement {
  const isEs = locale === "es";
  const [signingOut, setSigningOut] = React.useState(false);

  async function handleSignOut(): Promise<void> {
    if (signingOut) return;
    setSigningOut(true);
    onNavigate();
    try {
      await logout();
    } finally {
      window.location.assign(`/${locale}/login`);
    }
  }
  const systemRole = normalizeRole(employee.role);
  const supervisorLocked =
    systemRole === "supervisor" && employee.supervisorPortalUnlocked !== true;

  const roleName = React.useMemo(() => {
    return formatSystemRole(employee.role, isEs);
  }, [employee.role, isEs]);

  const panelTitle = React.useMemo(() => {
    const r = employee.role?.toLowerCase();
    if (r === "manager") return isEs ? "Panel de Gerente" : "Manager Panel";
    if (r === "supervisor")
      return isEs ? "Panel de Supervisor" : "Supervisor Panel";
    if (r === "super_admin") return isEs ? "Panel de Admin" : "Admin Panel";
    return isEs ? "Portal de Personal" : "Staff Portal";
  }, [employee.role, isEs]);

  return (
    <aside
      className={cn(
        "shrink-0 flex-col border-r border-sidebar-line bg-sidebar text-sidebar-ink scheme-dark",
        onClose ? "h-full w-full" : "sticky top-0 h-screen w-sidebar",
        className,
      )}
      aria-label={panelTitle || titleLabel}
    >
      {/* Photo band: the restaurant, its name and the panel */}
      <div className="relative h-sidebar-head shrink-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/sidebar-band.jpg"
          alt=""
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-b from-transparent to-scrim-strong"
        />
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="absolute right-2 top-2 flex size-10 cursor-pointer items-center justify-center rounded-full bg-scrim text-white transition-colors hover:bg-scrim-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <LuX aria-hidden="true" className="text-md" />
          </button>
        ) : null}
        <div className="absolute inset-x-4 bottom-4 flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-white p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand-mark.png"
              alt=""
              width={40}
              height={40}
              className="size-full rounded-md object-contain"
            />
          </span>
          <div className="min-w-0 flex-1 leading-heading">
            <span className="block truncate text-sm font-semibold text-white">
              {workspace.split(",")[0] || "Baysics"}
            </span>
            <span className="block truncate text-xs text-white/90">
              {panelTitle}
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-8">
        {groups.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || item.roles.includes(systemRole),
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.headingKey}>
              {group.headingKey === "groupWorkspace" ? null : (
                <p className="px-3 pb-1 pt-3 text-sm font-normal leading-meta text-sidebar-muted">
                  {headingFor(group.headingKey)}
                </p>
              )}
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const isLocked = supervisorLocked && item.requiresUnlock;
                  return (
                    <li key={item.href || "home"}>
                      <NavLink
                        href={`/${locale}/admin${item.href}`}
                        icon={item.icon}
                        label={labelFor(item.labelKey)}
                        active={isActive(item.href)}
                        onClick={onNavigate}
                        soon={item.soon ? soonLabel : undefined}
                        locked={isLocked}
                        locale={locale}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="flex h-footbar shrink-0 items-center gap-1 border-t border-sidebar-line px-3">
        <Link
          href={`/${locale}/admin/profile`}
          onClick={onNavigate}
          aria-label={isEs ? "Ver mi perfil" : "View my profile"}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white"
          >
            {employee.name
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()}
          </span>
          <div className="min-w-0 flex-1 leading-heading">
            <div className="truncate text-sm font-normal text-white">
              {employee.name}
            </div>
            <div className="truncate text-xs capitalize text-sidebar-ink">
              {roleName}
            </div>
          </div>
        </Link>
        {/* Sign out runs in the browser so the backend receives the cookie
            and can clear the HttpOnly session cookie directly. */}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label={signOutLabel}
          title={signOutLabel}
          className={cn(
            "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md",
            "text-sidebar-muted",
            "transition-colors duration-[var(--dur)] ease-[var(--ease)] hover:bg-white/10 hover:text-white",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
        >
          <LuLogOut aria-hidden="true" className="text-md" />
        </button>
      </div>
    </aside>
  );
}

function NavLink({
  href,
  icon,
  label,
  active,
  onClick,
  soon,
  locked = false,
  locale,
}: {
  href: string;
  icon: IconType;
  label: string;
  active: boolean;
  onClick: () => void;
  soon?: string;
  locked?: boolean;
  locale: string;
}): React.ReactElement {
  return (
    <Link
      href={href}
      onClick={onClick}
      title={
        locked
          ? locale === "es"
            ? "Completa tu formación para desbloquear"
            : "Complete your training to unlock"
          : undefined
      }
      aria-label={
        locked
          ? `${label} — ${locale === "es" ? "bloqueado hasta completar la formación" : "locked until training is complete"}`
          : label
      }
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex min-h-10 items-center gap-3 rounded-md px-3 py-2",
        "text-sm font-normal",
        "transition-[background-color,color,transform] duration-[var(--dur-press)] ease-[var(--ease)]",
        "active:scale-[var(--press)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        active
          ? "bg-brand-600 text-white"
          : "text-sidebar-ink hover:bg-white/10 hover:text-white",
      )}
    >
      <Icon
        icon={icon}
        className={cn("text-md", active ? "text-white" : "text-sidebar-ink")}
      />
      <span className={cn("flex-1 truncate", locked && "opacity-70")}>
        {label}
      </span>
      {soon ? (
        <span className="rounded-sm bg-white/10 px-2 py-0.5 text-xs font-semibold text-sidebar-ink">
          {soon}
        </span>
      ) : null}
    </Link>
  );
}
