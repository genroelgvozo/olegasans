import { useCallback, useState, type MutableRefObject, type RefObject } from 'react';
import type { Dayjs } from 'dayjs';
import { useCreateTaskMutation } from '../../../entities/task';
import type { Employee } from '../../../entities/employee';
import { DAY_WIDTH, EMPLOYEE_COL_WIDTH } from '../../../shared/config/timeline';

interface CreateDrag {
  employee: Employee;
  startX: number;
  currentX: number;
}

export interface QuickCreate {
  employee_id: string;
  start_date: string;
  end_date: string;
  left: number;
  width: number;
  topOffset: number;
}

interface Deps {
  dateFromX: (x: number) => Dayjs;
  gridRef: RefObject<HTMLDivElement | null>;
  didDragRef: MutableRefObject<boolean>;
}

export function useDragToCreate({ dateFromX, gridRef, didDragRef }: Deps) {
  const createMut = useCreateTaskMutation();
  const [createDrag, setCreateDrag] = useState<CreateDrag | null>(null);
  const [quickCreate, setQuickCreate] = useState<QuickCreate | null>(null);
  const [quickTitle, setQuickTitle] = useState('');

  const handleCreateDragStart = useCallback((e: React.MouseEvent, employee: Employee) => {
    if ((e.target as HTMLElement).closest('[data-task]')) return;
    e.preventDefault();
    const rowEl = e.currentTarget as HTMLElement;
    const rect = rowEl.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const gridTop = gridRef.current?.getBoundingClientRect().top ?? 0;
    const rowTop = rect.top - gridTop;
    setCreateDrag({ employee, startX, currentX: startX });

    const handleMouseMove = (ev: MouseEvent) => {
      const cx = ev.clientX - rect.left;
      setCreateDrag((prev) => (prev ? { ...prev, currentX: cx } : null));
    };

    const handleMouseUp = (ev: MouseEvent) => {
      const cx = ev.clientX - rect.left;
      setCreateDrag(null);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);

      const x1 = Math.min(startX, cx);
      const x2 = Math.max(startX, cx);
      if (x2 - x1 < DAY_WIDTH / 2) return;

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
  }, [dateFromX, gridRef, didDragRef]);

  const handleQuickSave = useCallback(async () => {
    if (!quickCreate || !quickTitle.trim()) return;
    await createMut.mutateAsync({
      title: quickTitle.trim(),
      employee_id: quickCreate.employee_id,
      start_date: quickCreate.start_date,
      end_date: quickCreate.end_date,
    });
    setQuickCreate(null);
    setQuickTitle('');
  }, [quickCreate, quickTitle, createMut]);

  const cancelQuickCreate = useCallback(() => {
    setQuickCreate(null);
    setQuickTitle('');
  }, []);

  return {
    createDrag,
    quickCreate,
    quickTitle,
    setQuickTitle,
    handleCreateDragStart,
    handleQuickSave,
    cancelQuickCreate,
  };
}
