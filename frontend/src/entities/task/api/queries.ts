import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { tasksApi } from './tasksApi';
import type { Task, TaskCreateInput, TaskMoveInput, TaskUpdateInput } from '../lib/types';

export interface TaskRange {
  start: string;
  end: string;
}

export const taskKeys = {
  all: ['tasks'] as const,
  list: (range?: TaskRange) =>
    range ? (['tasks', 'list', range.start, range.end] as const) : (['tasks', 'list'] as const),
};

export function useTasksQuery(range?: TaskRange, opts?: { enabled?: boolean }) {
  return useQuery<Task[]>({
    queryKey: taskKeys.list(range),
    queryFn: () => tasksApi.list(range?.start, range?.end),
    enabled: opts?.enabled ?? true,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useCreateTaskMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: TaskCreateInput) => tasksApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useUpdateTaskMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TaskUpdateInput }) => tasksApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useMoveTaskMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TaskMoveInput }) => tasksApi.move(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useDeleteTaskMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tasksApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}
