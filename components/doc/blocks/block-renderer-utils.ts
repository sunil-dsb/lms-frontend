export function summarizeOldBlock(block: unknown, locale: "en" | "es"): string {
  const values: string[] = [];
  const walk = (value: unknown, key = ""): void => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((item) => walk(item, key));
      return;
    }
    const record = value as Record<string, unknown>;
    if (typeof record[locale] === "string") {
      const text = (record[locale] as string).trim();
      if (text && !["id", "src", "href"].includes(key)) values.push(text);
      return;
    }
    for (const [childKey, child] of Object.entries(record)) {
      if (["id", "src", "href", "type"].includes(childKey)) continue;
      if (typeof child === "string") {
        if (child.trim() && !["id", "src", "href", "kind"].includes(childKey))
          values.push(child.trim());
      } else {
        walk(child, childKey);
      }
    }
  };
  walk(block);
  return Array.from(new Set(values)).join("\n").slice(0, 900);
}
