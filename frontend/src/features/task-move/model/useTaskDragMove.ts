import { useCallback, useRef } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import { useMoveTaskMutation, type Task } from '../../../entities/task';
import type { Employee } from '../../../entities/employee';

interface Deps {
  dateFromX: (x: number) => Dayjs;
}

export function useTaskDragMove({ dateFromX }: Deps) {
  const moveMut = useMoveTaskMutation();
  const dragTaskRef = useRef<Task | null>(null);
  const dragOffsetRef = useRef<number>(0);

  const handleTaskDragStart = useCallback((e: React.DragEvent, task: Task) => {
    dragTaskRef.current = task;
    const taskEl = (e.target as HTMLElement).closest('[data-task]');
    dragOffsetRef.current = taskEl
      ? e.clientX - taskEl.getBoundingClientRect().left
      : 0;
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
    moveMut.mutate({
      id: task.id,
      data: {
        employee_id: employee.id,
        start_date: dropDate.format('YYYY-MM-DD'),
        end_date: dropDate.add(duration, 'day').format('YYYY-MM-DD'),
      },
    });
    dragTaskRef.current = null;
    dragOffsetRef.current = 0;
  }, [dateFromX, moveMut]);

  return { handleTaskDragStart, handleRowDragOver, handleRowDrop };
}
