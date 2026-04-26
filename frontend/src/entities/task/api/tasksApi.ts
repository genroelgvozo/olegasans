import { api } from '../../../shared/api/client';
import type { Task, TaskCreateInput, TaskMoveInput, TaskUpdateInput } from '../lib/types';

export const tasksApi = {
  list: (startDate?: string, endDate?: string) =>
    api
      .get<Task[]>('/tasks', { params: { start_date: startDate, end_date: endDate } })
      .then((r) => r.data),
  create: (data: TaskCreateInput) => api.post<Task>('/tasks', data).then((r) => r.data),
  update: (id: string, data: TaskUpdateInput) =>
    api.put<Task>(`/tasks/${id}`, data).then((r) => r.data),
  move: (id: string, data: TaskMoveInput) =>
    api.patch<Task>(`/tasks/${id}/move`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/tasks/${id}`).then(() => undefined),
};
