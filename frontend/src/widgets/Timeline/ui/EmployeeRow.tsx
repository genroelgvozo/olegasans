import { Avatar, Box, Typography } from '@mui/material';
import { TaskBlock, type Task } from '../../../entities/task';
import type { Employee } from '../../../entities/employee';
import type { ResizePreview } from '../../../features/task-resize';
import { DAY_WIDTH, EMPLOYEE_COL_WIDTH } from '../../../shared/config/timeline';

interface Props {
  employee: Employee;
  tasks: Task[];
  totalDays: number;
  getTaskPosition: (start: string, end: string) => { left: number; width: number };
  resizePreview: ResizePreview | null;
  onTaskClick: (task: Task) => void;
  onTaskDragStart: (e: React.DragEvent, task: Task) => void;
  onTaskResizeStart: (e: React.MouseEvent, task: Task) => void;
  onRowClick: (e: React.MouseEvent, employee: Employee) => void;
  onRowDragOver: (e: React.DragEvent) => void;
  onRowDrop: (e: React.DragEvent, employee: Employee) => void;
  onCreateDragStart: (e: React.MouseEvent, employee: Employee) => void;
}

export default function EmployeeRow({
  employee, tasks, totalDays,
  getTaskPosition, resizePreview, onTaskClick, onTaskDragStart, onTaskResizeStart,
  onRowClick, onRowDragOver, onRowDrop, onCreateDragStart,
}: Props) {
  return (
    <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider', minHeight: 56 }}>
      <Box sx={{
        width: EMPLOYEE_COL_WIDTH, minWidth: EMPLOYEE_COL_WIDTH,
        borderRight: '1px solid', borderColor: 'divider',
        display: 'flex', alignItems: 'center', px: 1, gap: 1,
        position: 'sticky', left: 0, zIndex: 2, bgcolor: 'background.paper',
      }}>
        <Avatar sx={{ bgcolor: employee.color, width: 28, height: 28, fontSize: 14 }}>
          {employee.name[0]}
        </Avatar>
        <Box>
          <Typography variant="body2" fontWeight={500} noWrap>{employee.name}</Typography>
          {employee.position && (
            <Typography variant="caption" color="text.secondary" noWrap>{employee.position}</Typography>
          )}
        </Box>
      </Box>
      <Box
        sx={{ position: 'relative', width: totalDays * DAY_WIDTH, minHeight: 56 }}
        onClick={(e) => onRowClick(e, employee)}
        onDragOver={onRowDragOver}
        onDrop={(e) => onRowDrop(e, employee)}
        onMouseDown={(e) => {
          if (e.button === 0 && (e.target as HTMLElement).closest('[data-task]') === null) {
            onCreateDragStart(e, employee);
          }
        }}
      >
        {Array.from({ length: totalDays }, (_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              left: i * DAY_WIDTH,
              top: 0,
              bottom: 0,
              width: DAY_WIDTH,
              borderRight: '1px solid',
              borderColor: 'divider',
            }}
          />
        ))}
        {tasks.map((task) => {
          const pos = getTaskPosition(task.start_date, task.end_date);
          if (pos.width <= 0) return null;
          const isResizing = resizePreview?.taskId === task.id;
          const adjustedWidth = isResizing
            ? pos.width + resizePreview.daysDiff * DAY_WIDTH
            : pos.width;
          return (
            <Box key={task.id} data-task>
              <TaskBlock
                task={task}
                left={pos.left}
                width={Math.max(adjustedWidth, DAY_WIDTH / 2)}
                onClick={onTaskClick}
                onDragStart={onTaskDragStart}
                onResizeStart={onTaskResizeStart}
              />
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
