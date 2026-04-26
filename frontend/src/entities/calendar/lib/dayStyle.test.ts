import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { computeDayBg, computeDayLabel } from './dayStyle';
import { DayType } from './types';

describe('dayStyle', () => {
  it('праздник в будний день — красный фон + лейбл', () => {
    const day = dayjs('2026-01-01'); // четверг (Новый год)
    const cal = new Map([['2026-01-01', DayType.Holiday]]);
    expect(computeDayBg(day, cal)).toBe('#ffdedc');
    expect(computeDayLabel(day, cal)).toBe('Праздник');
  });

  it('праздник в выходной — серый фон, без лейбла', () => {
    const day = dayjs('2026-01-03'); // суббота
    const cal = new Map([['2026-01-03', DayType.Holiday]]);
    expect(computeDayBg(day, cal)).toBe('rgba(0, 0, 0, 0.04)');
    expect(computeDayLabel(day, cal)).toBeNull();
  });

  it('перенесённый рабочий выходной — без фона, с лейблом', () => {
    const day = dayjs('2026-02-21'); // суббота, рабочая
    const cal = new Map([['2026-02-21', DayType.WorkingWeekend]]);
    expect(computeDayBg(day, cal)).toBeNull();
    expect(computeDayLabel(day, cal)).toBe('Рабочий выходной (перенос)');
  });

  it('обычная суббота без записи в календаре — серый фон', () => {
    const day = dayjs('2026-01-10'); // суббота
    expect(computeDayBg(day, new Map())).toBe('rgba(0, 0, 0, 0.04)');
  });

  it('обычный будний день без записи — без фона', () => {
    const day = dayjs('2026-01-12'); // понедельник
    expect(computeDayBg(day, new Map())).toBeNull();
  });
});
