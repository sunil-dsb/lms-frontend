"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Procedure, ProcedureBlock, ProcedureQuiz } from "@/lib/types";
import {
  registerCourseChapters,
  type ChapterDefinition,
} from "@/lib/course-chapters-data";
import {
  useSaveCourse,
  useUpdateCourse,
  useCourseVersions,
} from "@/services/courses/hooks";
import { MAX_LINEAGE_VERSIONS } from "@/lib/version-limit";
import { LuTriangleAlert } from "react-icons/lu";
import {
  useReorderChapters,
  useDeleteChapter,
} from "@/services/chapters/hooks";
import { isUuid } from "@/services/courses/api";
import type { BilingualValue } from "@/components/ui/bilingual-input";
import { toast } from "@/components/ui/toast";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { navigateAway, useLeaveGuard } from "@/components/ui/leave-guard";
import { ChapterContentEditor } from "./chapter-content-editor";
import { CourseDetailsStep } from "./course-details-step";
import { CourseChaptersStep } from "./course-chapters-step";
import { validateCourseForm, scrollToTarget } from "./course-editor-validation";

export interface EditorChapter {
  id: string;
  title: string;
  subtitle?: string;
  procedureId?: string;
  procedureSlug?: string;
  quizId?: string;
  blocks?: ProcedureBlock[];
  quiz?: ProcedureQuiz | null;
}

interface CourseEditorProps {
  locale: string;
  courseId?: string;
  initialCourse?: Procedure | null;
  initialChapters?: EditorChapter[];
  availableSops?: Procedure[];
  mode?: "new" | "edit";
}

export function CourseEditor({
  locale,
  courseId: propCourseId,
  initialCourse,
  initialChapters = [],
  availableSops = [],
  mode,
}: CourseEditorProps): React.ReactElement {
  const router = useRouter();
  const isEs = locale === "es";

  const isEditMode = mode === "edit" || Boolean(propCourseId || initialCourse);
  // Courses have no draft state on the server: an existing course is live, so
  // its edits are kept here and only reach employees on "Publish changes".
  const isLiveCourse = isEditMode && initialCourse?.status === "published";
  const effectiveInitialId = propCourseId || initialCourse?.id;
  const saveCourseMutation = useSaveCourse();
  const updateCourseMutation = useUpdateCourse();
  const reorderChaptersMutation = useReorderChapters();
  const deleteChapterMutation = useDeleteChapter();

  // In edit mode (or when courseId/initialCourse is provided), ALWAYS start in chapters view
  const [step, setStep] = React.useState<
    "details" | "chapters" | "chapter-editor"
  >(isEditMode ? "chapters" : "details");
  const [editingChapter, setEditingChapter] =
    React.useState<EditorChapter | null>(null);
  const [chapterInitialStep, setChapterInitialStep] = React.useState<
    "content" | "quiz"
  >("content");
  const [isDirty, setIsDirty] = React.useState(false);
  // The open chapter editor has edits that are not in `chapters` yet.
  const [chapterDirty, setChapterDirty] = React.useState(false);

  const isSavingChapterMutationRef = React.useRef(false);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [step]);

  const [courseId, setCourseId] = React.useState<string | undefined>(
    effectiveInitialId,
  );

  const [courseTitle, setCourseTitle] = React.useState<BilingualValue>({
    en: initialCourse?.titleEn || initialCourse?.titleEs || "",
    es: initialCourse?.titleEs || initialCourse?.titleEn || "",
  });
  const [coursePurpose, setCoursePurpose] = React.useState<BilingualValue>({
    en: initialCourse?.purposeEn || initialCourse?.purposeEs || "",
    es: initialCourse?.purposeEs || initialCourse?.purposeEn || "",
  });
  const [courseCoverImage, setCourseCoverImage] = React.useState<string | null>(
    initialCourse?.coverImage ?? null,
  );

  const courseName =
    (isEs
      ? courseTitle.es || courseTitle.en
      : courseTitle.en || courseTitle.es) || "";
  const coursePurposeText =
    (isEs
      ? coursePurpose.es || coursePurpose.en
      : coursePurpose.en || coursePurpose.es) || "";

  const [chapters, setChapters] = React.useState<EditorChapter[]>(() => {
    if (initialChapters && initialChapters.length > 0) {
      return initialChapters;
    }
    return [];
  });

  // Sync initialCourse into bilingual states when reloaded
  React.useEffect(() => {
    if (initialCourse) {
      setCourseTitle({
        en: initialCourse.titleEn || initialCourse.titleEs || "",
        es: initialCourse.titleEs || initialCourse.titleEn || "",
      });
      setCoursePurpose({
        en: initialCourse.purposeEn || initialCourse.purposeEs || "",
        es: initialCourse.purposeEs || initialCourse.purposeEn || "",
      });
      setCourseCoverImage(initialCourse.coverImage ?? null);
    }
  }, [
    initialCourse?.titleEn,
    initialCourse?.titleEs,
    initialCourse?.purposeEn,
    initialCourse?.purposeEs,
    initialCourse?.coverImage,
  ]);

  // Sync initialChapters into state when refreshed from server
  React.useEffect(() => {
    if (initialChapters && initialChapters.length > 0 && !isDirty) {
      setChapters(initialChapters);
    }
  }, [initialChapters, isDirty]);

  // Support direct deep-link into chapter quiz editor via query params: ?chapter=1&tab=quiz
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const targetChapterNum = params.get("chapter");
    const targetTab = params.get("tab");

    if (targetChapterNum && chapters.length > 0) {
      const num = parseInt(targetChapterNum, 10);
      const targetChapter = chapters[num - 1] || chapters[0];
      if (targetChapter) {
        setEditingChapter(targetChapter);
        setChapterInitialStep(targetTab === "quiz" ? "quiz" : "content");
        setStep("chapter-editor");
      }
    }
  }, [chapters]);

  const [fetchedProcedures, setFetchedProcedures] = React.useState<
    Record<string, Procedure>
  >({});
  const [republishModalOpen, setRepublishModalOpen] = React.useState(false);
  const [createNewVersion, setCreateNewVersion] = React.useState(true);
  const [changeSummary, setChangeSummary] = React.useState("");
  const [changeSummaryError, setChangeSummaryError] = React.useState(false);
  const [reassignCompleted, setReassignCompleted] = React.useState(false);

  // Real family size (current + archived snapshots). The `version` number
  // alone cannot tell how many rows are kept after older versions are pruned.
  const { data: courseVersions = [] } = useCourseVersions(courseId);
  const oldestArchivedVersion = React.useMemo(() => {
    return (
      [...courseVersions]
        .filter((v) => v.status === "archived")
        .sort((a, b) => (a.version ?? 1) - (b.version ?? 1))[0] ?? null
    );
  }, [courseVersions]);
  const versionLimitReached =
    createNewVersion &&
    courseVersions.length >= MAX_LINEAGE_VERSIONS &&
    Boolean(oldestArchivedVersion);
  const nextVersion =
    Math.max(
      initialCourse?.version ?? 1,
      ...courseVersions.map((v) => v.version ?? 1),
    ) + 1;

  // Merge availableSops and fetched procedures into a lookup map
  const proceduresMap = React.useMemo(() => {
    const map = new Map<string, Procedure>();
    (availableSops || []).forEach((p) => {
      if (p.id) map.set(p.id, p);
      if (p.slug) map.set(p.slug, p);
    });
    Object.values(fetchedProcedures).forEach((p) => {
      if (p.id) map.set(p.id, p);
      if (p.slug) map.set(p.slug, p);
    });
    return map;
  }, [availableSops, fetchedProcedures]);

  const fetchedIdsRef = React.useRef<Set<string>>(new Set());

  // Fetch any missing procedure directly from library API if referenced
  React.useEffect(() => {
    const referencedIds = chapters.flatMap((c) => {
      const fromCh = c.procedureId ? [c.procedureId] : [];
      const fromBlocks = (c.blocks ?? [])
        .filter(
          (b): b is Extract<ProcedureBlock, { kind: "linked_procedures" }> =>
            b.kind === "linked_procedures",
        )
        .flatMap((b) => b.procedureIds || []);
      return [...fromCh, ...fromBlocks];
    });

    const missingIds = referencedIds.filter(
      (id) => id && !proceduresMap.has(id) && !fetchedIdsRef.current.has(id),
    );
    if (missingIds.length === 0) return;

    missingIds.forEach((id) => fetchedIdsRef.current.add(id));

    let isMounted = true;
    for (const id of missingIds) {
      import("@/services/library/api")
        .then(({ fetchProcedureById }) => fetchProcedureById(id, true))
        .then((proc) => {
          if (isMounted && proc) {
            setFetchedProcedures((prev) => ({
              ...prev,
              [id]: proc,
              ...(proc.id ? { [proc.id]: proc } : {}),
              ...(proc.slug ? { [proc.slug]: proc } : {}),
            }));
          }
        })
        .catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [chapters, proceduresMap]);

  const handleMoveChapter = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= chapters.length) return;

    const copy = [...chapters];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);

    // Update local state immediately for instant feedback
    setChapters(copy);
    setIsDirty(true);

    if (isEditMode && initialCourse?.status === "published") {
      return;
    }

    const effectiveId = courseId || initialCourse?.id;
    if (effectiveId && isUuid(effectiveId)) {
      try {
        const orders = copy.map((ch, idx) => ({
          id: ch.id,
          number: idx + 1,
        }));
        await reorderChaptersMutation.mutateAsync({
          courseId: effectiveId,
          orders,
        });
      } catch (err) {
        console.error("Failed to reorder chapters via API:", err);
        setChapters(chapters);
      }
    } else {
      setIsDirty(true);
    }
  };

  const [isSaving, setIsSaving] = React.useState(false);
  const [saveSuccess, setSaveSuccess] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [titleError, setTitleError] = React.useState<string | null>(null);
  const [purposeError, setPurposeError] = React.useState<string | null>(null);

  // Transition from Step 1 (Details) to Chapter Content Creation
  const handleProceedToAddChapter = () => {
    const valErr = validateCourseForm({
      scope: "details",
      title: courseTitle,
      purpose: coursePurpose,
      isEs,
    });
    if (valErr) {
      if (valErr.field === "title") setTitleError(valErr.message);
      if (valErr.field === "purpose") setPurposeError(valErr.message);
      toast.error(valErr.message);
      scrollToTarget(valErr.target);
      return;
    }
    setTitleError(null);
    setPurposeError(null);
    setError(null);
    setEditingChapter(null);
    setStep("chapter-editor");
  };

  const handleSaveDetails = async (
    nextTitle: BilingualValue,
    nextPurpose: BilingualValue,
    nextCoverImage: string | null,
  ) => {
    const valErr = validateCourseForm({
      scope: "details",
      title: nextTitle,
      purpose: nextPurpose,
      isEs,
    });
    if (valErr) {
      toast.error(valErr.message);
      scrollToTarget(valErr.target);
      return;
    }

    const nextTitleEn = nextTitle.en.trim() || nextTitle.es.trim();
    const nextTitleEs = nextTitle.es.trim() || nextTitle.en.trim();
    const nextPurposeEn = nextPurpose.en.trim() || nextPurpose.es.trim();
    const nextPurposeEs = nextPurpose.es.trim() || nextPurpose.en.trim();

    setCourseTitle({ en: nextTitleEn, es: nextTitleEs });
    setCoursePurpose({ en: nextPurposeEn, es: nextPurposeEs });
    setCourseCoverImage(nextCoverImage);
    setIsDirty(true);

    // If the course is already published, keep details in local draft state
    // so the admin can publish all updates together via the confirmation modal.
    if (isLiveCourse) {
      notifyNotPublished(isEs ? "Detalles actualizados" : "Details updated");
      return;
    }

    const effectiveId = courseId || initialCourse?.id;

    if (effectiveId && isUuid(effectiveId)) {
      try {
        setIsSaving(true);
        await updateCourseMutation.mutateAsync({
          id: effectiveId,
          input: {
            titleEn: nextTitleEn,
            titleEs: nextTitleEs,
            purposeEn: nextPurposeEn,
            purposeEs: nextPurposeEs,
            coverImage: nextCoverImage,
          },
        });
        setSaveSuccess(true);
        setIsDirty(false);
        setTimeout(() => setSaveSuccess(false), 2500);
        toast.success(isEs ? "Detalles guardados" : "Details saved");
      } catch (err) {
        console.error("Failed to update course details via API:", err);
        setError(
          isEs
            ? "Error al actualizar los detalles del curso."
            : "Failed to update course details.",
        );
      } finally {
        setIsSaving(false);
      }
    } else {
      setIsDirty(true);
    }
  };

  // A live course's edit was kept locally: say it is not live yet. The
  // "Publish changes" button at the top of the course page is the way to go live.
  const notifyNotPublished = (what: string): void => {
    toast.success(what, {
      description: isEs
        ? "Publica los cambios para que los empleados los vean."
        : "Publish changes so employees see them.",
    });
  };

  // Save the entire course (persisting to server)
  const handleSaveCourse = async (options?: {
    redirectAfter?: boolean;
    createNewVersion?: boolean;
    changeSummary?: string;
    reassignCompleted?: boolean;
  }): Promise<string | null> => {
    const valErr = validateCourseForm({
      scope: "all",
      title: courseTitle,
      purpose: coursePurpose,
      chapters,
      isEs,
    });
    if (valErr) {
      if (valErr.field === "title") setTitleError(valErr.message);
      if (valErr.field === "purpose") setPurposeError(valErr.message);
      toast.error(valErr.message);
      scrollToTarget(valErr.target);
      return null;
    }

    const effectiveTitleEn = courseTitle.en.trim() || courseTitle.es.trim();
    const effectiveTitleEs = courseTitle.es.trim() || courseTitle.en.trim();
    const effectivePurposeEn =
      coursePurpose.en.trim() || coursePurpose.es.trim();
    const effectivePurposeEs =
      coursePurpose.es.trim() || coursePurpose.en.trim();

    setIsSaving(true);
    setError(null);

    const effectiveId =
      courseId ||
      initialCourse?.id ||
      `course-${
        effectiveTitleEn
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || Date.now()
      }`;

    try {
      const linkedSops = Array.from(
        new Set(
          chapters
            .flatMap((c) => {
              const fromCh = c.procedureId ? [c.procedureId] : [];
              const fromBlocks = (c.blocks ?? [])
                .filter(
                  (
                    b,
                  ): b is Extract<
                    ProcedureBlock,
                    { kind: "linked_procedures" }
                  > => b.kind === "linked_procedures",
                )
                .flatMap((b) => b.procedureIds);
              return [...fromCh, ...fromBlocks];
            })
            .filter((id): id is string => Boolean(id)),
        ),
      );

      // Persist to backend & course chapters registry
      const savedCourse = await saveCourseMutation.mutateAsync({
        id: effectiveId,
        titleEn: effectiveTitleEn,
        titleEs: effectiveTitleEs,
        purposeEn: effectivePurposeEn,
        purposeEs: effectivePurposeEs,
        coverImage: courseCoverImage,
        linkedSops,
        chapters,
        ...(options?.createNewVersion ? { createNewVersion: true } : {}),
        ...(options?.changeSummary
          ? {
              changeSummaryEn: options.changeSummary,
              changeSummaryEs: options.changeSummary,
            }
          : {}),
        ...(options?.reassignCompleted ? { reassignCompleted: true } : {}),
      } as any);

      if (savedCourse?.id) {
        setCourseId(savedCourse.id);
        if (chapters.length > 0) {
          const chapterDefs: ChapterDefinition[] = chapters.map((ch, idx) => ({
            id: ch.id || `${savedCourse.id}-ch-${idx + 1}`,
            number: idx + 1,
            titleEn: ch.title,
            titleEs: ch.title,
            contentEn: ch.subtitle || "",
            contentEs: ch.subtitle || "",
            blocks: ch.blocks ?? [],
            procedureSlug: ch.procedureSlug,
            procedureId: ch.procedureId,
            quizId: ch.quizId,
            quiz: ch.quiz as any,
            minCorrectAnswers: (ch.quiz as any)?.minCorrectAnswers ?? null,
          }));
          registerCourseChapters(savedCourse.id, chapterDefs);
        }

        setSaveSuccess(true);
        setIsDirty(false);
        toast.success(
          isLiveCourse
            ? isEs
              ? "Cambios publicados"
              : "Changes published"
            : isEs
              ? "Curso guardado"
              : "Course saved",
          isLiveCourse
            ? {
                description: isEs
                  ? "Los empleados ya ven la versión actualizada."
                  : "Employees now see the updated version.",
              }
            : undefined,
        );
        if (options?.redirectAfter !== false) {
          const redirectTargetId = savedCourse.id || effectiveId;
          setTimeout(() => {
            navigateAway(
              router,
              `/${locale}/admin/training/${redirectTargetId}`,
            );
          }, 600);
        } else {
          if (
            typeof window !== "undefined" &&
            window.location.pathname.includes("/admin/training/new")
          ) {
            window.history.replaceState(
              null,
              "",
              `/${locale}/admin/training/${savedCourse.id}/edit`,
            );
          }
          setTimeout(() => setSaveSuccess(false), 3000);
        }
        return savedCourse.id;
      }
      return effectiveId;
    } catch (err) {
      console.error("Failed to save course:", err);
      const apiMessage = err instanceof Error ? err.message : "";
      const message =
        apiMessage ||
        (isEs ? "Error al guardar el curso." : "Failed to save the course.");
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleTriggerSave = async (opts?: {
    redirectAfter?: boolean;
  }): Promise<string | null> => {
    if (isEditMode && initialCourse?.status === "published") {
      setRepublishModalOpen(true);
      return null;
    } else {
      return handleSaveCourse(opts);
    }
  };

  const handleConfirmRepublish = () => {
    const summary = changeSummary.trim();
    if (!summary) {
      setChangeSummaryError(true);
      return;
    }
    setChangeSummaryError(false);
    setRepublishModalOpen(false);
    handleSaveCourse({
      redirectAfter: true,
      createNewVersion,
      changeSummary: summary,
      reassignCompleted,
    });
  };

  const handleRemoveChapter = async (id: string) => {
    setChapters((prev) => prev.filter((c) => c.id !== id));
    setIsDirty(true);

    if (isEditMode && initialCourse?.status === "published") {
      return;
    }

    const effectiveId = courseId || initialCourse?.id;
    if (effectiveId && isUuid(effectiveId) && isUuid(id)) {
      try {
        await deleteChapterMutation.mutateAsync({
          id,
          courseId: effectiveId,
        });
      } catch (err) {
        console.error("Failed to delete chapter via API:", err);
      }
    }
  };

  /* =========================================================================
     STEP 1: DETAILS ONLY (Course Name & Purpose required, nothing else)
     ========================================================================= */
  // Unsaved work: ask before a link, a tab close, a reload, or Cancel throws it
  // away. A new course counts as soon as a name or purpose is typed.
  const startedNewCourse =
    step === "details" &&
    !isEditMode &&
    Boolean(
      courseTitle.en.trim() ||
      courseTitle.es.trim() ||
      coursePurpose.en.trim() ||
      coursePurpose.es.trim(),
    );
  const leaveGuard = useLeaveGuard(
    !isSaving && (isDirty || chapterDirty || startedNewCourse),
    locale,
  );

  if (step === "details" && !isEditMode) {
    return (
      <>
        {leaveGuard.dialog}
        <CourseDetailsStep
          locale={locale}
          isEs={isEs}
          courseTitle={courseTitle}
          setCourseTitle={setCourseTitle}
          coursePurpose={coursePurpose}
          setCoursePurpose={setCoursePurpose}
          courseCoverImage={courseCoverImage}
          setCourseCoverImage={(next) => {
            setCourseCoverImage(next);
            setIsDirty(true);
          }}
          titleError={titleError}
          setTitleError={setTitleError}
          purposeError={purposeError}
          setPurposeError={setPurposeError}
          error={error}
          setError={setError}
          onProceed={handleProceedToAddChapter}
        />
      </>
    );
  }

  /* =========================================================================
     CHAPTER EDITOR VIEW (Procedure content creation wizard view)
     ========================================================================= */
  if (step === "chapter-editor") {
    const chapterNum = editingChapter
      ? chapters.findIndex((c) => c.id === editingChapter.id) + 1 || 1
      : chapters.length + 1;

    return (
      <>
        {leaveGuard.dialog}
        <ChapterContentEditor
          locale={locale}
          courseName={courseName}
          chapterNumber={chapterNum}
          initialChapter={editingChapter}
          initialStep={chapterInitialStep}
          onDirty={() => setChapterDirty(true)}
          applyOnly={isLiveCourse}
          onSave={async (savedChapter): Promise<boolean> => {
            const exists = chapters.some((c) => c.id === savedChapter.id);
            const next = exists
              ? chapters.map((c) =>
                  c.id === savedChapter.id ? savedChapter : c,
                )
              : [...chapters, savedChapter];
            const backToCourse = (): void => {
              setChapterDirty(false);
              setChapters(next);
              setEditingChapter(null);
              setStep("chapters");
            };

            // A live course keeps chapter edits here until "Publish changes",
            // which asks about versions. Nothing to wait for.
            if (isLiveCourse) {
              backToCourse();
              setIsDirty(true);
              notifyNotPublished(
                isEs ? "Capítulo actualizado" : "Chapter updated",
              );
              return true;
            }

            if (isSavingChapterMutationRef.current) return false;
            // No server id yet: this first save is what creates the course.
            const isFirstSave = !(
              courseId ||
              initialCourse?.id ||
              propCourseId
            );
            isSavingChapterMutationRef.current = true;

            const effectiveTitleEn =
              courseTitle.en.trim() || courseTitle.es.trim();
            const effectiveTitleEs =
              courseTitle.es.trim() || courseTitle.en.trim();
            const effectivePurposeEn =
              coursePurpose.en.trim() || coursePurpose.es.trim();
            const effectivePurposeEs =
              coursePurpose.es.trim() || coursePurpose.en.trim();

            const effectiveId =
              courseId ||
              initialCourse?.id ||
              propCourseId ||
              `course-${
                effectiveTitleEn
                  .toLowerCase()
                  .trim()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "") || Date.now()
              }`;

            // Save first, leave after: the chapter screen keeps its spinner until
            // the server has the course, and on failure the admin stays on the
            // chapter with their work intact.
            try {
              const savedCourse = await saveCourseMutation.mutateAsync({
                id: effectiveId,
                titleEn: effectiveTitleEn,
                titleEs: effectiveTitleEs,
                purposeEn: effectivePurposeEn,
                purposeEs: effectivePurposeEs,
                coverImage: courseCoverImage,
                chapters: next,
              });
              backToCourse();
              setIsDirty(false);
              if (savedCourse?.id) {
                setCourseId(savedCourse.id);
                // On /admin/training/new, move the URL to the course edit page.
                if (
                  typeof window !== "undefined" &&
                  window.location.pathname.includes("/admin/training/new")
                ) {
                  window.history.replaceState(
                    null,
                    "",
                    `/${locale}/admin/training/${savedCourse.id}/edit`,
                  );
                }
              }
              toast.success(
                isFirstSave
                  ? isEs
                    ? "Curso creado"
                    : "Course created"
                  : isEs
                    ? "Capítulo guardado"
                    : "Chapter saved",
                isFirstSave
                  ? {
                      description: isEs
                        ? "Ya puedes asignarlo a tu equipo."
                        : "You can assign it to your team now.",
                    }
                  : undefined,
              );
              return true;
            } catch (err) {
              console.error("Failed to save course after chapter edit:", err);
              toast.error(
                isEs
                  ? "No se pudo guardar el capítulo. Inténtalo de nuevo."
                  : "Could not save the chapter. Try again.",
              );
              return false;
            } finally {
              isSavingChapterMutationRef.current = false;
            }
          }}
          onCancel={() => {
            const leave = (): void => {
              setChapterDirty(false);
              setEditingChapter(null);
              if (!isEditMode && chapters.length === 0) {
                setStep("details");
              } else {
                setStep("chapters");
              }
            };
            // Only the chapter edits are at stake here; course-level edits stay.
            if (chapterDirty) leaveGuard.confirmLeave(leave);
            else leave();
          }}
        />
      </>
    );
  }

  /* =========================================================================
     STEP 2: CHAPTERS VIEW (Matching Screenshot 2 - No draft/publish buttons)
     ========================================================================= */
  return (
    <>
      {leaveGuard.dialog}
      <CourseChaptersStep
        locale={locale}
        isEs={isEs}
        courseId={courseId}
        propCourseId={propCourseId}
        initialCourseId={initialCourse?.id}
        initialCourse={initialCourse}
        courseTitle={courseTitle}
        coursePurpose={coursePurpose}
        courseCoverImage={courseCoverImage}
        chapters={chapters}
        proceduresMap={proceduresMap}
        fetchedProcedures={fetchedProcedures}
        isDirty={isDirty}
        isSaving={isSaving}
        saveSuccess={saveSuccess}
        isReordering={reorderChaptersMutation.isPending}
        isDeleting={deleteChapterMutation.isPending}
        onSaveDetails={handleSaveDetails}
        handleSaveCourse={handleTriggerSave}
        handleMoveChapter={handleMoveChapter}
        handleRemoveChapter={handleRemoveChapter}
        onAddChapter={() => {
          setEditingChapter(null);
          setChapterInitialStep("content");
          setStep("chapter-editor");
        }}
        onSelectChapter={(ch) => {
          setEditingChapter(ch);
          setChapterInitialStep("content");
          setStep("chapter-editor");
        }}
        onEditChapterQuiz={(ch) => {
          setEditingChapter(ch);
          setChapterInitialStep("quiz");
          setStep("chapter-editor");
        }}
      />

      {/* Course Republish Confirmation Modal */}
      <Modal
        open={republishModalOpen}
        onClose={() => setRepublishModalOpen(false)}
        size="lg"
      >
        <ModalHeader
          title={isEs ? "Publicar cambios del curso" : "Publish Course Updates"}
          description={
            isEs
              ? "Este curso ya está publicado. Elige cómo deseas guardar estos cambios."
              : "This course is already published. Choose how you would like to apply these changes."
          }
          onClose={() => setRepublishModalOpen(false)}
          closeLabel={isEs ? "Cerrar" : "Close"}
        />
        <ModalBody className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 text-xs">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="radio"
                name="courseVersionChoice"
                checked={createNewVersion}
                onChange={() => setCreateNewVersion(true)}
                className="mt-1 text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
              />
              <div className="space-y-1">
                <span className="font-semibold text-sm text-[var(--color-ink)]">
                  {isEs
                    ? `Crear nueva versión (v${nextVersion})`
                    : `Create New Version (v${nextVersion})`}
                </span>
                <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
                  {isEs
                    ? "Archiva la versión anterior en el historial y publica la nueva versión con nota de cambios."
                    : "Preserves the previous version in history and increments version with a changelog note."}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer pt-3 border-t border-[var(--color-line)]">
              <input
                type="radio"
                name="courseVersionChoice"
                checked={!createNewVersion}
                onChange={() => setCreateNewVersion(false)}
                className="mt-1 text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
              />
              <div className="space-y-1">
                <span className="font-semibold text-sm text-[var(--color-ink)]">
                  {isEs
                    ? "Sobrescribir versión actual (Corrección menor)"
                    : "Overwrite current version (Minor fix)"}
                </span>
                <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
                  {isEs
                    ? "Ideal para corregir erratas sin generar un nuevo número de versión."
                    : "Ideal for fixing typos or minor details without creating a new version."}
                </p>
              </div>
            </label>
          </div>

          {versionLimitReached && (
            <div className="flex items-start gap-3 rounded-xl border border-[var(--color-warn)] bg-[var(--color-warn-tint)] p-4 text-xs text-[var(--color-warn-ink)]">
              <LuTriangleAlert className="mt-0_5 size-5 shrink-0 text-[var(--color-warn)]" />
              <div className="min-w-0 flex-1 space-y-1">
                <span className="block text-sm font-semibold text-[var(--color-ink)]">
                  {isEs
                    ? `Límite de versiones alcanzado (${MAX_LINEAGE_VERSIONS}/${MAX_LINEAGE_VERSIONS})`
                    : `Version limit reached (${MAX_LINEAGE_VERSIONS}/${MAX_LINEAGE_VERSIONS})`}
                </span>
                <p className="leading-relaxed">
                  {isEs
                    ? `Al crear v${nextVersion} se eliminará permanentemente ${
                        oldestArchivedVersion
                          ? `la versión v${oldestArchivedVersion.version}`
                          : "la versión más antigua"
                      } para mantener un máximo de ${MAX_LINEAGE_VERSIONS}. Las versiones eliminadas no se pueden recuperar.`
                    : `Creating v${nextVersion} will permanently delete ${
                        oldestArchivedVersion
                          ? `version v${oldestArchivedVersion.version}`
                          : "the oldest version"
                      } to keep the ${MAX_LINEAGE_VERSIONS}-version maximum. Deleted versions cannot be restored.`}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--color-ink)]">
              {isEs
                ? "¿Qué cambió en esta versión? (Nota para el personal)"
                : "What changed in this version? (Staff Changelog Note)"}
            </label>
            <input
              type="text"
              value={changeSummary}
              maxLength={300}
              required
              onChange={(e) => {
                setChangeSummary(e.target.value);
                if (e.target.value.trim()) setChangeSummaryError(false);
              }}
              placeholder={
                isEs
                  ? "Ej: Se actualizó el procedimiento de preparación en el capítulo 2..."
                  : "e.g. Updated preparation steps in chapter 2..."
              }
              className={`w-full rounded-md border ${changeSummaryError ? "border-[var(--color-danger)]" : "border-[var(--color-line)]"} bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus:outline-none focus:ring-1 focus:ring-[var(--color-brand)]`}
            />
            {changeSummaryError && (
              <p className="text-xs text-[var(--color-danger)]" role="alert">
                {isEs
                  ? "Describe brevemente qué cambió."
                  : "Add a short note describing what changed."}
              </p>
            )}
            <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
              {isEs
                ? "El personal que ya completó el curso verá esta nota y saltará directamente a revisar las novedades sin tener que repetir cuestionarios."
                : "Staff who previously completed this course will see this note and jump directly to review updates without retaking quizzes."}
            </p>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button
            type="button"
            variant="neutral"
            size="sm"
            onClick={() => setRepublishModalOpen(false)}
          >
            {isEs ? "Cancelar" : "Cancel"}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleConfirmRepublish}
          >
            {isEs ? "Guardar y Publicar" : "Save & Publish"}
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
