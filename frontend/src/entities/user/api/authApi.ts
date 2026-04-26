import { api } from '../../../shared/api/client';
import type { UserResponse } from '../lib/types';

export const authApi = {
  register: (email: string, password: string) =>
    api.post<UserResponse>('/auth/register', { email, password }).then((r) => r.data),
  login: (email: string, password: string) =>
    api.post<UserResponse>('/auth/login', { email, password }).then((r) => r.data),
  logout: () => api.post('/auth/logout').then(() => undefined),
  refresh: () => api.post('/auth/refresh').then(() => undefined),
  me: () => api.get<UserResponse>('/auth/me').then((r) => r.data),
};
