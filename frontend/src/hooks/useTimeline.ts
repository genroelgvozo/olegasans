import { useState, useMemo, useCallback } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';

dayjs.locale('ru');

const VISIBLE_DAYS = 28;
const DAY_WIDTH = 80;
const EMPLOYEE_COL_WIDTH = 180;

export function useTimeline() {
  const [startDate, setStartDate] = useState(() => {
    return dayjs().startOf('week');
  });

  const days = useMemo(() => {
    return Array.from({ length: VISIBLE_DAYS }, (_, i) => startDate.add(i, 'day'));
  }, [startDate]);

  const goBack = useCallback(() => {
    setStartDate((prev) => prev.subtract(7, 'day'));
  }, []);

  const goForward = useCallback(() => {
    setStartDate((prev) => prev.add(7, 'day'));
  }, []);

  const goToday = useCallback(() => {
    setStartDate(dayjs().startOf('week'));
  }, []);

  const endDate = useMemo(() => startDate.add(VISIBLE_DAYS - 1, 'day'), [startDate]);

  const getTaskPosition = useCallback(
    (taskStart: string, taskEnd: string) => {
      const tStart = dayjs(taskStart);
      const tEnd = dayjs(taskEnd);
      const visibleStart = tStart.isBefore(startDate) ? startDate : tStart;
      const visibleEnd = tEnd.isAfter(endDate) ? endDate : tEnd;
      const left = visibleStart.diff(startDate, 'day') * DAY_WIDTH;
      const width = (visibleEnd.diff(visibleStart, 'day') + 1) * DAY_WIDTH - 4;
      return { left, width };
    },
    [startDate, endDate]
  );

  const dateFromX = useCallback(
    (x: number) => {
      const dayIndex = Math.floor(x / DAY_WIDTH);
      return startDate.add(dayIndex, 'day');
    },
    [startDate]
  );

  const todayOffset = useMemo(() => {
    const diff = dayjs().startOf('day').diff(startDate, 'day');
    if (diff < 0 || diff >= VISIBLE_DAYS) return null;
    return diff * DAY_WIDTH + DAY_WIDTH / 2;
  }, [startDate]);

  return {
    days,
    startDate,
    endDate,
    goBack,
    goForward,
    goToday,
    getTaskPosition,
    dateFromX,
    todayOffset,
    DAY_WIDTH,
    EMPLOYEE_COL_WIDTH,
    VISIBLE_DAYS,
  };
}
