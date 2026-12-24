export const MAX_NAME_LENGTH = 50;

export type SettingsTab = "roles" | "locations";

export type InlineFormState =
  | { kind: "closed" }
  | { kind: "add-role" }
  | { kind: "edit-role"; roleId: string }
  | { kind: "add-station"; roleId: string }
  | { kind: "edit-station"; stationId: string; fromRoleId: string | null }
  | { kind: "add-location" }
  | { kind: "edit-location"; locationId: string };

export type DeleteTarget =
  | { kind: "role"; id: string; name: string; stationCount: number }
  | { kind: "station"; id: string; name: string }
  | { kind: "location"; id: string; name: string };

export function sortByName<T extends { name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

export function validateEntityName(
  raw: string,
  existing: Array<{ id: string; name: string }>,
  excludeId: string | null,
  messages: {
    required: string;
    maxLength: string;
    duplicate: string;
  },
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: messages.required };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return { ok: false, error: messages.maxLength };
  }
  const needle = trimmed.toLowerCase();
  const isDup = existing.some(
    (item) =>
      item.id !== excludeId && item.name.trim().toLowerCase() === needle,
  );
  if (isDup) {
    return { ok: false, error: messages.duplicate };
  }
  return { ok: true, value: trimmed };
}
