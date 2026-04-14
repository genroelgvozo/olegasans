import { Box, Typography } from '@mui/material';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';

interface Props {
  days: Dayjs[];
  dayWidth: number;
  employeeColWidth: number;
}

export default function TimelineHeader({ days, dayWidth, employeeColWidth }: Props) {
  const today = dayjs().startOf('day');

  return (
    <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider', position: 'sticky', top: 0, zIndex: 3, bgcolor: 'background.paper' }}>
      <Box sx={{ width: employeeColWidth, minWidth: employeeColWidth, borderRight: '1px solid', borderColor: 'divider', p: 1, position: 'sticky', left: 0, zIndex: 4, bgcolor: 'background.paper' }}>
        <Typography variant="subtitle2" color="text.secondary">Сотрудник</Typography>
      </Box>
      <Box sx={{ display: 'flex' }}>
        {days.map((day) => {
          const isWeekend = day.day() === 0 || day.day() === 6;
          const isToday = day.isSame(today, 'day');
          return (
            <Box
              key={day.format('YYYY-MM-DD')}
              sx={{
                width: dayWidth,
                minWidth: dayWidth,
                textAlign: 'center',
                py: 0.5,
                borderRight: '1px solid',
                borderColor: 'divider',
                bgcolor: isToday ? 'primary.light' : isWeekend ? 'action.hover' : 'transparent',
              }}
            >
              <Typography variant="caption" display="block" fontWeight={isToday ? 700 : 400} color={isToday ? 'primary.contrastText' : 'text.secondary'}>
                {day.format('dd')}
              </Typography>
              <Typography variant="caption" display="block" fontWeight={isToday ? 700 : 400} color={isToday ? 'primary.contrastText' : 'text.primary'}>
                {day.format('D')}
              </Typography>
              {day.date() === 1 && (
                <Typography variant="caption" display="block" fontSize={9} color={isToday ? 'primary.contrastText' : 'text.secondary'}>
                  {day.format('MMM')}
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
