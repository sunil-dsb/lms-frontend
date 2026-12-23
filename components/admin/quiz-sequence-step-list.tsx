"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { ProcedureQuizQuestion, QuizSequenceItem } from "@/lib/types";
import { LocalisedInput } from "@/components/ui/localised-input";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  LuArrowDown,
  LuArrowUp,
  LuGripVertical,
  LuPlus,
  LuTrash2,
} from "react-icons/lu";

function SortableSequenceStep({
  step,
  index,
  total,
  lang,
  isSaving,
  onUpdateText,
  onMoveUp,
  onMoveDown,
  onDelete,
  placeholder,
  deleteTitle,
}: {
  step: QuizSequenceItem;
  index: number;
  total: number;
  lang: "en" | "es";
  isSaving?: boolean;
  onUpdateText: (lang: "en" | "es", text: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  placeholder?: string;
  deleteTitle?: string;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id, disabled: isSaving });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex items-center gap-2 rounded-xl p-2 transition-all select-none",
        isDragging
          ? "z-50 bg-[var(--color-surface)] border-2 border-[var(--color-brand-600)] shadow-lg opacity-95 scale-[1.01]"
          : "hover:bg-[var(--color-wash)]/60",
      )}
    >
      {/* Drag handle */}
      <button
        type="button"
        aria-label="Drag to reorder"
        title="Drag to reorder"
        className="flex size-7 cursor-grab items-center justify-center rounded-md text-[var(--color-ink-3)] hover:bg-[var(--color-panel)] hover:text-[var(--color-ink)] active:cursor-grabbing transition-colors shrink-0 touch-none"
        style={{ touchAction: "none" }}
        {...attributes}
        {...listeners}
      >
        <LuGripVertical className="size-4" />
      </button>

      {/* Step Number - simple black text */}
      <span className="flex size-6 shrink-0 items-center justify-center text-sm font-bold text-[var(--color-ink)] select-none">
        {index + 1}
      </span>

      {/* Input */}
      <div className="flex-1 min-w-0">
        <LocalisedInput
          lang={lang}
          value={step.label}
          onText={onUpdateText}
          type="text"
          placeholder={placeholder}
          disabled={isSaving}
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line-2)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-3)] focus:border-[var(--color-ring)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-tint)]"
        />
      </div>

      {/* Up / Down reorder */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0 || isSaving}
          title="Move up"
          aria-label="Move step up"
          className="flex size-8 items-center justify-center rounded-lg border border-[var(--color-line-2)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)] hover:bg-[var(--color-wash)] disabled:opacity-20 transition-colors cursor-pointer"
        >
          <LuArrowUp className="size-4" />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1 || isSaving}
          title="Move down"
          aria-label="Move step down"
          className="flex size-8 items-center justify-center rounded-lg border border-[var(--color-line-2)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)] hover:bg-[var(--color-wash)] disabled:opacity-20 transition-colors cursor-pointer"
        >
          <LuArrowDown className="size-4" />
        </button>
      </div>

      {/* Delete Step */}
      {total > 2 ? (
        <button
          type="button"
          onClick={onDelete}
          disabled={isSaving}
          aria-label={deleteTitle || "Delete step"}
          title={deleteTitle || "Delete step"}
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-[var(--color-ink-3)] hover:bg-[var(--color-bad-tint)] hover:text-[var(--color-bad)] disabled:opacity-50 transition-colors cursor-pointer"
        >
          <LuTrash2 className="size-4" aria-hidden="true" />
        </button>
      ) : (
        <div className="size-8 shrink-0" aria-hidden="true" />
      )}
    </li>
  );
}

export function SequenceStepList({
  qi,
  q,
  lang,
  isSaving,
  t,
  updateSequenceItem,
  moveSequenceItem,
  deleteSequenceItem,
  addSequenceItem,
  onReorderSteps,
}: {
  qi: number;
  q: ProcedureQuizQuestion;
  lang: "en" | "es";
  isSaving?: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
  updateSequenceItem: (
    qi: number,
    si: number,
    lang: "en" | "es",
    text: string,
  ) => void;
  moveSequenceItem: (qi: number, from: number, to: number) => void;
  deleteSequenceItem: (qi: number, si: number) => void;
  addSequenceItem: (qi: number) => void;
  onReorderSteps: (qi: number, newItems: QuizSequenceItem[]) => void;
}) {
  const items = q.sequenceItems || [];
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onReorderSteps(qi, arrayMove(items, oldIndex, newIndex));
    }
  };

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between">
        <span className="block text-xs font-semibold uppercase text-[var(--color-ink-3)] tracking-wider">
          {lang === "en"
            ? "Steps (in correct order)"
            : "Pasos (en orden correcto)"}
        </span>
        <span className="text-xs text-[var(--color-ink-3)] font-mono">
          {items.length} {lang === "en" ? "steps" : "pasos"}
        </span>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={items.map((s) => s.id)}
          strategy={verticalListSortingStrategy}
        >
          <ul className="space-y-1">
            {items.map((step, si) => (
              <SortableSequenceStep
                key={step.id}
                step={step}
                index={si}
                total={items.length}
                lang={lang}
                isSaving={isSaving}
                onUpdateText={(nextLang, text) =>
                  updateSequenceItem(qi, si, nextLang, text)
                }
                onMoveUp={() => moveSequenceItem(qi, si, si - 1)}
                onMoveDown={() => moveSequenceItem(qi, si, si + 1)}
                onDelete={() => deleteSequenceItem(qi, si)}
                placeholder={
                  lang === "en"
                    ? t("stepPlaceholder", { n: si + 1 }) ||
                      `Step ${si + 1} (in correct order)...`
                    : `Paso ${si + 1} (en orden correcto)...`
                }
                deleteTitle={t("deleteStep") || "Delete step"}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <div className="pt-1 flex items-center justify-between">
        <button
          type="button"
          onClick={() => addSequenceItem(qi)}
          disabled={isSaving || items.length >= 20}
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-[var(--color-brand-700)] hover:bg-[var(--color-panel)] disabled:opacity-40 transition-colors cursor-pointer"
        >
          <LuPlus className="size-4" />
          {t("addStep") || "Add step"}
        </button>
        {items.length >= 20 && (
          <span className="text-xs text-[var(--color-ink-3)] font-medium">
            {lang === "es"
              ? "Máximo 20 pasos permitidos"
              : "Maximum 20 steps allowed"}
          </span>
        )}
      </div>
    </div>
  );
}
