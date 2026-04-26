import { api } from '../../../shared/api/client';
import type { Tag, TagCreateInput, TagUpdateInput } from '../lib/types';

export const tagsApi = {
  list: () => api.get<Tag[]>('/tags').then((r) => r.data),
  create: (data: TagCreateInput) => api.post<Tag>('/tags', data).then((r) => r.data),
  update: (id: string, data: TagUpdateInput) =>
    api.put<Tag>(`/tags/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/tags/${id}`).then(() => undefined),
};
