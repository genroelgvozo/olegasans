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
