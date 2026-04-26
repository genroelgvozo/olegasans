export type { Employee } from '../entities/employee';
export type { Tag } from '../entities/tag';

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

export interface Portfolio {
  id: string;
  jira_key: string;
  summary: string;
  status: string;
  color: string;
  start_date: string | null;
  end_date: string | null;
  team_name: string;
  fetched_at: string;
}

export const DayType = {
  Workday: 0,
  Holiday: 1,
  WorkingWeekend: 4,
} as const;
export type DayType = typeof DayType[keyof typeof DayType];

export interface CalendarDay {
  date: string;
  type: DayType;
}

export interface CalendarYearResponse {
  year: number;
  days: CalendarDay[];
  source: 'isdayoff' | 'fallback';
}

export interface CalendarResponse {
  years: CalendarYearResponse[];
}
