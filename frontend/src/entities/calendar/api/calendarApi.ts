import { api } from '../../../shared/api/client';
import type { CalendarResponse } from '../lib/types';

export const calendarApi = {
  get: (years: number[]) =>
    api.get<CalendarResponse>('/calendar', { params: { years } }).then((r) => r.data),
};
