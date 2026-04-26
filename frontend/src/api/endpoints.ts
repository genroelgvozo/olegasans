import api from './client';
import type { CalendarResponse, Employee, Tag, Task, Portfolio } from '../types';

export const authApi = {
  register: (email: string, password: string) =>
    api.post('/auth/register', { email, password }),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get<{ email: string }>('/auth/me'),
};

export const employeesApi = {
  list: () => api.get<Employee[]>('/employees'),
  create: (data: { name: string; position?: string; color?: string }) =>
    api.post<Employee>('/employees', data),
  update: (id: string, data: Partial<Employee>) =>
    api.put<Employee>(`/employees/${id}`, data),
  delete: (id: string) => api.delete(`/employees/${id}`),
};

export const tagsApi = {
  list: () => api.get<Tag[]>('/tags'),
  create: (data: { name: string; color?: string }) =>
    api.post<Tag>('/tags', data),
  update: (id: string, data: Partial<Tag>) =>
    api.put<Tag>(`/tags/${id}`, data),
  delete: (id: string) => api.delete(`/tags/${id}`),
};

export const tasksApi = {
  list: (startDate?: string, endDate?: string) =>
    api.get<Task[]>('/tasks', { params: { start_date: startDate, end_date: endDate } }),
  create: (data: { title: string; employee_id: string; start_date: string; end_date: string; tag_ids?: string[]; portfolio_id?: string | null }) =>
    api.post<Task>('/tasks', data),
  update: (id: string, data: Partial<{ title: string; employee_id: string; start_date: string; end_date: string; tag_ids: string[]; portfolio_id: string | null }>) =>
    api.put<Task>(`/tasks/${id}`, data),
  move: (id: string, data: { employee_id?: string; start_date?: string; end_date?: string }) =>
    api.patch<Task>(`/tasks/${id}/move`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
};

export const portfoliosApi = {
  list: () => api.get<Portfolio[]>('/portfolios'),
  sync: (teamName: string) =>
    api.post<{ portfolios: Portfolio[]; synced_at: string }>('/portfolios/sync', { team_name: teamName }),
  clear: () => api.delete('/portfolios'),
};

export const jiraApi = {
  status: () => api.get<{ configured: boolean; base_url: string }>('/jira/status'),
};

export const calendarApi = {
  get: (years: number[]) =>
    api.get<CalendarResponse>('/calendar', { params: { years } }),
};
