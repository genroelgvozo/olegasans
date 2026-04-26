import { useCallback, useRef, useState, type MutableRefObject } from 'react';
import dayjs from 'dayjs';
import { useMoveTaskMutation, type Task } from '../../../entities/task';
import { DAY_WIDTH } from '../../../shared/config/timeline';

interface Deps {
  didDragRef: MutableRefObject<boolean>;
}

export interface ResizePreview {
  taskId: string;
  daysDiff: number;
}

export function useTaskResize({ didDragRef }: Deps) {
  const moveMut = useMoveTaskMutation();
  const resizeRef = useRef<{ task: Task; startX: number; originalEnd: string } | null>(null);
  const [resizePreview, setResizePreview] = useState<ResizePreview | null>(null);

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
          moveMut.mutate({
            id: resizeRef.current.task.id,
            data: { end_date: newEnd.format('YYYY-MM-DD') },
          });
        }
      }
      resizeRef.current = null;
      setResizePreview(null);
      didDragRef.current = true;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [moveMut, didDragRef]);

  return { handleResizeStart, resizePreview };
}
