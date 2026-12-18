/**
 * Client-side PDF generator for the Training & Compliance report.
 *
 * Builds a plain PDF 1.4 (no third-party dependency) that reads as a report,
 * not a data dump:
 *   1. Summary page — headline numbers, a status breakdown bar, findings
 *      written as sentences, and the "needs attention" lists.
 *   2. Detail — per employee (what they finished, what is pending, how late
 *      they are) or per course (who finished, who has not, average time).
 *
 * Colours follow DESIGN.md status tokens: --ok, --warn-ink, --bad, ink family.
 */

import type {
  EmployeeProgressAssignment,
  EmployeeProgressRow,
} from "@/lib/types";

export interface PdfReportOptions {
  locale: string;
  groupBy: "employee" | "course";
  /** Every employee in scope, with `assignments` included (unpaginated). */
  employees: EmployeeProgressRow[];
  /** Course ids to report on in course mode (after status/search filters).
   *  Omit to report on every course found in `employees`. */
  courseIds?: string[];
  /** Human description of the filters applied, printed under the title. */
  scopeLabel?: string;
}

// ---------------------------------------------------------------------------
// Copy
// ---------------------------------------------------------------------------

const COPY = {
  en: {
    title: "Training & Compliance Report",
    generated: "Generated",
    page: "Page",
  },
  es: {
    title: "Informe de capacitación y cumplimiento",
    generated: "Generado",
    page: "Página",
  },
};
type Copy = (typeof COPY)["en"];

// ---------------------------------------------------------------------------
// Calculations — exported so the UI and tests can share them.
// ---------------------------------------------------------------------------

const DAY = 1000 * 60 * 60 * 24;

function startOfToday(): number {
  return new Date().setHours(0, 0, 0, 0);
}

export function daysOverdue(dueDate: string, today = startOfToday()): number {
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((today - due.getTime()) / DAY));
}

function pct(done: number, total: number): number {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

interface CourseAgg {
  id: string;
  titleEn: string;
  titleEs: string;
  people: Array<{ name: string; a: EmployeeProgressAssignment }>;
}

function aggregateCourses(employees: EmployeeProgressRow[]): CourseAgg[] {
  const map = new Map<string, CourseAgg>();
  for (const e of employees) {
    for (const a of e.assignments ?? []) {
      let c = map.get(a.courseId);
      if (!c) {
        c = {
          id: a.courseId,
          titleEn: a.courseTitleEn,
          titleEs: a.courseTitleEs,
          people: [],
        };
        map.set(a.courseId, c);
      }
      c.people.push({ name: e.name, a });
    }
  }
  return [...map.values()];
}

// ---------------------------------------------------------------------------
// Low-level PDF drawing
// ---------------------------------------------------------------------------

type RGB = [number, number, number];
const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];

// DESIGN.md tokens
const C = {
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
function pdfText(input: string | number): string {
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
function textWidth(text: string, size: number, bold = false): number {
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

function fit(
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

function wrap(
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

const PAGE_W = 792; // Letter landscape — wide enough for the table
const PAGE_H = 612;
const M = 44;
const CONTENT_W = PAGE_W - M * 2;
const TOP = PAGE_H - 100; // below running header
const BOTTOM = 52; // above footer

class Doc {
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

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(locale === "es" ? "es-MX" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const TABLE_COPY = {
  en: {
    byEmployee: "Training report — by employee",
    byCourse: "Training report — by course",
    lowestFirst: "lowest completion first",
    employee: "Employee",
    course: "Course",
    assigned: "Assigned",
    completed: "Completed",
    progress: "Progress",
    pendingCourses: "Pending courses (due date)",
    completedCourses: "Completed courses (date)",
    pendingPeople: "Pending (due date)",
    completedPeople: "Completed (date)",
    nextDue: "Next due date",
    overdue: (n: number) => `overdue ${n}d`,
    none: "No data for the selected filters.",
    highlights: "Highlights",
    details: "Details",
    tEmployees: "Employees",
    tFullyTrained: "Fully trained",
    tOverall: "Overall progress",
    tOverdue: "Overdue courses",
    tCourses: "Courses",
    tCoursesDone: "Completed by everyone",
    tAvg: "Average completion",
    tPendingPeople: "People still pending",
    ofTotal: (d: number, t: number) => `${d} of ${t}`,
    assignmentsDone: (d: number, t: number) =>
      `${d} of ${t} course assignments done`,
    acrossPeople: (n: number) => `across ${n} ${n === 1 ? "person" : "people"}`,
    seats: (n: number) =>
      `${n} course ${n === 1 ? "assignment" : "assignments"} not finished`,
    withTraining: "with assigned training",
    hNotStarted: (names: string) => `Not started any course yet: ${names}.`,
    hBehind: (names: string) => `Furthest behind: ${names}.`,
    hOverdue: (names: string) => `Overdue: ${names}.`,
    hNextDue: (date: string, who: string) => `Next deadline: ${date} — ${who}.`,
    hAllDone: "Everyone has finished their assigned training.",
    hLowest: (t: string, p: number) => `Furthest behind: "${t}" at ${p}%.`,
    hHighest: (t: string, p: number) => `Closest to done: "${t}" at ${p}%.`,
    hCourseOverdue: (n: number) =>
      `${n} overdue ${n === 1 ? "assignment" : "assignments"} — see the Pending column.`,
  },
  es: {
    byEmployee: "Informe de capacitación — por empleado",
    byCourse: "Informe de capacitación — por curso",
    lowestFirst: "menor avance primero",
    employee: "Empleado",
    course: "Curso",
    assigned: "Asignados",
    completed: "Terminados",
    progress: "Avance",
    pendingCourses: "Cursos pendientes (vence)",
    completedCourses: "Cursos terminados (fecha)",
    pendingPeople: "Pendientes (vence)",
    completedPeople: "Terminado (fecha)",
    nextDue: "Próximo vencimiento",
    overdue: (n: number) => `vencido ${n}d`,
    none: "No hay datos para los filtros seleccionados.",
    highlights: "Puntos clave",
    details: "Detalle",
    tEmployees: "Empleados",
    tFullyTrained: "Capacitación completa",
    tOverall: "Avance general",
    tOverdue: "Cursos vencidos",
    tCourses: "Cursos",
    tCoursesDone: "Terminados por todos",
    tAvg: "Avance promedio",
    tPendingPeople: "Personas pendientes",
    ofTotal: (d: number, t: number) => `${d} de ${t}`,
    assignmentsDone: (d: number, t: number) =>
      `${d} de ${t} asignaciones terminadas`,
    acrossPeople: (n: number) => `en ${n} ${n === 1 ? "persona" : "personas"}`,
    seats: (n: number) =>
      `${n} ${n === 1 ? "asignación sin terminar" : "asignaciones sin terminar"}`,
    withTraining: "con capacitación asignada",
    hNotStarted: (names: string) => `Aún sin iniciar ningún curso: ${names}.`,
    hBehind: (names: string) => `Más atrasados: ${names}.`,
    hOverdue: (names: string) => `Vencidos: ${names}.`,
    hNextDue: (date: string, who: string) =>
      `Próximo vencimiento: ${date} — ${who}.`,
    hAllDone: "Todos terminaron su capacitación asignada.",
    hLowest: (t: string, p: number) => `Menor avance: "${t}" con ${p}%.`,
    hHighest: (t: string, p: number) =>
      `Más cerca de terminar: "${t}" con ${p}%.`,
    hCourseOverdue: (n: number) =>
      `${n} ${n === 1 ? "asignación vencida" : "asignaciones vencidas"} — ver la columna Pendientes.`,
  },
};

interface Column {
  label: string;
  width: number;
  align?: "left" | "center";
}

/** One clean table: grey bold header (repeated on every page), thin row
 *  lines, multi-line cells for course/people lists. */
function drawTable(
  doc: Doc,
  columns: Column[],
  rows: Array<{ cells: string[][]; doneRow?: boolean }>,
): void {
  const size = 8.5;
  const lineH = 11;
  const padX = 5;
  const padY = 6;
  const header = () => {
    const h = 26;
    doc.rect(M, doc.y - h, CONTENT_W, h, C.panel);
    let x = M;
    for (const col of columns) {
      const lines = wrap(col.label, col.width - padX * 2, size, true).slice(
        0,
        2,
      );
      lines.forEach((l, i) => {
        const tx =
          col.align === "center"
            ? x + (col.width - textWidth(l, size, true)) / 2
            : x + padX;
        doc.text(tx, doc.y - 10 - i * 10, l, { size, bold: true });
      });
      x += col.width;
    }
    doc.y -= h;
    doc.line(M, doc.y, M + CONTENT_W, doc.y, C.line2, 0.8);
  };
  header();
  for (const row of rows) {
    // Wrap every line of every cell to its column width.
    const cellLines = row.cells.map((lines, c) =>
      lines.flatMap((l) => wrap(l, columns[c]!.width - padX * 2, size)),
    );
    const n = Math.max(1, ...cellLines.map((l) => l.length));
    const h = n * lineH + padY * 2 - 3;
    if (doc.y - h < BOTTOM) {
      doc.newPage();
      header();
    }
    let x = M;
    cellLines.forEach((lines, c) => {
      const col = columns[c]!;
      lines.forEach((l, i) => {
        const isPct = c === 3;
        const bold = c === 0 || isPct;
        const color = isPct && row.doneRow ? C.ok : C.ink;
        const tx =
          col.align === "center"
            ? x + (col.width - textWidth(l, size, bold)) / 2
            : x + padX;
        doc.text(tx, doc.y - padY - 6 - i * lineH, l, { size, bold, color });
      });
      x += col.width;
    });
    doc.y -= h;
    doc.line(M, doc.y, M + CONTENT_W, doc.y, C.line);
  }
}

/** A row of four number tiles + a short "Highlights" list. */
function drawSummary(
  doc: Doc,
  tiles: Array<{ label: string; value: string; sub: string; color?: RGB }>,
  title: string,
  highlights: string[],
): void {
  const gap = 10;
  const w = (CONTENT_W - gap * (tiles.length - 1)) / tiles.length;
  const h = 56;
  tiles.forEach((t, i) => {
    const x = M + i * (w + gap);
    const y = doc.y - h;
    doc.rect(x, y, w, h, C.panel);
    doc.text(x + 10, y + h - 14, fit(t.label, w - 20, 8.5, true), {
      size: 8.5,
      bold: true,
      color: C.ink3,
    });
    doc.text(x + 10, y + 18, t.value, {
      size: 18,
      bold: true,
      color: t.color ?? C.ink,
    });
    doc.text(x + 10, y + 7, fit(t.sub, w - 20, 8), { size: 8, color: C.ink2 });
  });
  doc.y -= h + 20;
  if (highlights.length) {
    doc.text(M, doc.y, title, { size: 10.5, bold: true });
    doc.y -= 15;
    for (const line of highlights)
      doc.paragraph(line, { bullet: true, size: 9.5 });
    doc.y -= 8;
  }
}

/** Up to 4 names, then "+N". */
function nameList(names: string[]): string {
  return names.length <= 4
    ? names.join(", ")
    : `${names.slice(0, 4).join(", ")} +${names.length - 4}`;
}

export function generateCompliancePdf(options: PdfReportOptions): Uint8Array {
  const { locale, groupBy, employees } = options;
  const L: Copy = locale === "es" ? COPY.es : COPY.en;
  const T = locale === "es" ? TABLE_COPY.es : TABLE_COPY.en;
  const titleOf = (en: string, es: string) =>
    locale === "es" ? es || en : en || es;
  const today = startOfToday();
  const iso = (d: string | null | undefined) => (d ? d.slice(0, 10) : "—");
  const pendingLabel = (a: EmployeeProgressAssignment, who: string) =>
    `${who} (${iso(a.dueDate)}${a.isOverdue ? `, ${T.overdue(daysOverdue(a.dueDate, today))}` : ""})`;

  const doc = new Doc();
  const heading = groupBy === "course" ? T.byCourse : T.byEmployee;
  doc.text(M, doc.y, heading, { size: 16, bold: true });
  doc.y -= 17;
  if (options.scopeLabel || groupBy === "course") {
    const sub = [
      options.scopeLabel,
      groupBy === "course" ? T.lowestFirst : null,
    ]
      .filter(Boolean)
      .join(" · ");
    doc.text(M, doc.y, sub, { size: 9, color: C.ink3 });
    doc.y -= 6;
  }
  doc.y -= 12;

  if (groupBy === "employee") {
    const all = employees.flatMap((e) => e.assignments ?? []);
    const done = all.filter((a) => a.isComplete).length;
    const fully = employees.filter(
      (e) => e.coursesTotal > 0 && e.coursesDone === e.coursesTotal,
    ).length;
    const overdueAll = all.filter((a) => a.isOverdue).length;
    const overduePeople = employees.filter((e) =>
      (e.assignments ?? []).some((a) => a.isOverdue),
    );
    const notStarted = employees.filter(
      (e) =>
        (e.assignments ?? []).length > 0 &&
        (e.assignments ?? []).every((a) => !a.isComplete && !a.isStarted),
    );
    const behind = [...employees]
      .filter((e) => e.coursesDone < e.coursesTotal && !notStarted.includes(e))
      .sort(
        (x, y) =>
          pct(x.coursesDone, x.coursesTotal) -
          pct(y.coursesDone, y.coursesTotal),
      )
      .slice(0, 3)
      .map((e) => `${e.name} (${pct(e.coursesDone, e.coursesTotal)}%)`);
    const nextDue = employees
      .flatMap((e) =>
        (e.assignments ?? [])
          .filter((a) => !a.isComplete && !a.isOverdue)
          .map((a) => ({ e, a })),
      )
      .sort((x, y) => Date.parse(x.a.dueDate) - Date.parse(y.a.dueDate))[0];
    const highlights: string[] = [];
    if (employees.length > 0 && fully === employees.length)
      highlights.push(T.hAllDone);
    if (overduePeople.length)
      highlights.push(T.hOverdue(nameList(overduePeople.map((e) => e.name))));
    if (notStarted.length)
      highlights.push(T.hNotStarted(nameList(notStarted.map((e) => e.name))));
    if (behind.length) highlights.push(T.hBehind(behind.join(", ")));
    if (nextDue)
      highlights.push(
        T.hNextDue(
          iso(nextDue.a.dueDate),
          `${nextDue.e.name}, ${titleOf(nextDue.a.courseTitleEn, nextDue.a.courseTitleEs)}`,
        ),
      );
    drawSummary(
      doc,
      [
        {
          label: T.tEmployees,
          value: String(employees.length),
          sub: T.withTraining,
        },
        {
          label: T.tFullyTrained,
          value: T.ofTotal(fully, employees.length),
          sub: `${pct(fully, employees.length)}%`,
          color: fully > 0 ? C.ok : C.ink,
        },
        {
          label: T.tOverall,
          value: `${pct(done, all.length)}%`,
          sub: T.assignmentsDone(done, all.length),
        },
        {
          label: T.tOverdue,
          value: String(overdueAll),
          sub: T.acrossPeople(overduePeople.length),
          color: overdueAll ? C.bad : C.ink,
        },
      ],
      T.highlights,
      highlights,
    );
    doc.text(M, doc.y, T.details, { size: 10.5, bold: true });
    doc.y -= 10;

    const rows = [...employees]
      .sort((x, y) => x.name.localeCompare(y.name))
      .map((e) => {
        const as = e.assignments ?? [];
        const pend = as
          .filter((a) => !a.isComplete)
          .sort((x, y) => Date.parse(x.dueDate) - Date.parse(y.dueDate));
        const dn = as.filter((a) => a.isComplete);
        const next = pend[0];
        const p = pct(e.coursesDone, e.coursesTotal);
        return {
          doneRow: p === 100,
          cells: [
            [e.name],
            [String(e.coursesTotal)],
            [String(e.coursesDone)],
            [`${p}%`],
            pend.length
              ? pend.map((a) =>
                  pendingLabel(a, titleOf(a.courseTitleEn, a.courseTitleEs)),
                )
              : ["—"],
            dn.length
              ? dn.map(
                  (a) =>
                    `${titleOf(a.courseTitleEn, a.courseTitleEs)} (${iso(a.courseCompletedAt)})`,
                )
              : ["—"],
            next
              ? [
                  iso(next.dueDate),
                  titleOf(next.courseTitleEn, next.courseTitleEs),
                ]
              : ["—"],
          ],
        };
      });
    if (rows.length === 0) doc.paragraph(T.none);
    else
      drawTable(
        doc,
        [
          { label: T.employee, width: 118 },
          { label: T.assigned, width: 54, align: "center" },
          { label: T.completed, width: 60, align: "center" },
          { label: T.progress, width: 52, align: "center" },
          { label: T.pendingCourses, width: 176 },
          { label: T.completedCourses, width: 136 },
          { label: T.nextDue, width: 108 },
        ],
        rows,
      );
  } else {
    const include = options.courseIds ? new Set(options.courseIds) : null;
    const stats = aggregateCourses(employees)
      .filter((c) => !include || include.has(c.id))
      .map((c) => {
        const done = c.people.filter((p) => p.a.isComplete);
        const pend = c.people
          .filter((p) => !p.a.isComplete)
          .sort((x, y) => Date.parse(x.a.dueDate) - Date.parse(y.a.dueDate));
        return { c, done, pend, p: pct(done.length, c.people.length) };
      })
      .sort(
        (x, y) =>
          x.p - y.p ||
          y.pend.length - x.pend.length ||
          titleOf(x.c.titleEn, x.c.titleEs).localeCompare(
            titleOf(y.c.titleEn, y.c.titleEs),
          ),
      );
    {
      const fullyDone = stats.filter((s) => s.p === 100).length;
      const avgPct = stats.length
        ? Math.round(stats.reduce((x, s) => x + s.p, 0) / stats.length)
        : 0;
      const pendingSeats = stats.reduce((x, s) => x + s.pend.length, 0);
      const pendingPeople = new Set(
        stats.flatMap((s) => s.pend.map((p) => p.name)),
      ).size;
      const overdue = stats.reduce(
        (x, s) => x + s.pend.filter((p) => p.a.isOverdue).length,
        0,
      );
      const lowest = stats[0];
      const highest = [...stats]
        .filter((s) => s.p < 100)
        .sort((x, y) => y.p - x.p)[0];
      const next = stats
        .flatMap((s) =>
          s.pend.filter((p) => !p.a.isOverdue).map((p) => ({ s, p })),
        )
        .sort(
          (x, y) => Date.parse(x.p.a.dueDate) - Date.parse(y.p.a.dueDate),
        )[0];
      const highlights: string[] = [];
      if (stats.length > 0 && fullyDone === stats.length)
        highlights.push(T.hAllDone);
      if (overdue) highlights.push(T.hCourseOverdue(overdue));
      if (lowest && lowest.p < 100)
        highlights.push(
          T.hLowest(titleOf(lowest.c.titleEn, lowest.c.titleEs), lowest.p),
        );
      if (highest && highest !== lowest)
        highlights.push(
          T.hHighest(titleOf(highest.c.titleEn, highest.c.titleEs), highest.p),
        );
      if (next)
        highlights.push(
          T.hNextDue(
            iso(next.p.a.dueDate),
            `${next.p.name}, ${titleOf(next.s.c.titleEn, next.s.c.titleEs)}`,
          ),
        );
      drawSummary(
        doc,
        [
          { label: T.tCourses, value: String(stats.length), sub: "" },
          {
            label: T.tCoursesDone,
            value: T.ofTotal(fullyDone, stats.length),
            sub: `${pct(fullyDone, stats.length)}%`,
            color: fullyDone > 0 ? C.ok : C.ink,
          },
          { label: T.tAvg, value: `${avgPct}%`, sub: "" },
          {
            label: T.tPendingPeople,
            value: String(pendingPeople),
            sub: T.seats(pendingSeats),
            color: overdue ? C.bad : C.ink,
          },
        ],
        T.highlights,
        highlights,
      );
      doc.text(M, doc.y, T.details, { size: 10.5, bold: true });
      doc.y -= 10;
    }
    const rows = stats.map(({ c, done, pend, p }) => ({
      doneRow: p === 100,
      cells: [
        [titleOf(c.titleEn, c.titleEs)],
        [String(c.people.length)],
        [String(done.length)],
        [`${p}%`],
        pend.length ? pend.map((x) => pendingLabel(x.a, x.name)) : ["—"],
        done.length
          ? done.map((x) => `${x.name} (${iso(x.a.courseCompletedAt)})`)
          : ["—"],
        pend[0] ? [iso(pend[0].a.dueDate), pend[0].name] : ["—"],
      ],
    }));
    if (rows.length === 0) doc.paragraph(T.none);
    else
      drawTable(
        doc,
        [
          { label: T.course, width: 130 },
          { label: T.assigned, width: 54, align: "center" },
          { label: T.completed, width: 60, align: "center" },
          { label: T.progress, width: 52, align: "center" },
          { label: T.pendingPeople, width: 170 },
          { label: T.completedPeople, width: 130 },
          { label: T.nextDue, width: 108 },
        ],
        rows,
      );
  }

  // ---- Running header / footer, then serialise ---------------------------
  const generated = `${L.generated} ${formatDate(new Date().toISOString(), locale)}`;
  const pageCount = doc.pages.length;
  doc.pages.forEach((cmds, i) => {
    const head: string[] = [];
    const push = (s: string) => head.push(s);
    // Thin brand rule + title line
    push(`${C.brand.join(" ")} rg ${M} ${PAGE_H - 36} 28 3 re f`);
    push(
      `BT /F2 10 Tf ${C.ink.join(" ")} rg ${M} ${PAGE_H - 52} Td (${pdfText(L.title)}) Tj ET`,
    );
    push(
      `BT /F1 8.5 Tf ${C.ink3.join(" ")} rg ${(M + CONTENT_W - textWidth(generated, 8.5)).toFixed(1)} ${PAGE_H - 52} Td (${pdfText(generated)}) Tj ET`,
    );
    push(
      `${C.line.join(" ")} RG 0.6 w ${M} ${PAGE_H - 60} m ${M + CONTENT_W} ${PAGE_H - 60} l S`,
    );
    const footer = `${L.page} ${i + 1} / ${pageCount}`;
    push(
      `BT /F1 8 Tf ${C.ink3.join(" ")} rg ${M} 28 Td (${pdfText(L.title)}) Tj ET`,
    );
    push(
      `BT /F1 8 Tf ${C.ink3.join(" ")} rg ${(M + CONTENT_W - textWidth(footer, 8)).toFixed(1)} 28 Td (${pdfText(footer)}) Tj ET`,
    );
    cmds.unshift(...head);
  });

  return serialise(doc.pages);
}

function serialise(pages: string[][]): Uint8Array {
  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 5 + i * 2);
  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`,
  );
  objects.push(
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`,
  );
  objects.push(
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`,
  );
  pages.forEach((cmds, i) => {
    const pageId = pageIds[i]!;
    const stream = cmds.join("\n");
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Contents ${pageId + 1} 0 R >>\nendobj\n`,
    );
    // Every byte in the stream is ASCII (non-ASCII is octal-escaped), so
    // string length equals byte length.
    objects.push(
      `${pageId + 1} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    );
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets)
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

/** Generates the report and downloads it in the browser. */
export function downloadCompliancePdfFile(options: PdfReportOptions): void {
  const bytes = generateCompliancePdf(options);
  const blob = new Blob([bytes as unknown as BlobPart], {
    type: "application/pdf",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `training-report-${options.groupBy === "course" ? "by-course" : "by-employee"}-${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
