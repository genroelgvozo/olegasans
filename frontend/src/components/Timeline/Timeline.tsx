import { useEffect, useRef, useState, useCallback, useLayoutEffect, type MutableRefObject } from 'react';
import { Box, Button, Stack, Typography, TextField, Paper } from '@mui/material';
import { Today } from '@mui/icons-material';
import dayjs from 'dayjs';
import { useData } from '../../store/DataContext';
import TimelineHeader from './TimelineHeader';
import EmployeeRow from './EmployeeRow';
import PortfolioRow from './PortfolioRow';
import TaskModal from '../TaskModal';
import { computeDayBg } from './dayStyle';
import type { Task, Employee } from '../../types';
import type { Dayjs } from 'dayjs';

interface CreateDrag {
  employee: Employee;
  startX: number;
  currentX: number;
}

interface QuickCreate {
  employee_id: string;
  start_date: string;
  end_date: string;
  left: number;
  width: number;
  topOffset: number;
}

export interface TimelineProps {
  days: Dayjs[];
  yearsInRange: number[];
  rangeStart: Dayjs;
  rangeEnd: Dayjs;
  expandLeft: (numDays: number) => void;
  expandRight: (numDays: number) => void;
  scrollToToday: (container: HTMLElement) => void;
  getTaskPosition: (start: string, end: string) => { left: number; width: number };
  dateFromX: (x: number) => Dayjs;
  todayOffset: number;
  pendingScrollAdjust: React.MutableRefObject<number>;
  DAY_WIDTH: number;
  EMPLOYEE_COL_WIDTH: number;
  EXPAND_DAYS: number;
  PRELOAD_THRESHOLD: number;
}

export default function Timeline({ days, yearsInRange, rangeStart, rangeEnd, expandLeft, expandRight, scrollToToday, getTaskPosition, dateFromX, todayOffset, pendingScrollAdjust, DAY_WIDTH, EMPLOYEE_COL_WIDTH, EXPAND_DAYS, PRELOAD_THRESHOLD }: TimelineProps) {
  const { employees, tasks, portfolios, jiraBaseUrl, loadTasks, moveTask, addTask, isLoading, calendarDays, ensureCalendarYears } = useData();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [createData, setCreateData] = useState<{ employee_id: string; start_date: string; end_date: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Drag-to-create state
  const [createDrag, setCreateDrag] = useState<CreateDrag | null>(null);
  const [quickCreate, setQuickCreate] = useState<QuickCreate | null>(null);
  const didDragRef = useRef(false);
  const [quickTitle, setQuickTitle] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);

  // Resize state
  const resizeRef = useRef<{ task: Task; startX: number; originalEnd: string } | null>(null);
  const [resizePreview, setResizePreview] = useState<{ taskId: string; daysDiff: number } | null>(null);

  // Infinite scroll state
  const isExpandingRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  // Track window listeners for cleanup on unmount
  const listenersRef: MutableRefObject<Array<[string, EventListener]>> = useRef([]);
  useEffect(() => {
    return () => {
      for (const [event, handler] of listenersRef.current) {
        window.removeEventListener(event, handler);
      }
      listenersRef.current = [];
    };
  }, []);

  // Initial load + scroll to today
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    loadTasks(rangeStart.format('YYYY-MM-DD'), rangeEnd.format('YYYY-MM-DD'));
    scrollToToday(container);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Догрузка производственного календаря для текущего диапазона
  useEffect(() => {
    ensureCalendarYears(yearsInRange);
  }, [yearsInRange, ensureCalendarYears]);

  // Compensate scroll position when days are prepended (expandLeft)
  useLayoutEffect(() => {
    const container = scrollRef.current;
    if (!container || pendingScrollAdjust.current === 0) return;
    container.scrollLeft += pendingScrollAdjust.current;
    pendingScrollAdjust.current = 0;
  }, [days, pendingScrollAdjust]);

  // Scroll event handler — trigger expansion when approaching edges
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
          loadTasks(
            rangeStart.subtract(EXPAND_DAYS, 'day').format('YYYY-MM-DD'),
            rangeStart.format('YYYY-MM-DD')
          ).finally(() => { isExpandingRef.current = false; });
        } else if (scrollLeft > scrollWidth - clientWidth - PRELOAD_THRESHOLD) {
          isExpandingRef.current = true;
          expandRight(EXPAND_DAYS);
          loadTasks(
            rangeEnd.format('YYYY-MM-DD'),
            rangeEnd.add(EXPAND_DAYS, 'day').format('YYYY-MM-DD')
          ).finally(() => { isExpandingRef.current = false; });
        }
      });
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [rangeStart, rangeEnd, expandLeft, expandRight, loadTasks, PRELOAD_THRESHOLD, EXPAND_DAYS]);

  const handleTaskClick = useCallback((task: Task) => {
    if (didDragRef.current) { didDragRef.current = false; return; }
    setEditTask(task);
    setModalOpen(true);
  }, []);

  const handleRowClick = useCallback((e: React.MouseEvent, employee: Employee) => {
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

  // Task drag & drop (move)
  const dragTaskRef = useRef<Task | null>(null);
  const dragOffsetRef = useRef<number>(0);
  const handleTaskDragStart = useCallback((e: React.DragEvent, task: Task) => {
    dragTaskRef.current = task;
    const taskEl = (e.target as HTMLElement).closest('[data-task]');
    if (taskEl) {
      dragOffsetRef.current = e.clientX - taskEl.getBoundingClientRect().left;
    } else {
      dragOffsetRef.current = 0;
    }
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  }, []);

  const handleRowDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleRowDrop = useCallback((e: React.DragEvent, employee: Employee) => {
    e.preventDefault();
    const task = dragTaskRef.current;
    if (!task) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left - dragOffsetRef.current;
    const dropDate = dateFromX(x);
    const duration = dayjs(task.end_date).diff(dayjs(task.start_date), 'day');
    const newStart = dropDate.format('YYYY-MM-DD');
    const newEnd = dropDate.add(duration, 'day').format('YYYY-MM-DD');
    moveTask(task.id, { employee_id: employee.id, start_date: newStart, end_date: newEnd });
    dragTaskRef.current = null;
    dragOffsetRef.current = 0;
  }, [dateFromX, moveTask]);

  // Resize
  const handleResizeStart = useCallback((e: React.MouseEvent, task: Task) => {
    e.preventDefault();
    e.stopPropagation();
    resizeRef.current = { task, startX: e.clientX, originalEnd: task.end_date };

    const handleMouseMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return;
      const dx = ev.clientX - resizeRef.current.startX;
      const daysDiff = Math.round(dx / DAY_WIDTH);
      const newEnd = dayjs(resizeRef.current.originalEnd).add(daysDiff, 'day');
      if (newEnd.isBefore(dayjs(resizeRef.current.task.start_date))) return;
      setResizePreview({ taskId: resizeRef.current.task.id, daysDiff });
    };

    const handleMouseUp = (ev: MouseEvent) => {
      if (!resizeRef.current) return;
      const dx = ev.clientX - resizeRef.current.startX;
      const daysDiff = Math.round(dx / DAY_WIDTH);
      if (daysDiff !== 0) {
        const newEnd = dayjs(resizeRef.current.originalEnd).add(daysDiff, 'day');
        if (!newEnd.isBefore(dayjs(resizeRef.current.task.start_date))) {
          moveTask(resizeRef.current.task.id, { end_date: newEnd.format('YYYY-MM-DD') });
        }
      }
      resizeRef.current = null;
      setResizePreview(null);
      didDragRef.current = true;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      listenersRef.current = listenersRef.current.filter(([, h]) => h !== handleMouseMove && h !== handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    listenersRef.current.push(['mousemove', handleMouseMove as EventListener], ['mouseup', handleMouseUp as EventListener]);
  }, [DAY_WIDTH, moveTask]);

  // Drag-to-create on empty space
  const handleCreateDragStart = useCallback((e: React.MouseEvent, employee: Employee) => {
    if ((e.target as HTMLElement).closest('[data-task]')) return;
    e.preventDefault();
    const rowEl = e.currentTarget as HTMLElement;
    const rect = rowEl.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const gridTop = gridRef.current?.getBoundingClientRect().top || 0;
    const rowTop = rect.top - gridTop;
    setCreateDrag({ employee, startX, currentX: startX });

    const handleMouseMove = (ev: MouseEvent) => {
      const cx = ev.clientX - rect.left;
      setCreateDrag((prev) => prev ? { ...prev, currentX: cx } : null);
    };

    const handleMouseUp = (ev: MouseEvent) => {
      const cx = ev.clientX - rect.left;
      setCreateDrag(null);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      listenersRef.current = listenersRef.current.filter(([, h]) => h !== handleMouseMove && h !== handleMouseUp);

      const x1 = Math.min(startX, cx);
      const x2 = Math.max(startX, cx);
      if (x2 - x1 < DAY_WIDTH / 2) return; // Too small, ignore

      didDragRef.current = true;
      const sd = dateFromX(x1);
      const ed = dateFromX(x2);

      setQuickCreate({
        employee_id: employee.id,
        start_date: sd.format('YYYY-MM-DD'),
        end_date: ed.format('YYYY-MM-DD'),
        left: x1 + EMPLOYEE_COL_WIDTH,
        width: x2 - x1,
        topOffset: rowTop,
      });
      setQuickTitle('');
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    listenersRef.current.push(['mousemove', handleMouseMove as EventListener], ['mouseup', handleMouseUp as EventListener]);
  }, [DAY_WIDTH, EMPLOYEE_COL_WIDTH, dateFromX]);

  const handleQuickSave = useCallback(async () => {
    if (!quickCreate || !quickTitle.trim()) return;
    await addTask({
      title: quickTitle.trim(),
      employee_id: quickCreate.employee_id,
      start_date: quickCreate.start_date,
      end_date: quickCreate.end_date,
    });
    setQuickCreate(null);
    setQuickTitle('');
  }, [quickCreate, quickTitle, addTask]);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setEditTask(null);
    setCreateData(null);
  }, []);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Navigation */}
      <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} sx={{ py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Button startIcon={<Today />} size="small" onClick={() => scrollRef.current && scrollToToday(scrollRef.current)}>Сегодня</Button>
        <Typography variant="body2" color="text.secondary">
          {rangeStart.format('D MMM YYYY')} — {rangeEnd.format('D MMM YYYY')}
        </Typography>
        {isLoading && (
          <Typography variant="caption" color="text.secondary">загрузка...</Typography>
        )}
      </Stack>

      {/* Grid */}
      <Box ref={scrollRef} sx={{ flexGrow: 1, overflow: 'auto', position: 'relative' }}>
        <Box ref={gridRef} sx={{ position: 'relative', isolation: 'isolate', minWidth: EMPLOYEE_COL_WIDTH + days.length * DAY_WIDTH }}>
          {/* Подсветка колонок (праздники / выходные) под строками сотрудников и портфолио.
              zIndex: -1 + isolation: isolate на родителе — слой уходит за границы ячеек,
              но остаётся внутри собственного stacking context (не вылезает за пределы таймлайна). */}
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

          <TimelineHeader days={days} dayWidth={DAY_WIDTH} employeeColWidth={EMPLOYEE_COL_WIDTH} calendarDays={calendarDays} />

          {/* Today marker */}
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
                dayWidth={DAY_WIDTH}
                employeeColWidth={EMPLOYEE_COL_WIDTH}
                totalDays={days.length}
                getTaskPosition={getTaskPosition}
                resizePreview={resizePreview}
                onTaskClick={handleTaskClick}
                onTaskDragStart={handleTaskDragStart}
                onTaskResizeStart={handleResizeStart}
                onRowClick={handleRowClick}
                onRowDragOver={handleRowDragOver}
                onRowDrop={handleRowDrop}
                onCreateDragStart={handleCreateDragStart}
              />
            ))
          )}

          {/* Portfolio rows */}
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

          {/* Drag-to-create visual feedback */}
          {createDrag && (
            <Box sx={{
              position: 'absolute',
              left: EMPLOYEE_COL_WIDTH + Math.min(createDrag.startX, createDrag.currentX),
              width: Math.abs(createDrag.currentX - createDrag.startX),
              top: 0,
              bottom: 0,
              bgcolor: 'primary.main',
              opacity: 0.15,
              pointerEvents: 'none',
              zIndex: 4,
            }} />
          )}

          {/* Quick create input */}
          {quickCreate && (
            <Paper
              elevation={4}
              sx={{
                position: 'absolute',
                left: quickCreate.left,
                top: quickCreate.topOffset + 60,
                zIndex: 10,
                p: 1,
                display: 'flex',
                gap: 1,
                alignItems: 'center',
              }}
            >
              <TextField
                autoFocus
                size="small"
                placeholder="Название задачи"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleQuickSave();
                  if (e.key === 'Escape') setQuickCreate(null);
                }}
                sx={{ width: 200 }}
              />
              <Button size="small" variant="contained" onClick={handleQuickSave}>OK</Button>
              <Button size="small" onClick={() => setQuickCreate(null)}>X</Button>
            </Paper>
          )}
        </Box>
      </Box>

      {/* Task Modal */}
      <TaskModal
        open={modalOpen}
        onClose={handleModalClose}
        task={editTask}
        createData={createData}
      />
    </Box>
  );
}
