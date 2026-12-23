"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  RichTextContent,
  isRichTextDocEmpty,
} from "@/components/editor/rich-text-editor";
import type {
  Localised,
  LocalisedOptional,
  Procedure,
  ProcedureBlock,
  ProcedureMethodStep,
  ProcedureNoteKind,
} from "@/lib/types";
import { classifyVideoUrl } from "@/lib/procedure-media";
import {
  Allergen,
  AttachmentCardsBlock,
  CriticalLimitFull,
  IngredientsTable,
  MethodSteps,
  NoteBlock,
  Scaler,
  Section,
  Shot,
  Triggers,
  Yield,
  type AttachmentItem,
  type Ingredient,
  type MethodStep,
  type ChapterRow,
} from "./index";
import { LuCheck, LuCircle, LuFileText } from "react-icons/lu";
import { RecipeBody } from "./recipe-body";
import { CookModeLauncher } from "./cook-mode-launcher";
import { cn } from "@/lib/utils";
import { getSopById } from "@/lib/mock-training";
import {
  NOTE_KINDS,
  LABELS,
  pickText,
  pickOpt,
  toMethodStep,
  findAllergen,
  IngredientsSection,
} from "./blocks/method-step-helper";
import { ChecklistBlock } from "./blocks/checklist-block";
import { renderMethodBlock } from "./blocks/render-method-block";
import { summarizeOldBlock } from "./blocks/block-renderer-utils";
import {
  renderIngredientsBlock,
  renderRecipeBlock,
} from "./blocks/render-ingredient-recipe-block";
import { LinkedProceduresDocBlock } from "./blocks/linked-procedures-block";

// react-pdf reads `document` while its module evaluates, so it can never be
// server-rendered: react-pdf's README says to skip SSR for this import, and
// in the App Router that is dynamic(..., { ssr: false }) — allowed only
// inside client components (this file is one).
const PdfViewerModal = dynamic(
  () =>
    import("./pdf-viewer-modal").then((m) => ({
      default: m.PdfViewerModal,
    })),
  { ssr: false },
);

export { findAllergen };

/**
 * The block stream, laid out as the templates in /sop-template.html and
 * /sop-recipe-format.html lay a document out.
 *
 * Those templates are not a wall of blocks: they are a run of
 * `<section class="doc-sec">`, each with one h2 and the paragraphs, lists, photos
 * and notes that belong under it. The API sends a flat list, so this groups it —
 * a heading opens a section, everything after it falls inside — which is what
 * gives the page its left margin, its section rhythm, and callouts that sit
 * inside the text column instead of running the full width of the sheet.
 *
 * Everything below uses the document's own classes (.triggers, .shot, .ing,
 * .note-block). No Tailwind is added here: a change to the template's CSS has to
 * land on this page too, and it cannot if the page has restyled it.
 */

export function BlockRenderer({
  blocks,
  previousBlocks,
  locale,
  hoistedAllergenId,
  consumedRecipeIds,
  trainingCourseId,
}: {
  blocks: ProcedureBlock[];
  previousBlocks?: ProcedureBlock[];
  locale: "en" | "es";
  /** The block whose allergen banner the page has already rendered at the head. */
  hoistedAllergenId?: string;
  /** Recipe block ids already rendered by a `<CookModeLauncher>` on the page.
     Those blocks' `<RecipeBody>` is rendered by the launcher (with `cookMode`
     wired to its modal). BlockRenderer skips them to avoid double-rendering. */
  consumedRecipeIds?: ReadonlySet<string>;
  /** Course context for procedures embedded in employee training. */
  trainingCourseId?: string;
}): React.ReactElement {
  const t = LABELS[locale];
  const attachmentRows: ChapterRow[] = [];
  const out: React.ReactNode[] = [];
  const [doneMap, setDoneMap] = React.useState<Record<number, boolean>>({});
  // The attachment whose PDF is open in the viewer overlay.
  const [activePdf, setActivePdf] = React.useState<AttachmentItem | null>(null);
  const priorById = new Map(
    (previousBlocks ?? []).filter((b) => b.id).map((b) => [b.id!, b]),
  );
  const previousForCurrent = new Map<string, ProcedureBlock>();
  const matchedPrevious = new Set<ProcedureBlock>();
  blocks.forEach((block, index) => {
    const key = block.id ?? String(index);
    const previousById = block.id ? priorById.get(block.id) : undefined;
    const previousAtPosition = previousBlocks?.[index];
    const previous =
      previousById ??
      (previousAtPosition?.kind === block.kind
        ? previousAtPosition
        : undefined);
    if (previous) {
      previousForCurrent.set(key, previous);
      matchedPrevious.add(previous);
    }
  });
  const hasSameBlockContent = (
    current: ProcedureBlock,
    previous: ProcedureBlock,
  ): boolean =>
    JSON.stringify({ ...current, id: undefined }) ===
    JSON.stringify({ ...previous, id: undefined });
  const wrapChanged = (
    key: string,
    content: React.ReactNode,
  ): React.ReactNode => {
    const currentIndex = blocks.findIndex(
      (b, index) => (b.id ?? String(index)) === key,
    );
    const current = currentIndex >= 0 ? blocks[currentIndex] : undefined;
    const previous = previousForCurrent.get(key);
    if (
      !current ||
      previousBlocks === undefined ||
      (previous && hasSameBlockContent(current, previous))
    )
      return content;
    const oldText = previous ? summarizeOldBlock(previous, locale) : "";
    return (
      <div
        key={current.id ?? key}
        data-procedure-change="true"
        className="my-3 space-y-2"
      >
        {previous && (
          <div>
            <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-brand-700)]">
              {locale === "es" ? "Antes" : "Before"}
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              <span className="bg-[var(--color-brand-50)] px-1 text-[var(--color-ink)]">
                {oldText ||
                  (locale === "es" ? "Contenido anterior" : "Previous content")}
              </span>
            </p>
          </div>
        )}
        <div>
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-ok)]">
            {previous
              ? locale === "es"
                ? "Ahora"
                : "Now"
              : locale === "es"
                ? "Nuevo"
                : "New"}
          </div>
          <div className="rounded-md bg-[var(--color-ok-tint)] p-2 text-[var(--color-ink)]">
            {content}
          </div>
        </div>
      </div>
    );
  };

  // Pre-count total method blocks so we can render "Part X of Y" when there are multiple parts
  const methodBlockCount = blocks.filter((b) => b.kind === "method").length;
  let currentMethodIndex = 0;
  let runningStepOffset = 0;

  // The section being filled. A heading opens one; a method or a recipe closes it,
  // because those bring their own heading with them.
  let open: {
    key: string;
    title?: React.ReactNode;
    nodes: React.ReactNode[];
  } | null = null;

  const flush = (): void => {
    if (!open) return;
    if (open.title || open.nodes.length > 0) {
      out.push(
        <Section key={open.key} title={open.title}>
          {open.nodes}
        </Section>,
      );
    }
    open = null;
  };
  const add = (
    key: string,
    node: React.ReactNode,
    applyChangeWrapper = true,
  ): void => {
    if (!open) open = { key: `sec-${key}`, nodes: [] };
    open.nodes.push(
      <React.Fragment key={key}>
        {applyChangeWrapper ? wrapChanged(key, node) : node}
      </React.Fragment>,
    );
  };
  const compareLayouts = (
    before: React.ReactNode,
    now: React.ReactNode,
  ): React.ReactElement => (
    <div data-procedure-change="true" className="my-3 space-y-3">
      <div>
        <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-brand-700)]">
          {locale === "es" ? "Antes" : "Before"}
        </div>
        <div className="rounded-md bg-[var(--color-brand-50)] p-2">
          {before}
        </div>
      </div>
      <div>
        <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-ok)]">
          {locale === "es" ? "Ahora" : "Now"}
        </div>
        <div className="rounded-md bg-[var(--color-ok-tint)] p-2">{now}</div>
      </div>
    </div>
  );

  blocks.forEach((block, i) => {
    const key = block.id ?? String(i);
    switch (block.kind) {
      case "heading": {
        const text = pickText(block.text, locale);
        // h1 and h2 are the document's sections; anything deeper is a subheading
        // inside the section that is already open. Deeper-but-first opens a
        // section anyway: an h3 with no h2 above it is a hole in the outline, and
        // the fix belongs here rather than in every document that has one.
        if (block.level >= 3 && open && open.title) {
          add(key, <h3>{text}</h3>);
          return;
        }
        flush();
        const previous = previousForCurrent.get(key);
        const headingChanged =
          previousBlocks !== undefined &&
          (!previous || !hasSameBlockContent(block, previous));
        const sectionTitle = headingChanged ? (
          <span className="block space-y-1">
            {previous ? (
              <span className="block">
                <span className="mr-2 block text-[10px] font-bold uppercase tracking-wide text-[var(--color-brand-700)]">
                  {locale === "es" ? "Antes" : "Before"}
                </span>
                <span className="bg-[var(--color-brand-50)] px-1 font-inherit text-inherit">
                  {summarizeOldBlock(previous, locale) ||
                    (locale === "es"
                      ? "Encabezado anterior"
                      : "Previous heading")}
                </span>
              </span>
            ) : null}
            <span className="block">
              <span className="mr-2 block text-[10px] font-bold uppercase tracking-wide text-[var(--color-ok)]">
                {previous
                  ? locale === "es"
                    ? "Ahora"
                    : "Now"
                  : locale === "es"
                    ? "Nuevo"
                    : "New"}
              </span>
              <span className="bg-[var(--color-ok-tint)] px-1 font-inherit text-inherit">
                {text}
              </span>
            </span>
          </span>
        ) : (
          text
        );
        open = { key: `sec-${key}`, title: sectionTitle, nodes: [] };
        return;
      }
      case "text": {
        // A body written as one line per item is a list — the template's
        // .triggers, a row of dot-marked lines, not a paragraph of sentences.
        const renderText = (
          source: Extract<ProcedureBlock, { kind: "text" }>,
        ) => {
          const body = pickText(source.body, locale);
          const lines = body
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean);
          return lines.length > 1 ? <Triggers items={lines} /> : <p>{body}</p>;
        };
        const previous = previousForCurrent.get(key);
        if (
          previous?.kind === "text" &&
          previousBlocks !== undefined &&
          !hasSameBlockContent(block, previous)
        ) {
          add(
            key,
            compareLayouts(renderText(previous), renderText(block)),
            false,
          );
        } else add(key, renderText(block));
        return;
      }
      case "rich_text": {
        const renderRichText = (
          source: Extract<ProcedureBlock, { kind: "rich_text" }>,
        ) => {
          const primaryLang = locale === "es" ? "es" : "en";
          const fallbackLang = primaryLang === "es" ? "en" : "es";
          const primaryDoc = source.body?.[primaryLang];
          const fallbackDoc = source.body?.[fallbackLang];
          const docToRender = !isRichTextDocEmpty(primaryDoc)
            ? primaryDoc
            : fallbackDoc;
          return (
            <RichTextContent
              value={docToRender ?? { type: "doc", content: [] }}
            />
          );
        };
        const previous = previousForCurrent.get(key);
        if (
          previous?.kind === "rich_text" &&
          previousBlocks !== undefined &&
          !hasSameBlockContent(block, previous)
        ) {
          add(
            key,
            compareLayouts(renderRichText(previous), renderRichText(block)),
            false,
          );
        } else add(key, renderRichText(block));
        return;
      }
      case "warning": {
        // A severity this build does not know about still has something to say,
        // so it is shown as a warning rather than thrown at the reader as a 500.
        const noteKind = (severity: string): ProcedureNoteKind =>
          NOTE_KINDS.includes(severity as ProcedureNoteKind)
            ? (severity as ProcedureNoteKind)
            : "warn";
        const renderWarning = (
          source: Extract<ProcedureBlock, { kind: "warning" }>,
        ): React.ReactElement => {
          const kind = noteKind(source.severity);
          return (
            <NoteBlock
              kind={kind}
              label={t.notes[kind as keyof typeof t.notes]}
            >
              {pickText(source.body, locale)}
            </NoteBlock>
          );
        };
        const previous = previousForCurrent.get(key);
        const changed =
          previousBlocks !== undefined &&
          (!previous || !hasSameBlockContent(block, previous));
        if (changed && previous?.kind === "warning") {
          add(
            key,
            <div data-procedure-change="true" className="my-3 space-y-3">
              <div>
                <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-brand-700)]">
                  {locale === "es" ? "Antes" : "Before"}
                </div>
                <div className="rounded-md bg-[var(--color-brand-50)] p-2">
                  {renderWarning(previous)}
                </div>
              </div>
              <div>
                <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-ok)]">
                  {locale === "es" ? "Ahora" : "Now"}
                </div>
                <div className="rounded-md bg-[var(--color-ok-tint)] p-2">
                  {renderWarning(block)}
                </div>
              </div>
            </div>,
            false,
          );
        } else {
          add(key, renderWarning(block));
        }
        return;
      }
      case "image": {
        const renderImage = (
          source: Extract<ProcedureBlock, { kind: "image" }>,
        ) => (
          <Shot
            src={source.src}
            alt={pickText(source.alt, locale)}
            caption={pickOpt(source.caption, locale)}
          />
        );
        const previous = previousForCurrent.get(key);
        if (
          previous?.kind === "image" &&
          previousBlocks !== undefined &&
          !hasSameBlockContent(block, previous)
        ) {
          out.push(
            <React.Fragment key={key}>
              {compareLayouts(renderImage(previous), renderImage(block))}
            </React.Fragment>,
          );
        } else
          out.push(
            <React.Fragment key={key}>
              {wrapChanged(key, renderImage(block))}
            </React.Fragment>,
          );
        return;
      }
      case "video": {
        const renderVideo = (
          source: Extract<ProcedureBlock, { kind: "video" }>,
        ) => {
          const caption = pickOpt(source.caption, locale);
          const videoClass = classifyVideoUrl(source.src);
          return (
            <figure className="shot">
              {videoClass.provider === "file" ? (
                <video controls src={source.src} />
              ) : videoClass.embedUrl ? (
                <iframe
                  src={videoClass.embedUrl}
                  title={caption ?? "video"}
                  className="aspect-video w-full rounded-[var(--radius-md)]"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : null}
              {caption ? <figcaption>{caption}</figcaption> : null}
            </figure>
          );
        };
        const previous = previousForCurrent.get(key);
        if (
          previous?.kind === "video" &&
          previousBlocks !== undefined &&
          !hasSameBlockContent(block, previous)
        ) {
          out.push(
            <React.Fragment key={key}>
              {compareLayouts(renderVideo(previous), renderVideo(block))}
            </React.Fragment>,
          );
        } else
          out.push(
            <React.Fragment key={key}>
              {wrapChanged(key, renderVideo(block))}
            </React.Fragment>,
          );
        return;
      }
      case "table": {
        // The recipe's ingredient table frame, with prose cells: same document,
        // same table, but these cells are sentences rather than quantities.
        const renderTable = (
          source: Extract<ProcedureBlock, { kind: "table" }>,
        ) => (
          <div className="overflow-x-auto rounded-[var(--radius-lg)] my-2 border border-[var(--color-line)] -mx-1 sm:mx-0">
            <table className="dtable min-w-full !border-0 !rounded-none">
              <thead>
                <tr>
                  {source.headers.map((h, j) => {
                    const textVal = pickText(h, locale);
                    const isShort = textVal.length <= 4;
                    return (
                      <th
                        key={j}
                        scope="col"
                        className={cn(
                          "px-3 py-3 text-xs sm:text-sm font-semibold",
                          isShort ? "w-12 text-center" : "min-w-[100px]",
                        )}
                      >
                        {textVal}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {source.rows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, j) => {
                      const textVal = pickText(cell, locale);
                      const isShort = textVal.length <= 4;
                      return (
                        <td
                          key={j}
                          className={cn(
                            "align-top px-3 py-3 text-xs sm:text-sm",
                            isShort ? "w-12 text-center" : "min-w-[100px]",
                          )}
                        >
                          {textVal}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        const previous = previousForCurrent.get(key);
        if (
          previous?.kind === "table" &&
          previousBlocks !== undefined &&
          !hasSameBlockContent(block, previous)
        ) {
          add(
            key,
            compareLayouts(renderTable(previous), renderTable(block)),
            false,
          );
        } else add(key, renderTable(block));
        return;
      }
      case "attachment": {
        const previous = previousForCurrent.get(key);
        const currentItem: AttachmentItem = {
          id: block.id,
          title: pickText(block.title, locale),
          meta: block.meta,
          href: block.href,
        };
        if (
          previous?.kind === "attachment" &&
          previousBlocks !== undefined &&
          !hasSameBlockContent(block, previous)
        ) {
          const previousItem: AttachmentItem = {
            id: `${previous.id}-previous`,
            title: pickText(previous.title, locale),
            meta: previous.meta,
            href: previous.href,
          };
          attachmentRows.push({
            icon: LuFileText,
            title: `${locale === "es" ? "Antes" : "Before"}: ${previousItem.title}`,
            meta: previousItem.meta,
            href: previousItem.href,
            kind: "attachment",
          });
          attachmentRows.push({
            icon: LuFileText,
            title: `${locale === "es" ? "Ahora" : "Now"}: ${currentItem.title}`,
            meta: currentItem.meta,
            href: currentItem.href,
            kind: "attachment",
          });
        } else {
          attachmentRows.push({
            icon: LuFileText,
            title: currentItem.title,
            meta: currentItem.meta,
            href: currentItem.href,
            kind: "attachment",
          });
        }
        return;
      }
      case "method": {
        const rendered = renderMethodBlock({
          block,
          key,
          locale,
          section: open,
          methodBlockCount,
          currentMethodIndex,
          runningStepOffset,
          doneMap,
          setDoneMap,
          previousForCurrent,
          previousBlocks,
          wrapChanged,
        });
        currentMethodIndex = rendered.currentMethodIndex;
        runningStepOffset = rendered.runningStepOffset;
        open = null;
        out.push(rendered.node);
        return;
      }
      case "ingredients": {
        flush();
        const previous = previousForCurrent.get(key);
        out.push(
          renderIngredientsBlock({
            block,
            key,
            locale,
            hoistedAllergenId,
            t,
            previous,
            hasHistory: previousBlocks !== undefined,
            hasSameBlockContent,
            wrapChanged,
          }),
        );
        return;
      }
      case "recipe": {
        flush();
        if (consumedRecipeIds?.has(block.id ?? key)) return;
        out.push(
          renderRecipeBlock({
            block,
            key,
            locale,
            hoistedAllergenId,
            t,
            previous: previousForCurrent.get(key),
            hasHistory: previousBlocks !== undefined,
            hasSameBlockContent,
            wrapChanged,
            compareLayouts,
          }),
        );
        return;
      }
      case "checklist": {
        const heading = pickOpt(block.title, locale);
        const previous = previousForCurrent.get(key);
        const changed =
          previousBlocks !== undefined &&
          (!previous || !hasSameBlockContent(block, previous));
        if (changed && previous?.kind === "checklist") {
          add(
            key,
            <div data-procedure-change="true" className="my-3 space-y-3">
              <div>
                <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-brand-700)]">
                  {locale === "es" ? "Antes" : "Before"}
                </div>
                <div className="rounded-md bg-[var(--color-brand-50)] p-2">
                  <ChecklistBlock
                    blockId={`${block.id}-previous`}
                    title={pickOpt(previous.title, locale)}
                    items={previous.items}
                    locale={locale}
                    readOnly
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-ok)]">
                  {locale === "es" ? "Ahora" : "Now"}
                </div>
                <div className="rounded-md bg-[var(--color-ok-tint)] p-2">
                  <ChecklistBlock
                    blockId={block.id}
                    title={heading}
                    items={block.items}
                    locale={locale}
                  />
                </div>
              </div>
            </div>,
            false,
          );
          return;
        }
        add(
          key,
          <ChecklistBlock
            blockId={block.id}
            title={heading}
            items={block.items}
            locale={locale}
          />,
        );
        return;
      }
      case "linked_procedures": {
        const renderLinked = (
          source: Extract<ProcedureBlock, { kind: "linked_procedures" }>,
        ) => (
          <LinkedProceduresDocBlock
            procedureIds={source.procedureIds}
            locale={locale}
            trainingCourseId={trainingCourseId}
            renderBlocks={(procBlocks, l) => (
              <BlockRenderer blocks={procBlocks} locale={l} />
            )}
          />
        );
        const previous = previousForCurrent.get(key);
        if (
          previous?.kind === "linked_procedures" &&
          previousBlocks !== undefined &&
          !hasSameBlockContent(block, previous)
        ) {
          add(
            key,
            compareLayouts(renderLinked(previous), renderLinked(block)),
            false,
          );
        } else add(key, renderLinked(block));
        return;
      }
    }
  });
  flush();
  const removedBlocks = (previousBlocks ?? []).filter(
    (previous) => !matchedPrevious.has(previous),
  );

  return (
    <>
      {out}
      {removedBlocks.length > 0 && (
        <Section
          title={locale === "es" ? "Contenido eliminado" : "Removed content"}
        >
          {removedBlocks.map((block) => (
            <div
              key={block.id}
              data-procedure-change="true"
              className="my-2 rounded-lg border border-[var(--color-warn-tint-2)] bg-[var(--color-warn-tint)] p-3 text-sm text-[var(--color-warn-ink)]"
            >
              <div className="mb-1 text-xs font-bold uppercase tracking-caps">
                {locale === "es" ? "Antes" : "Before"}
              </div>
              <p className="whitespace-pre-wrap">
                {summarizeOldBlock(block, locale) ||
                  (locale === "es" ? "Contenido anterior" : "Previous content")}
              </p>
              <div className="mt-2 text-xs font-bold uppercase tracking-caps text-[var(--color-bad)]">
                {locale === "es" ? "Eliminado" : "Removed"}
              </div>
            </div>
          ))}
        </Section>
      )}
      {attachmentRows.length > 0 && (
        <Section title={t.attachments}>
          <AttachmentCardsBlock
            items={attachmentRows}
            onViewPdf={(item) => setActivePdf(item)}
          />
        </Section>
      )}
      {activePdf ? (
        <PdfViewerModal
          open
          onClose={() => setActivePdf(null)}
          title={activePdf.title}
          url={activePdf.href}
          meta={activePdf.meta}
        />
      ) : null}
    </>
  );
}
