export type { Employee } from '../entities/employee';
export type { Tag } from '../entities/tag';
export type { Portfolio } from '../entities/portfolio';
export {
  DayType,
} from '../entities/calendar';
export type {
  CalendarDay,
  CalendarYearResponse,
  CalendarResponse,
} from '../entities/calendar';

import type { Tag } from '../entities/tag';

export interface Task {
  id: string;
  title: string;
  employee_id: string;
  start_date: string;
  end_date: string;
  tags: Tag[];
  portfolio: { id: string; jira_key: string; summary: string; color: string } | null;
  created_at: string;
}
