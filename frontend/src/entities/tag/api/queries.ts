import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tagsApi } from './tagsApi';
import type { Tag, TagCreateInput, TagUpdateInput } from '../lib/types';

export const tagKeys = {
  all: ['tags'] as const,
  list: () => ['tags', 'list'] as const,
};

export function useTagsQuery(opts?: { enabled?: boolean }) {
  return useQuery<Tag[]>({
    queryKey: tagKeys.list(),
    queryFn: () => tagsApi.list(),
    enabled: opts?.enabled ?? true,
  });
}

export function useCreateTagMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: TagCreateInput) => tagsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tagKeys.all });
    },
  });
}

export function useUpdateTagMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TagUpdateInput }) => tagsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tagKeys.all });
      qc.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useDeleteTagMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tagsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tagKeys.all });
      qc.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}
