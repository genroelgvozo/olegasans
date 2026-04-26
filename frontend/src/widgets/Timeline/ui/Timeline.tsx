import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { Today } from '@mui/icons-material';
import { useEmployeesQuery } from '../../../entities/employee';
import { usePortfoliosQuery, useJiraStatusQuery, PortfolioRow } from '../../../entities/portfolio';
import { useTasksQuery, type Task } from '../../../entities/task';
import { useCalendarDays, computeDayBg } from '../../../entities/calendar';
import { useInfiniteRange } from '../../../features/timeline-infinite-scroll';
import { useDragToCreate, QuickCreateInput } from '../../../features/task-create';
import { useTaskDragMove } from '../../../features/task-move';
import { useTaskResize } from '../../../features/task-resize';
import { TaskModal } from '../../../features/task-edit';
import {
  DAY_WIDTH,
  EMPLOYEE_COL_WIDTH,
  EXPAND_DAYS,
  PRELOAD_THRESHOLD,
} from '../../../shared/config/timeline';
import EmployeeRow from './EmployeeRow';
import TimelineHeader from './TimelineHeader';

export default function Timeline() {
  const range = useInfiniteRange();
  const {
    days, yearsInRange, rangeStart, rangeEnd,
    expandLeft, expandRight, scrollToToday,
    getTaskPosition, dateFromX, todayOffset, pendingScrollAdjust,
  } = range;

  const { data: employees = [] } = useEmployeesQuery();
  const { data: portfolios = [] } = usePortfoliosQuery();
  const { data: jiraStatus } = useJiraStatusQuery();
  const jiraBaseUrl = jiraStatus?.base_url ?? '';

  const tasksRange = {
    start: rangeStart.format('YYYY-MM-DD'),
    end: rangeEnd.format('YYYY-MM-DD'),
  };
  const tasksQuery = useTasksQuery(tasksRange);
  const tasks = tasksQuery.data ?? [];
  const isLoading = tasksQuery.isFetching;

  const calendarDays = useCalendarDays(yearsInRange);

  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const didDragRef = useRef(false);

  const { handleResizeStart, resizePreview } = useTaskResize({ didDragRef });
  const { handleTaskDragStart, handleRowDragOver, handleRowDrop } = useTaskDragMove({ dateFromX });
  const drag = useDragToCreate({ dateFromX, gridRef, didDragRef });

  const [editTask, setEditTask] = useState<Task | null>(null);
  const [createData, setCreateData] = useState<{ employee_id: string; start_date: string; end_date: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Scroll to today on first mount.
  useEffect(() => {
    const container = scrollRef.current;
    if (container) scrollToToday(container);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep scroll position when days are prepended.
  useLayoutEffect(() => {
    const container = scrollRef.current;
    if (!container || pendingScrollAdjust.current === 0) return;
    container.scrollLeft += pendingScrollAdjust.current;
    pendingScrollAdjust.current = 0;
  }, [days, pendingScrollAdjust]);

  // Infinite scroll: expand range when approaching either edge.
  const isExpandingRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (!scrollRef.current || isExpandingRef.current) return;
        const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
        if (scrollLeft < PRELOAD_THRESHOLD) {
          isExpandingRef.current = true;
          expandLeft(EXPAND_DAYS);
          // useTasksQuery rebinds to the new range key automatically.
          setTimeout(() => { isExpandingRef.current = false; }, 0);
        } else if (scrollLeft > scrollWidth - clientWidth - PRELOAD_THRESHOLD) {
          isExpandingRef.current = true;
          expandRight(EXPAND_DAYS);
          setTimeout(() => { isExpandingRef.current = false; }, 0);
        }
      });
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [expandLeft, expandRight]);

  const handleTaskClick = useCallback((task: Task) => {
    if (didDragRef.current) { didDragRef.current = false; return; }
    setEditTask(task);
    setModalOpen(true);
  }, []);

  const handleRowClick = useCallback((e: React.MouseEvent, employee: typeof employees[number]) => {
    if ((e.target as HTMLElement).closest('[data-task]')) return;
    if (didDragRef.current) { didDragRef.current = false; return; }
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const date = dateFromX(x);
    setCreateData({
      employee_id: employee.id,
      start_date: date.format('YYYY-MM-DD'),
      end_date: date.format('YYYY-MM-DD'),
    });
    setEditTask(null);
    setModalOpen(true);
  }, [dateFromX]);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setEditTask(null);
    setCreateData(null);
  }, []);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} sx={{ py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Button startIcon={<Today />} size="small" onClick={() => scrollRef.current && scrollToToday(scrollRef.current)}>Сегодня</Button>
        <Typography variant="body2" color="text.secondary">
          {rangeStart.format('D MMM YYYY')} — {rangeEnd.format('D MMM YYYY')}
        </Typography>
        {isLoading && <Typography variant="caption" color="text.secondary">загрузка...</Typography>}
      </Stack>

      <Box ref={scrollRef} sx={{ flexGrow: 1, overflow: 'auto', position: 'relative' }}>
        <Box ref={gridRef} sx={{ position: 'relative', isolation: 'isolate', minWidth: EMPLOYEE_COL_WIDTH + days.length * DAY_WIDTH }}>
          {/* Подсветка колонок (праздники / выходные). zIndex: -1 + isolation: isolate
              на родителе — слой уходит за границы ячеек, но остаётся в собственном
              stacking context. */}
          <Box sx={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: EMPLOYEE_COL_WIDTH,
            width: days.length * DAY_WIDTH,
            pointerEvents: 'none',
            zIndex: -1,
          }}>
            {days.map((day, i) => {
              const bg = computeDayBg(day, calendarDays);
              if (!bg) return null;
              return (
                <Box
                  key={day.format('YYYY-MM-DD')}
                  sx={{
                    position: 'absolute',
                    left: i * DAY_WIDTH,
                    top: 0,
                    bottom: 0,
                    width: DAY_WIDTH,
                    bgcolor: bg,
                  }}
                />
              );
            })}
          </Box>

          <TimelineHeader days={days} calendarDays={calendarDays} />

          <Box sx={{
            position: 'absolute',
            left: EMPLOYEE_COL_WIDTH + todayOffset,
            top: 0,
            bottom: 0,
            width: 2,
            bgcolor: 'error.main',
            zIndex: 1,
            pointerEvents: 'none',
          }} />

          {employees.length === 0 ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
              <Typography color="text.secondary">
                Добавьте сотрудников через панель "Сотрудники" в меню
              </Typography>
            </Box>
          ) : (
            employees.map((emp) => (
              <EmployeeRow
                key={emp.id}
                employee={emp}
                tasks={tasks.filter((t) => t.employee_id === emp.id)}
                totalDays={days.length}
                getTaskPosition={getTaskPosition}
                resizePreview={resizePreview}
                onTaskClick={handleTaskClick}
                onTaskDragStart={handleTaskDragStart}
                onTaskResizeStart={handleResizeStart}
                onRowClick={handleRowClick}
                onRowDragOver={handleRowDragOver}
                onRowDrop={handleRowDrop}
                onCreateDragStart={drag.handleCreateDragStart}
              />
            ))
          )}

          {portfolios.length > 0 && (
            <>
              <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
                <Box sx={{
                  width: EMPLOYEE_COL_WIDTH, minWidth: EMPLOYEE_COL_WIDTH,
                  borderRight: '1px solid', borderColor: 'divider',
                  display: 'flex', alignItems: 'center', px: 1,
                  position: 'sticky', left: 0, zIndex: 2, bgcolor: 'action.hover',
                }}>
                  <Typography variant="subtitle2" fontWeight={600} color="text.secondary">
                    Портфолио
                  </Typography>
                </Box>
                <Box sx={{ width: days.length * DAY_WIDTH }} />
              </Box>
              {portfolios.map((p) => (
                <PortfolioRow
                  key={p.id}
                  portfolio={p}
                  jiraBaseUrl={jiraBaseUrl}
                  dayWidth={DAY_WIDTH}
                  employeeColWidth={EMPLOYEE_COL_WIDTH}
                  totalDays={days.length}
                  getTaskPosition={getTaskPosition}
                />
              ))}
            </>
          )}

          {drag.createDrag && (
            <Box sx={{
              position: 'absolute',
              left: EMPLOYEE_COL_WIDTH + Math.min(drag.createDrag.startX, drag.createDrag.currentX),
              width: Math.abs(drag.createDrag.currentX - drag.createDrag.startX),
              top: 0,
              bottom: 0,
              bgcolor: 'primary.main',
              opacity: 0.15,
              pointerEvents: 'none',
              zIndex: 4,
            }} />
          )}

          {drag.quickCreate && (
            <QuickCreateInput
              left={drag.quickCreate.left}
              topOffset={drag.quickCreate.topOffset}
              title={drag.quickTitle}
              onChange={drag.setQuickTitle}
              onSave={drag.handleQuickSave}
              onCancel={drag.cancelQuickCreate}
            />
          )}
        </Box>
      </Box>

      <TaskModal
        open={modalOpen}
        onClose={handleModalClose}
        task={editTask}
        createData={createData}
      />
    </Box>
  );
}
