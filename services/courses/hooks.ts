import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchCourses,
  fetchCourseById,
  fetchCourseVersions,
  createCourse,
  updateCourse,
  archiveCourse,
  unarchiveCourse,
  deleteCourse,
  saveCourse,
  assignCourseApi,
  updateAssignmentDueDatesApi,
  fetchMyTraining,
  type SaveCourseInput,
} from "./api";
import type {
  CreateCourseInput,
  UpdateCourseInput,
  CoursesFilterOptions,
} from "./types";

export const COURSES_QUERY_KEY = ["courses"] as const;
export const MY_TRAINING_QUERY_KEY = ["employee", "my-training"] as const;

export function useMyTraining(employeeId?: string | null) {
  return useQuery({
    queryKey: [...MY_TRAINING_QUERY_KEY, employeeId],
    queryFn: () => fetchMyTraining(),
    enabled: Boolean(employeeId),
  });
}

export function useCourses(options: CoursesFilterOptions = {}, enabled = true) {
  return useQuery({
    queryKey: [...COURSES_QUERY_KEY, options],
    queryFn: () => fetchCourses(options),
    enabled,
  });
}

export function useCourse(id: string, enabled = true) {
  return useQuery({
    queryKey: [...COURSES_QUERY_KEY, id],
    queryFn: () => fetchCourseById(id),
    enabled: Boolean(id) && enabled,
  });
}

export const COURSE_VERSIONS_QUERY_KEY = ["course_versions"] as const;

export function useCourseVersions(courseId?: string, enabled = true) {
  return useQuery({
    queryKey: [...COURSE_VERSIONS_QUERY_KEY, courseId],
    queryFn: () =>
      courseId ? fetchCourseVersions(courseId) : Promise.resolve([]),
    enabled: Boolean(courseId) && enabled,
    staleTime: 60 * 1000,
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateCourseInput) => createCourse(input),
    onSuccess: (created) => {
      queryClient.invalidateQueries({
        queryKey: COURSES_QUERY_KEY,
        exact: true,
      });
      queryClient.invalidateQueries({
        queryKey: COURSE_VERSIONS_QUERY_KEY,
      });
      if (created?.id) {
        queryClient.setQueryData([...COURSES_QUERY_KEY, created.id], created);
      }
    },
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCourseInput }) =>
      updateCourse(id, input),
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({
        queryKey: COURSES_QUERY_KEY,
        exact: true,
      });
      queryClient.invalidateQueries({
        queryKey: COURSE_VERSIONS_QUERY_KEY,
      });
      const effectiveId = updated?.id || variables.id;
      if (effectiveId && updated) {
        queryClient.setQueryData([...COURSES_QUERY_KEY, effectiveId], updated);
      }
    },
  });
}

export function useArchiveCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => archiveCourse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: COURSES_QUERY_KEY,
      });
    },
  });
}

export function useUnarchiveCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => unarchiveCourse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: COURSES_QUERY_KEY,
      });
    },
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteCourse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: COURSES_QUERY_KEY,
      });
    },
  });
}

export function useAssignCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      courseId,
      employeeIds,
      mode,
      isRequired,
      dueDays,
    }: {
      courseId: string;
      employeeIds: string[];
      mode?: "add" | "replace";
      isRequired?: boolean;
      dueDays?: number;
    }) =>
      assignCourseApi(
        courseId,
        employeeIds,
        undefined,
        mode,
        isRequired ?? false,
        undefined,
        undefined,
        undefined,
        dueDays,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: COURSES_QUERY_KEY,
      });
      queryClient.invalidateQueries({
        queryKey: [...COURSES_QUERY_KEY, variables.courseId],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee", "training"],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin-training-progress"],
      });
    },
  });
}

export function useSaveCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveCourseInput) => saveCourse(input),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({
        queryKey: COURSES_QUERY_KEY,
        exact: true,
      });
      queryClient.invalidateQueries({
        queryKey: COURSE_VERSIONS_QUERY_KEY,
      });
      if (saved?.id) {
        queryClient.setQueryData([...COURSES_QUERY_KEY, saved.id], saved);
      }
    },
  });
}

export function useUpdateAssignmentDueDates() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      courseId,
      employeeIds,
      dueDate,
    }: {
      courseId: string;
      employeeIds: string[];
      dueDate: string;
    }) => updateAssignmentDueDatesApi(courseId, employeeIds, dueDate),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: COURSES_QUERY_KEY,
        exact: true,
      });
      queryClient.invalidateQueries({
        queryKey: [...COURSES_QUERY_KEY, variables.courseId],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee", "training"],
      });
    },
  });
}
