import type { Dayjs } from 'dayjs';
import { DayType } from '../../types';

const HOLIDAY_BG = '#ffdedc';
const WEEKEND_BG = 'rgba(0, 0, 0, 0.04)';

export function computeDayBg(day: Dayjs, calendarDays: Map<string, DayType>): string | null {
  const t = calendarDays.get(day.format('YYYY-MM-DD'));
  const dow = day.day();
  const isWeekendDow = dow === 0 || dow === 6;
  // isdayoff отдаёт type=1 и для праздников, и для обычных сб/вс. Различаем по дню недели.
  if (t === DayType.Holiday) return isWeekendDow ? WEEKEND_BG : HOLIDAY_BG;
  if (t === DayType.WorkingWeekend) return null;
  if (t === DayType.Workday) return null;
  return isWeekendDow ? WEEKEND_BG : null;
}

export function computeDayLabel(day: Dayjs, calendarDays: Map<string, DayType>): string | null {
  const t = calendarDays.get(day.format('YYYY-MM-DD'));
  const dow = day.day();
  const isWeekendDow = dow === 0 || dow === 6;
  if (t === DayType.Holiday && !isWeekendDow) return 'Праздник';
  if (t === DayType.WorkingWeekend) return 'Рабочий выходной (перенос)';
  return null;
}
