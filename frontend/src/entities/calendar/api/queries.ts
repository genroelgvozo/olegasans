import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { calendarApi } from './calendarApi';
import type { CalendarYearResponse, DayType } from '../lib/types';

export const calendarKeys = {
  all: ['calendar'] as const,
  year: (year: number) => ['calendar', year] as const,
};

export function useCalendarDays(years: number[]): Map<string, DayType> {
  const dedup = useMemo(() => Array.from(new Set(years)).sort(), [years]);
  const queries = useQueries({
    queries: dedup.map((year) => ({
      queryKey: calendarKeys.year(year),
      queryFn: () => calendarApi.get([year]),
      staleTime: Infinity,
      retry: false,
    })),
  });
  return useMemo(() => {
    const map = new Map<string, DayType>();
    queries.forEach((q) => {
      const data = q.data;
      if (!data) return;
      data.years.forEach((y: CalendarYearResponse) =>
        y.days.forEach((d) => map.set(d.date, d.type)),
      );
    });
    return map;
  }, [queries]);
}
