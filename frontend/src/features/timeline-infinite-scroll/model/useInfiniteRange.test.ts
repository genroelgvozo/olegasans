import { act, renderHook } from '@testing-library/react';
import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { useInfiniteRange } from './useInfiniteRange';
import { DAY_WIDTH } from '../../../shared/config/timeline';

describe('useInfiniteRange', () => {
  it('по умолчанию покрывает 28 дней назад и 56 вперёд от сегодня', () => {
    const { result } = renderHook(() => useInfiniteRange());
    const today = dayjs().startOf('day');
    expect(result.current.rangeStart.diff(today, 'day')).toBe(-28);
    expect(result.current.rangeEnd.diff(today, 'day')).toBe(56);
    expect(result.current.days.length).toBe(28 + 56 + 1);
  });

  it('expandLeft расширяет слева и фиксирует pendingScrollAdjust', () => {
    const { result } = renderHook(() => useInfiniteRange());
    const initialStart = result.current.rangeStart;
    act(() => {
      result.current.expandLeft(28);
    });
    expect(result.current.rangeStart.diff(initialStart, 'day')).toBe(-28);
    expect(result.current.pendingScrollAdjust.current).toBe(28 * DAY_WIDTH);
  });

  it('expandRight расширяет справа без изменения pendingScrollAdjust', () => {
    const { result } = renderHook(() => useInfiniteRange());
    const initialEnd = result.current.rangeEnd;
    act(() => {
      result.current.expandRight(28);
    });
    expect(result.current.rangeEnd.diff(initialEnd, 'day')).toBe(28);
    expect(result.current.pendingScrollAdjust.current).toBe(0);
  });

  it('getTaskPosition клиппит дату слева, если она раньше rangeStart', () => {
    const { result } = renderHook(() => useInfiniteRange());
    const before = result.current.rangeStart.subtract(10, 'day').format('YYYY-MM-DD');
    const inside = result.current.rangeStart.add(2, 'day').format('YYYY-MM-DD');
    const pos = result.current.getTaskPosition(before, inside);
    expect(pos.left).toBe(0);
  });

  it('dateFromX(0) возвращает rangeStart, dateFromX(DAY_WIDTH) — следующий день', () => {
    const { result } = renderHook(() => useInfiniteRange());
    expect(result.current.dateFromX(0).isSame(result.current.rangeStart, 'day')).toBe(true);
    expect(
      result.current.dateFromX(DAY_WIDTH).isSame(result.current.rangeStart.add(1, 'day'), 'day'),
    ).toBe(true);
  });

  it('yearsInRange содержит все года между rangeStart и rangeEnd', () => {
    const { result } = renderHook(() => useInfiniteRange());
    const expected = new Set<number>();
    for (let y = result.current.rangeStart.year(); y <= result.current.rangeEnd.year(); y++) {
      expected.add(y);
    }
    expect(new Set(result.current.yearsInRange)).toEqual(expected);
  });
});
