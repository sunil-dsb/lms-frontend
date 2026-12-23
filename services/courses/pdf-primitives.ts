// ---------------------------------------------------------------------------
// Low-level PDF drawing
// ---------------------------------------------------------------------------

export type RGB = [number, number, number];
const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];

// DESIGN.md tokens
export const C = {
  ink: hex("#1c1b19"),
  ink2: hex("#4a4843"),
  ink3: hex("#7a776f"),
  line: hex("#e5e4e0"),
  line2: hex("#d0cec8"),
  panel: hex("#f7f7f5"),
  brand: hex("#c94327"),
  ok: hex("#166534"),
  okTint: hex("#dcfce7"),
  warn: hex("#92400e"),
  warnTint: hex("#fef3c7"),
  bad: hex("#b91c1c"),
  badTint: hex("#fee2e2"),
  white: hex("#ffffff"),
};

/** Encode text for a Helvetica / WinAnsiEncoding literal string. Latin-1
 *  characters (á, ñ, ü…) are kept as octal escapes rather than stripped. */
export function pdfText(input: string | number): string {
  const special: Record<string, number> = {
    "—": 0x97,
    "–": 0x96,
    "•": 0x95,
    "‘": 0x91,
    "’": 0x92,
    "“": 0x93,
    "”": 0x94,
    "…": 0x85,
  };
  let out = "";
  for (const ch of String(input)) {
    const code = special[ch] ?? ch.codePointAt(0) ?? 0;
    if (ch === "\\" || ch === "(" || ch === ")") out += `\\${ch}`;
    else if (code >= 0x20 && code < 0x7f) out += ch;
    else if (code >= 0x80 && code <= 0xff)
      out += `\\${code.toString(8).padStart(3, "0")}`;
    else if (code === 0x2192) out += "->";
    // anything else is outside WinAnsi — drop it
  }
  return out;
}

/** Rough Helvetica advance width — good enough for truncation/right-align. */
export function textWidth(text: string, size: number, bold = false): number {
  let w = 0;
  for (const ch of text) {
    if ("il.,:;|!'".includes(ch)) w += 0.25;
    else if ("fjrt() -".includes(ch)) w += 0.33;
    else if ("mwMW%".includes(ch)) w += 0.85;
    else if (ch >= "A" && ch <= "Z") w += 0.66;
    else if (ch >= "0" && ch <= "9") w += 0.556;
    else w += 0.52;
  }
  return w * size * (bold ? 1.06 : 1);
}

export function fit(
  text: string,
  maxWidth: number,
  size: number,
  bold = false,
): string {
  if (textWidth(text, size, bold) <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && textWidth(`${t}…`, size, bold) > maxWidth)
    t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

export function wrap(
  text: string,
  maxWidth: number,
  size: number,
  bold = false,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size, bold) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export const PAGE_W = 792; // Letter landscape — wide enough for the table
export const PAGE_H = 612;
export const M = 44;
export const CONTENT_W = PAGE_W - M * 2;
export const TOP = PAGE_H - 100; // below running header
export const BOTTOM = 52; // above footer

export class Doc {
  pages: string[][] = [];
  y = TOP;

  constructor() {
    this.newPage();
  }

  get cmds(): string[] {
    return this.pages[this.pages.length - 1]!;
  }

  newPage(): void {
    this.pages.push([]);
    this.y = TOP;
  }

  /** Start a new page unless `h` points still fit. */
  ensure(h: number): void {
    if (this.y - h < BOTTOM) this.newPage();
  }

  rect(x: number, y: number, w: number, h: number, fill: RGB): void {
    this.cmds.push(
      `${fill.join(" ")} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`,
    );
  }

  line(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: RGB,
    width = 0.6,
  ): void {
    this.cmds.push(
      `${color.join(" ")} RG ${width} w ${x1} ${y1.toFixed(1)} m ${x2} ${y2.toFixed(1)} l S`,
    );
  }

  text(
    x: number,
    y: number,
    value: string,
    opts: {
      size?: number;
      bold?: boolean;
      color?: RGB;
      align?: "left" | "right";
    } = {},
  ): void {
    const size = opts.size ?? 10;
    const bold = opts.bold ?? false;
    const px = opts.align === "right" ? x - textWidth(value, size, bold) : x;
    this.cmds.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${(opts.color ?? C.ink).join(" ")} rg ${px.toFixed(1)} ${y.toFixed(1)} Td (${pdfText(value)}) Tj ET`,
    );
  }

  paragraph(
    value: string,
    opts: {
      size?: number;
      color?: RGB;
      indent?: number;
      bullet?: boolean;
    } = {},
  ): void {
    const size = opts.size ?? 10;
    const indent = opts.indent ?? 0;
    const bulletPad = opts.bullet ? 12 : 0;
    const lines = wrap(value, CONTENT_W - indent - bulletPad, size);
    this.ensure(lines.length * (size + 4));
    lines.forEach((l, i) => {
      if (opts.bullet && i === 0) {
        this.rect(M + indent + 2, this.y + size * 0.3, 3.5, 3.5, C.brand);
      }
      this.text(M + indent + bulletPad, this.y, l, {
        size,
        color: opts.color ?? C.ink2,
      });
      this.y -= size + 4;
    });
  }
}
