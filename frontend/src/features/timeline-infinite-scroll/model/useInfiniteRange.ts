import { useCallback, useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import type { Dayjs } from 'dayjs';
import { DAY_WIDTH, EMPLOYEE_COL_WIDTH } from '../../../shared/config/timeline';

dayjs.locale('ru');

export function useInfiniteRange() {
  const today = dayjs().startOf('day');

  const [rangeStart, setRangeStart] = useState<Dayjs>(() => today.subtract(28, 'day'));
  const [rangeEnd, setRangeEnd] = useState<Dayjs>(() => today.add(56, 'day'));

  const pendingScrollAdjust = useRef<number>(0);

  const days = useMemo(() => {
    const count = rangeEnd.diff(rangeStart, 'day') + 1;
    return Array.from({ length: count }, (_, i) => rangeStart.add(i, 'day'));
  }, [rangeStart, rangeEnd]);

  const yearsInRange = useMemo(() => {
    const set = new Set<number>();
    for (let y = rangeStart.year(); y <= rangeEnd.year(); y++) set.add(y);
    return Array.from(set);
  }, [rangeStart, rangeEnd]);

  const expandLeft = useCallback((numDays: number) => {
    pendingScrollAdjust.current = numDays * DAY_WIDTH;
    setRangeStart((prev) => prev.subtract(numDays, 'day'));
  }, []);

  const expandRight = useCallback((numDays: number) => {
    setRangeEnd((prev) => prev.add(numDays, 'day'));
  }, []);

  const scrollToToday = useCallback((container: HTMLElement) => {
    const dayIndex = dayjs().startOf('day').diff(rangeStart, 'day');
    const target = EMPLOYEE_COL_WIDTH + dayIndex * DAY_WIDTH - container.clientWidth / 2;
    container.scrollLeft = Math.max(0, target);
  }, [rangeStart]);

  const getTaskPosition = useCallback(
    (taskStart: string, taskEnd: string) => {
      const tStart = dayjs(taskStart);
      const tEnd = dayjs(taskEnd);
      const visibleStart = tStart.isBefore(rangeStart) ? rangeStart : tStart;
      const visibleEnd = tEnd.isAfter(rangeEnd) ? rangeEnd : tEnd;
      const left = visibleStart.diff(rangeStart, 'day') * DAY_WIDTH;
      const width = (visibleEnd.diff(visibleStart, 'day') + 1) * DAY_WIDTH - 4;
      return { left, width };
    },
    [rangeStart, rangeEnd],
  );

  const dateFromX = useCallback(
    (x: number) => {
      const dayIndex = Math.floor(x / DAY_WIDTH);
      return rangeStart.add(dayIndex, 'day');
    },
    [rangeStart],
  );

  const todayOffset = useMemo(() => {
    return dayjs().startOf('day').diff(rangeStart, 'day') * DAY_WIDTH + DAY_WIDTH / 2;
  }, [rangeStart]);

  return {
    days,
    yearsInRange,
    rangeStart,
    rangeEnd,
    expandLeft,
    expandRight,
    scrollToToday,
    getTaskPosition,
    dateFromX,
    todayOffset,
    pendingScrollAdjust,
  };
}

export type UseInfiniteRangeReturn = ReturnType<typeof useInfiniteRange>;
