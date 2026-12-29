import type { FutureAssignment } from "@/services/courses/types";

type Named = Array<{ id: string; name: string }>;

const sameIds = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((id) => b.includes(id));

export function isSameFutureAssignment(
  a: FutureAssignment,
  b: FutureAssignment,
): boolean {
  return (
    a.scope === b.scope &&
    a.isRequired === b.isRequired &&
    a.daysToComplete === b.daysToComplete &&
    sameIds(a.locationIds, b.locationIds) &&
    sameIds(a.jobIds, b.jobIds) &&
    sameIds(a.stationIds, b.stationIds)
  );
}

/** One line such as "Grill or Cashier at Downtown · 7 days · required". */
export function describeFutureAssignment(
  setting: FutureAssignment,
  names: { stations: Named; jobs: Named; locations: Named; isEs: boolean },
): string {
  const { isEs } = names;
  const pick = (list: Named, ids: string[]): string[] =>
    list.filter((item) => ids.includes(item.id)).map((item) => item.name);
  const or = isEs ? " o " : " or ";

  const targets = [
    ...pick(names.jobs, setting.jobIds),
    ...pick(names.stations, setting.stationIds),
  ];
  const who =
    setting.scope === "everyone"
      ? isEs
        ? "Todos"
        : "Everyone"
      : setting.scope === "supervisors_only"
        ? isEs
          ? "Supervisores"
          : "Supervisors"
        : targets.length > 0
          ? targets.join(or)
          : isEs
            ? "Roles o estaciones que ya no existen"
            : "Roles or stations that no longer exist";
  const places = pick(names.locations, setting.locationIds);
  const where =
    places.length > 0 ? `${isEs ? " en " : " at "}${places.join(or)}` : "";
  const days = setting.daysToComplete;
  return [
    who + where,
    isEs
      ? `${days} ${days === 1 ? "día" : "días"}`
      : `${days} ${days === 1 ? "day" : "days"}`,
    ...(setting.isRequired ? [isEs ? "obligatorio" : "required"] : []),
  ].join(" · ");
}
