import * as React from "react";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ApiException,
  fetchMe,
  listLocations,
  listProcedures,
  listRoles,
  listStations,
} from "@/lib/api";
import type {
  AdminEmployee,
  Procedure,
  Role,
  Station,
  TrainingProgressData,
} from "@/lib/types";
import { fetchTrainingProgress } from "@/lib/api/training-progress";
import { serverCookieHeader } from "@/lib/server-cookies";
import { fetchCourses, fetchMyTraining } from "@/services/courses/api";
import type { EmployeeTrainingResponse } from "@/services/courses/types";
import { fetchEmployees } from "@/services/employees/api";
import { getCategoryIcon } from "@/lib/category-icons";
import { canManageProcedures, isSupervisor } from "@/lib/rbac";
import {
  buildAttention,
  buildTrainingHome,
  coverOf,
  courseCoverOf,
  categoryName,
  missingSpanish,
  recentProcedures,
  relativeDays,
  resumeDraft,
  titleOf,
  type AttentionGroup,
  type TrainingPerson,
} from "../components/home/home-data";
import {
  AttentionList,
  ContinueTraining,
  HomeHeader,
  LibraryHealthCard,
  RecentSection,
  // StatStrip,
  TeamCard,
  TeamTraining,
  TrainingCompletionCard,
  type GroupCopy,
  type RecentCard,
  // type Stat,
} from "../components/home/HomeSections";
import {
  LuBookOpen,
  // LuClock,
  LuClipboardList,
  LuFileText,
  LuGraduationCap,
  LuPlus,
  LuUsers,
} from "react-icons/lu";
import { buttonClassName } from "@/components/ui/button";
import { isSupervisorPortalLocked } from "@/lib/supervisor-portal";

function Stat({
  label,
  value,
  icon,
  note,
  href,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  note: string;
  href: string;
  tone?: string;
}): React.ReactElement {
  return (
    <Link
      href={href}
      className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)] p-5 shadow-e1 block"
    >
      <div className="flex items-center justify-between text-[var(--color-ink-2)] text-sm">
        <span>{label}</span>
        {icon}
      </div>
      <div className="mt-2 text-2xl font-bold text-[var(--color-ink)]">
        {value}
      </div>
      <div className="mt-1 text-xs text-[var(--color-ink-3)]">{note}</div>
    </Link>
  );
}

interface PageProps {
  params: Promise<{ locale: string }>;
}

export const dynamic = "force-dynamic";

/**
 * The manager's home answers one question first: does anything need me? The
 * team's training leads, because that is what the owner is accountable for;
 * then the content chores (invites, missing Spanish, drafts) and the draft they
 * left open. Counts of how much content exists, empty categories and a recent
 * list the library already shows were removed: none of them asked anything of
 * the manager.
 */
export default async function AdminHomePage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin.home");
  const dateLabel = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  // Server components call the API client directly, so the browser's auth
  // cookie has to be forwarded explicitly (lib/http.ts's interceptor only
  // sees client-side cookies).
  const cookieHeader = await serverCookieHeader();

  let meId: string | null = null;
  let meRole: string | null = null;
  let lockedSupervisorName: string | null = null;
  let employees: AdminEmployee[] = [];
  let procedures: Procedure[] = [];
  let roles: Role[] = [];
  let stations: Station[] = [];
  let trainingProgress: TrainingProgressData | null = null;
  let recentCourses: Awaited<ReturnType<typeof fetchCourses>> | null = null;
  // Unlocked supervisors get their own home: team training, their team, their
  // own training. No course/library/authoring data — they can't act on it.
  let supervisorHome = false;
  let myTraining: EmployeeTrainingResponse | null = null;

  try {
    const me = await fetchMe(cookieHeader);
    meId = me.employee.id;
    meRole = me.employee.role;

    // Locked supervisors get a personal-training home. Skip the
    // team/progress/procedure calls below so the page does not leak team data
    // or issue gated API requests.
    if (isSupervisorPortalLocked(me.employee)) {
      lockedSupervisorName = me.employee.name;
    } else if (isSupervisor(meRole)) {
      supervisorHome = true;
      // Both team calls are scoped to direct reports by the backend.
      [employees, trainingProgress, myTraining] = await Promise.all([
        fetchAllVisibleEmployees(cookieHeader).catch(() => []),
        fetchTrainingProgress(cookieHeader, { includeAssignments: true })
          .then((r) => r.data)
          .catch(() => null),
        fetchMyTraining(cookieHeader).catch(() => null),
      ]);
    } else {
      const { locations } = await listLocations(cookieHeader);
      const location =
        locations.find((l) => l.id === me.employee.locationId) ?? locations[0];
      const locationId = location?.id ?? me.employee.locationId;
      [
        { employees },
        { procedures },
        { roles },
        { stations },
        trainingProgress,
        recentCourses,
      ] = await Promise.all([
        fetchAllVisibleEmployees(cookieHeader)
          .then((visibleEmployees) => ({
            employees: visibleEmployees,
          }))
          .catch(() => ({ employees: [] })),
        listProcedures({}, cookieHeader).catch(() => ({ procedures: [] })),
        listRoles(cookieHeader).catch(() => ({ roles: [] })),
        listStations(locationId, cookieHeader).catch(() => ({ stations: [] })),
        // The training card + stat share the admin/progress payload (with a
        // local catch so a backend blip empties the card instead of 500ing).
        fetchTrainingProgress(cookieHeader, { includeAssignments: true })
          .then((r) => r.data)
          .catch(() => null),
        // Recently updated courses: only the first page matters here.
        fetchCourses({ limit: 8, status: "published" }, cookieHeader).catch(
          () => null,
        ),
      ]);
    }
  } catch (err) {
    if (err instanceof ApiException) return <HomeError message={err.message} />;
    throw err;
  }

  if (lockedSupervisorName !== null) {
    return (
      <SupervisorLockedHome
        locale={locale}
        dateLabel={dateLabel}
        name={lockedSupervisorName}
      />
    );
  }

  const now = Date.now();
  const resume = resumeDraft(procedures, meId ?? null);

  const groups = supervisorHome
    ? []
    : buildAttention({
        locale,
        now,
        meId,
        employees,
        procedures,
        roles,
        stations,
        resume,
        t: {
          inviteTitle: (name) => t("inviteTitle", { name }),
          invitedAgo: (when) => t("invitedAgo", { when }),
          readsSpanish: t("readsSpanish"),
          spanishTitle: (title) => t("spanishTitle", { title }),
          spanishReaders: (count) => t("spanishReaders", { count }),
          editedAgo: (when, name) =>
            name ? t("editedAgoBy", { when, name }) : t("editedAgo", { when }),
          noSpanishYet: t("noSpanishYet"),
          resumeMeta: (when) => t("resumeMeta", { when }),
          uncategorised: t("uncategorised"),
        },
      });

  // The Team training card and the Training stat read the live admin/progress
  // payload — the same rows the Progress tab renders, so the two never disagree.
  const nameById = new Map(employees.map((e) => [e.id, e.name]));
  const training = buildTrainingHome({
    progress: trainingProgress ?? {
      summary: { completed: 0, inProgress: 0, overdue: 0 },
      employees: [],
      courses: [],
    },
    locale,
    now,
    lineLabel: (state, at) => {
      const when = relativeDays(at, locale, now);
      if (state === "complete") return t("training.doneAgo", { when });
      return t(state === "overdue" ? "training.wasDue" : "training.due", {
        when,
      });
    },
  });

  // Four numbers the owner can act on; each card opens its page.
  const active = employees.filter((e) => e.status === "active").length;
  const invited = employees.filter((e) => e.status === "pending").length;
  const live = procedures.filter(
    (p) => p.status === "published" && !p.isArchived,
  );
  const drafts = procedures.filter(
    (p) => p.status === "draft" && !p.isArchived,
  ).length;
  const noSpanish = live.filter((p) => missingSpanish(p)).length;
  const trainedPct = training.total
    ? Math.round((training.complete / training.total) * 100)
    : 0;
  const canManage = canManageProcedures(meRole);

  // Training and Team are the two overview cards above the strip.
  const trainingOpen = Math.max(
    0,
    training.total - training.complete - training.overdueCount,
  );
  const teamTotal = active + invited;
  const teamPeople = [
    ...employees.filter((e) => e.status === "active"),
    ...employees.filter((e) => e.status === "pending"),
  ]
    .slice(0, 5)
    .map((e) => ({ key: e.id, name: e.name, avatar: avatarFor(e.id) }));

  if (supervisorHome) {
    // Own training, counted the way the Progress tab counts assignments.
    const today = new Date().setHours(0, 0, 0, 0);
    const mine = myTraining?.assignments ?? [];
    const myDone = mine.filter((a) => a.courseCompletedAt).length;
    const myOverdue = mine.filter(
      (a) => !a.courseCompletedAt && new Date(a.dueDate).getTime() < today,
    ).length;
    const myOpen = mine.length - myDone - myOverdue;

    // Continue my training: the unfinished course to pick up next — overdue
    // first, then one already started, then the earliest due.
    const isLate = (d: string) => new Date(d).getTime() < today;
    const nextMine = mine
      .filter((a) => !a.courseCompletedAt)
      .sort(
        (x, y) =>
          Number(isLate(y.dueDate)) - Number(isLate(x.dueDate)) ||
          Number(y.completedChapterCount > 0) -
            Number(x.completedChapterCount > 0) ||
          new Date(x.dueDate).getTime() - new Date(y.dueDate).getTime(),
      )
      .slice(0, 2);

    // Hasn't started yet: team members with open training who have not
    // opened any of it (overdue people are already listed above).
    const notStartedPeople: TrainingPerson[] = (
      trainingProgress?.employees ?? []
    )
      .filter((e) => {
        const as = e.assignments ?? [];
        return (
          as.length > 0 &&
          as.every((a) => !a.isComplete && !a.isStarted) &&
          !as.some((a) => a.isOverdue)
        );
      })
      .map((e) => {
        const as = [...(e.assignments ?? [])].sort(
          (x, y) =>
            new Date(x.dueDate).getTime() - new Date(y.dueDate).getTime(),
        );
        return {
          key: e.employeeId,
          name: e.name,
          initials: e.name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0]!.toUpperCase())
            .join(""),
          courses: as.map((a) =>
            locale === "es"
              ? a.courseTitleEs || a.courseTitleEn
              : a.courseTitleEn || a.courseTitleEs,
          ),
          dueAt: as[0]!.dueDate,
          trainings: [],
        };
      })
      .sort(
        (x, y) => new Date(x.dueAt).getTime() - new Date(y.dueAt).getTime(),
      );
    const dueWeek = training.dueThisWeek.reduce(
      (n, p) => n + p.courses.length,
      0,
    );
    // Headline: team training only — no invite or library counts.
    const supervisorHeadline =
      training.overdueCount > 0
        ? t("supervisor.headlineOverdue", { count: training.overdueCount })
        : dueWeek > 0
          ? t("headlineDueWeek", { count: dueWeek })
          : t("headlineClear");

    return (
      <div className="mx-auto max-w-page space-y-8 pb-12">
        <HomeHeader
          place={dateLabel}
          headline={supervisorHeadline}
          actions={[
            {
              href: `/${locale}/admin/training`,
              label: t("supervisor.assignTraining"),
              icon: LuGraduationCap,
              primary: true,
            },
            {
              href: `/${locale}/admin/library`,
              label: t("supervisor.viewProcedures"),
              icon: LuClipboardList,
            },
          ]}
        />

        <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
          <TrainingCompletionCard
            href={`/${locale}/admin/training/progress`}
            icon={LuGraduationCap}
            label={t("supervisor.teamTraining")}
            done={training.complete}
            open={trainingOpen}
            overdue={training.overdueCount}
            copy={{
              complete: t("stat.complete"),
              legendComplete: t("stat.legendComplete"),
              legendOpen: t("stat.legendOpen"),
              legendOverdue: t("stat.legendOverdue"),
              aria: t("stat.trainingAria", {
                pct: trainedPct,
                total: training.total,
                done: training.complete,
                open: trainingOpen,
                overdue: training.overdueCount,
              }),
            }}
          />
          {/* Supervisors can't act on invites, so this always opens the
              plain team list. */}
          <TeamCard
            href={`/${locale}/admin/employees`}
            icon={LuUsers}
            label={t("stat.team")}
            total={teamTotal}
            joined={active}
            invited={invited}
            people={teamPeople}
            copy={{
              summary: t("stat.teamSummary", {
                count: teamTotal,
                pct: teamTotal ? Math.round((active / teamTotal) * 100) : 0,
              }),
              invited: t("stat.teamInvited", { count: invited }),
              allJoined:
                teamTotal === 0
                  ? t("supervisor.noTeam")
                  : t("stat.teamAllJoined"),
              barAria: t("stat.teamBarAria", {
                joined: active,
                total: teamTotal,
              }),
            }}
          />
          {/* Same card as team training, fed with the supervisor's own
              assignments. */}
          <TrainingCompletionCard
            href={`/${locale}/admin/my-training`}
            icon={LuBookOpen}
            label={t("supervisor.myTraining")}
            done={myDone}
            open={myOpen}
            overdue={myOverdue}
            copy={{
              complete: t("stat.complete"),
              legendComplete: t("stat.legendComplete"),
              legendOpen: t("stat.legendOpen"),
              legendOverdue: t("stat.legendOverdue"),
              aria: t("supervisor.myTrainingAria", {
                pct: mine.length ? Math.round((myDone / mine.length) * 100) : 0,
                total: mine.length,
                done: myDone,
                open: myOpen,
                overdue: myOverdue,
              }),
            }}
          />
        </div>

        {nextMine.length > 0 ? (
          <ContinueTraining
            heading={t("supervisor.continueHeading")}
            seeAll={{
              href: `/${locale}/admin/my-training`,
              label: t("supervisor.myTraining"),
            }}
            items={nextMine.map((a) => ({
              key: a.assignmentId,
              href: `/${locale}/admin/my-training/${a.courseId}`,
              title:
                (locale === "es"
                  ? a.titleEs || a.titleEn
                  : a.titleEn || a.titleEs) || "",
              detail:
                a.completedChapterCount > 0 &&
                a.currentChapterNumber &&
                a.chapterCount > 0
                  ? t("supervisor.chapterOf", {
                      chapter: a.currentChapterNumber,
                      total: a.chapterCount,
                    })
                  : t("supervisor.notOpened"),
              due: t(isLate(a.dueDate) ? "training.wasDue" : "training.due", {
                when: relativeDays(a.dueDate, locale, now),
              }),
              overdue: isLate(a.dueDate),
            }))}
          />
        ) : null}

        <TeamTraining
          summary={training}
          heading={t("training.heading")}
          progress={t("training.complete", {
            done: training.complete,
            total: training.total,
          })}
          seeAll={{
            href: `/${locale}/admin/training/progress`,
            label: t("training.seeAll"),
          }}
          locale={locale}
          groups={{
            overdue: t("training.overdue"),
            dueThisWeek: t("training.dueThisWeek"),
          }}
          dueLabel={(p, overdue) =>
            t(overdue ? "training.wasDue" : "training.due", {
              when: relativeDays(p.dueAt, locale, now),
            })
          }
          notStarted={{
            title: t("supervisor.notStarted"),
            people: notStartedPeople,
            dueLabel: (p) =>
              t("training.due", { when: relativeDays(p.dueAt, locale, now) }),
          }}
          more={(count) => t("training.more", { count })}
          empty={{
            title: t("training.clearTitle"),
            body: t("training.clearBody"),
          }}
        />
      </div>
    );
  }

  // The 4th card (Overdue) is off: the design has three cards, and the
  // overdue count is in the Training completion legend. Library is its own card.
  // const stats: Stat[] = [
  //   {
  //     label: t("stat.overdue"),
  //     icon: LuClock,
  //     value: String(training.overdue.length),
  //     note: t("stat.overdueNote", { count: training.overdue.length }),
  //     tone: training.overdue.length ? "bad" : undefined,
  //     href: `/${locale}/admin/training/progress?status=overdue`,
  //   },
  //   {
  //     label: t("stat.library"),
  //     icon: LuBookOpen,
  //     value: String(live.length),
  //     note: !canManage
  //       ? `procedures live on the floor`
  //       : drafts || noSpanish
  //         ? [
  //             drafts ? t("stat.libraryDrafts", { count: drafts }) : null,
  //             noSpanish
  //               ? t("stat.libraryNoSpanish", { count: noSpanish })
  //               : null,
  //           ]
  //             .filter(Boolean)
  //             .join(" · ")
  //         : t("stat.libraryClear"),
  //     tone: canManage && (drafts || noSpanish) ? "caution" : undefined,
  //     href: `/${locale}/admin/library`,
  //   },
  // ];

  // Cap "Needs attention" at ten rows: past that the card outgrows the page
  // and the count badge alone tells the manager the size of the backlog.
  const ATTENTION_MAX = 10;
  const filteredGroups = !canManage
    ? groups.filter((g) => g.kind === "invite")
    : groups;
  const cappedGroups: AttentionGroup[] = [];
  let attentionQuota = ATTENTION_MAX;
  for (const g of filteredGroups) {
    if (attentionQuota <= 0) break;
    const items = g.items.slice(0, attentionQuota);
    attentionQuota -= items.length;
    cappedGroups.push({ ...g, items });
  }
  const attentionTotal = cappedGroups.reduce((n, g) => n + g.items.length, 0);

  const total = training.overdueCount + attentionTotal;
  // Assignments (not people) due in the next 7 days. Not urgent enough to count
  // as "things need you", but the headline must not claim the day is clear
  // while the Team training card below lists them.
  const dueThisWeekCount = training.dueThisWeek.reduce(
    (n, p) => n + p.courses.length,
    0,
  );
  const headline =
    total > 0
      ? t("headline", { count: total })
      : dueThisWeekCount > 0
        ? t("headlineDueWeek", { count: dueThisWeekCount })
        : t("headlineClear");

  const groupCopy: Record<AttentionGroup["kind"], GroupCopy> = {
    invite: {
      title: t("group.invite.title"),
      action: t("group.invite.action"),
      tone: "warn",
    },
    spanish: {
      title: t("group.spanish.title"),
      action: t("group.spanish.action"),
      tone: "bad",
    },
    resume: { title: t("resumeEyebrow"), action: t("resumeCta"), tone: "ink" },
    draft: {
      title: t("group.draft.title"),
      action: t("group.draft.action"),
      tone: "ink",
    },
  };

  // Recently updated: procedures and courses together, newest first, three
  // cards regardless of kind.
  const updatedAgoOf = (iso: string, authorId?: string): string => {
    const when = relativeDays(iso, locale, now);
    const name = authorId ? nameById.get(authorId) : undefined;
    return name ? t("updatedAgoBy", { when, name }) : t("updatedAgo", { when });
  };
  const courseTitleOf = (c: { titleEn: string; titleEs: string }): string =>
    (locale === "es" ? c.titleEs || c.titleEn : c.titleEn || c.titleEs) || "";
  const recentCards: RecentCard[] = [
    ...recentProcedures(procedures, 3).map((p) => ({
      key: `proc-${p.id}`,
      updatedAt: new Date(p.updatedAt).getTime(),
      href: `/${locale}/admin/library/${p.slug}`,
      title: titleOf(p, locale),
      cover: coverOf(p, locale),
      icon: p.category ? getCategoryIcon(p.category) : LuFileText,
      statusLabel:
        p.status === "draft" ? t("statusDraft") : t("statusPublished"),
      statusTone: (p.status === "published" ? "ok" : "neutral") as
        "ok" | "neutral",
      badgeLabel: categoryName(p.category, locale),
      badgeIcon: p.category ? getCategoryIcon(p.category) : undefined,
      meta: updatedAgoOf(p.updatedAt, p.createdBy),
    })),
    ...(recentCourses?.items ?? []).map((c) => ({
      key: `course-${c.id}`,
      updatedAt: new Date(c.updatedAt).getTime(),
      href: `/${locale}/admin/training/${c.id}`,
      title: courseTitleOf(c),
      cover: courseCoverOf(c, locale),
      icon: LuGraduationCap,
      statusLabel: t("statusPublished"),
      statusTone: "ok" as const,
      badgeLabel: t("badgeCourse"),
      badgeIcon: LuGraduationCap,
      meta: updatedAgoOf(c.updatedAt),
    })),
  ]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 3)
    .map(({ updatedAt: _u, ...card }) => card);

  return (
    <div className="mx-auto max-w-page space-y-8 pb-12">
      {/* Primary call to action: Managers/Admins can create procedures; Supervisors assign training */}
      <HomeHeader
        place={dateLabel}
        headline={headline}
        actions={
          canManage
            ? [
                {
                  href: `/${locale}/admin/library/new`,
                  label: t("actionCreate"),
                  icon: LuPlus,
                  primary: true,
                },
              ]
            : [
                {
                  href: `/${locale}/admin/training`,
                  label: t("supervisor.assignTraining"),
                  icon: LuGraduationCap,
                  primary: true,
                },
              ]
        }
      />

      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        <TrainingCompletionCard
          href={`/${locale}/admin/training/progress`}
          icon={LuGraduationCap}
          label={t("stat.trainingCompletion")}
          done={training.complete}
          open={trainingOpen}
          overdue={training.overdueCount}
          copy={{
            complete: t("stat.complete"),
            legendComplete: t("stat.legendComplete"),
            legendOpen: t("stat.legendOpen"),
            legendOverdue: t("stat.legendOverdue"),
            aria: t("stat.trainingAria", {
              pct: trainedPct,
              total: training.total,
              done: training.complete,
              open: trainingOpen,
              overdue: training.overdueCount,
            }),
          }}
        />
        <TeamCard
          href={
            invited
              ? `/${locale}/admin/employees?status=pending`
              : `/${locale}/admin/employees`
          }
          icon={LuUsers}
          label={t("stat.team")}
          total={teamTotal}
          joined={active}
          invited={invited}
          people={teamPeople}
          copy={{
            summary: t("stat.teamSummary", {
              count: teamTotal,
              pct: teamTotal ? Math.round((active / teamTotal) * 100) : 0,
            }),
            invited: t("stat.teamInvited", { count: invited }),
            allJoined: t("stat.teamAllJoined"),
            barAria: t("stat.teamBarAria", {
              joined: active,
              total: teamTotal,
            }),
          }}
        />
        <LibraryHealthCard
          href={`/${locale}/admin/library`}
          icon={LuBookOpen}
          label={t("stat.libraryHealth")}
          bilingual={live.length - noSpanish}
          missingSpanish={noSpanish}
          drafts={drafts}
          copy={{
            summary: t("stat.librarySummary", {
              done: live.length - noSpanish,
              total: live.length + drafts,
            }),
            legendBilingual: t("stat.legendBilingual"),
            legendMissing: t("stat.legendMissing"),
            legendDraft: t("stat.legendDraft"),
            barAria: t("stat.libraryBarAria", {
              bilingual: live.length - noSpanish,
              missing: noSpanish,
              drafts,
            }),
          }}
        />
      </div>
      {/* <StatStrip stats={stats} /> */}

      <TeamTraining
        summary={training}
        heading={t("training.heading")}
        progress={t("training.complete", {
          done: training.complete,
          total: training.total,
        })}
        seeAll={{
          href: `/${locale}/admin/training/progress`,
          label: t("training.seeAll"),
        }}
        locale={locale}
        groups={{
          overdue: t("training.overdue"),
          dueThisWeek: t("training.dueThisWeek"),
        }}
        dueLabel={(p, overdue) =>
          t(overdue ? "training.wasDue" : "training.due", {
            when: relativeDays(p.dueAt, locale, now),
          })
        }
        more={(count) => t("training.more", { count })}
        empty={{
          title: t("training.clearTitle"),
          body: t("training.clearBody"),
        }}
      />

      {/* With nothing in it, the card was a large box saying so. The headline
          already says whether anything needs the manager. */}
      {cappedGroups.length > 0 ? (
        <AttentionList
          heading={t("attentionHeading")}
          groups={cappedGroups}
          copy={groupCopy}
          empty={{ title: t("clearTitle"), body: t("clearBody") }}
        />
      ) : null}

      {/* The library's and courses' latest, with its photographs, across the
          page — whichever was touched last, both kinds in one recent list. */}
      <RecentSection
        heading={t("recentHeading")}
        seeAll={t("recentSeeAll")}
        seeAllHref={`/${locale}/admin/library`}
        cards={recentCards}
      />
    </div>
  );
}

function SupervisorLockedHome({
  locale,
  dateLabel,
  name,
}: {
  locale: string;
  dateLabel: string;
  name: string;
}): React.ReactElement {
  const isEs = locale === "es";
  const firstName = name.split(" ").filter(Boolean)[0] ?? name;
  const trainingCopy = {
    complete: isEs ? "Completado" : "Complete",
    legendComplete: isEs ? "Completados" : "Complete",
    legendOpen: isEs ? "En progreso" : "In progress",
    legendOverdue: isEs ? "Atrasados" : "Overdue",
    aria: isEs
      ? "Formaci\u00f3n de demostraci\u00f3n"
      : "Demo team training completion",
  };
  const teamCopy = {
    summary: isEs ? "5 personas" : "5 people",
    invited: isEs ? "1 invitado" : "1 invited",
    allJoined: isEs ? "Todos unidos" : "All joined",
    barAria: isEs ? "El equipo se ha unido" : "Team joined",
  };
  const libraryCopy = {
    summary: isEs ? "Estado de la biblioteca" : "Library health",
    legendBilingual: isEs ? "En ambos idiomas" : "In both languages",
    legendMissing: isEs ? "Falta espa\u00f1ol" : "Missing Spanish",
    legendDraft: isEs ? "Borrador" : "Draft",
    barAria: isEs ? "Estado de demostraci\u00f3n" : "Demo library health",
  };

  return (
    <div className="mx-auto max-w-page space-y-8 pb-12">
      <HomeHeader
        place={dateLabel}
        headline={
          isEs
            ? `${firstName}, completa tu formaci\u00f3n para desbloquear tu equipo.`
            : `${firstName}, finish your training to unlock your team.`
        }
        actions={[
          {
            href: `/${locale}/admin/my-training`,
            label: isEs ? "Ir a Mi formaci\u00f3n" : "Go to My Training",
            icon: LuGraduationCap,
            primary: true,
          },
          {
            href: `/${locale}/admin/library`,
            label: isEs ? "Ver procedimientos" : "View procedures",
            icon: LuClipboardList,
          },
        ]}
      />

      <div
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        style={{
          filter: "blur(4px)",
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        <TrainingCompletionCard
          href={`/${locale}/admin/training/progress`}
          icon={LuGraduationCap}
          label={isEs ? "Formaci\u00f3n del equipo" : "Team training"}
          done={6}
          open={3}
          overdue={2}
          copy={trainingCopy}
        />
        <TeamCard
          href={`/${locale}/admin/employees`}
          icon={LuUsers}
          label={isEs ? "Equipo" : "Team"}
          total={5}
          joined={4}
          invited={1}
          people={[
            { key: "demo-1", name: "Jordan Lee", avatar: avatarFor("demo-1") },
            { key: "demo-2", name: "Maya Patel", avatar: avatarFor("demo-2") },
            { key: "demo-3", name: "Alex Rivera", avatar: avatarFor("demo-3") },
            { key: "demo-4", name: "Sam Chen", avatar: avatarFor("demo-4") },
          ]}
          copy={teamCopy}
        />
        <LibraryHealthCard
          href={`/${locale}/admin/library`}
          icon={LuBookOpen}
          label={isEs ? "Estado de la biblioteca" : "Library health"}
          bilingual={8}
          missingSpanish={2}
          drafts={1}
          copy={libraryCopy}
        />
      </div>
      <TeamTraining
        summary={{
          total: 1,
          complete: 0,
          overdueCount: 0,
          overdue: [],
          dueThisWeek: [
            {
              key: "demo-1",
              name: "Jordan Lee",
              initials: "JL",
              courses: [
                isEs ? "Curso de seguridad alimentaria" : "Food safety course",
              ],
              dueAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
              trainings: [],
            },
          ],
        }}
        heading={isEs ? "Capacitación del equipo" : "Team training"}
        progress={
          isEs ? "0 de 1 capacitaciones completadas" : "0 of 1 trainings done"
        }
        seeAll={{
          href: `/${locale}/admin/training/progress`,
          label: isEs ? "Toda la capacitación" : "All training",
        }}
        locale={locale}
        groups={{
          overdue: isEs ? "Atrasado" : "Overdue",
          dueThisWeek: isEs ? "Vence esta semana" : "Due this week",
        }}
        empty={{
          title: "",
          body: "",
        }}
        dueLabel={() => (isEs ? "Vence en 3 días" : "Due in 3 days")}
        more={(n) => (isEs ? `${n} más` : `${n} more`)}
        isBlurred={true}
      />
    </div>
  );
}
/** One of the nine illustrated faces from the design canvas, picked from the
 *  employee's id so a person always gets the same one. */
function avatarFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return `/img/avatars/a${(h % 9) + 1}.svg`;
}

async function fetchAllVisibleEmployees(
  cookieHeader: string,
): Promise<AdminEmployee[]> {
  const limit = 100;
  const firstPage = await fetchEmployees(
    { status: "all", page: 1, limit },
    cookieHeader,
  );
  if (firstPage.meta.totalPages <= 1) return firstPage.employees;

  const remainingPages = await Promise.all(
    Array.from({ length: firstPage.meta.totalPages - 1 }, (_, index) =>
      fetchEmployees({ status: "all", page: index + 2, limit }, cookieHeader),
    ),
  );
  return [
    ...firstPage.employees,
    ...remainingPages.flatMap((page) => page.employees),
  ];
}

function HomeError({ message }: { message: string }): React.ReactElement {
  return (
    <div
      role="alert"
      className="mx-auto max-w-narrow rounded-[var(--radius-lg)] bg-[var(--color-bad-tint)] p-6"
    >
      <p className="font-semibold text-[var(--color-bad)]">{message}</p>
    </div>
  );
}
