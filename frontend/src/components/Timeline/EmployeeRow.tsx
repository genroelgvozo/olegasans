import { Box, Typography, Avatar } from '@mui/material';
import type { Employee, Task } from '../../types';
import TaskBlock from './TaskBlock';

interface Props {
  employee: Employee;
  tasks: Task[];
  dayWidth: number;
  employeeColWidth: number;
  totalDays: number;
  getTaskPosition: (start: string, end: string) => { left: number; width: number };
  resizePreview: { taskId: string; daysDiff: number } | null;
  onTaskClick: (task: Task) => void;
  onTaskDragStart: (e: React.DragEvent, task: Task) => void;
  onTaskResizeStart: (e: React.MouseEvent, task: Task) => void;
  onRowClick: (e: React.MouseEvent, employee: Employee) => void;
  onRowDragOver: (e: React.DragEvent) => void;
  onRowDrop: (e: React.DragEvent, employee: Employee) => void;
  onCreateDragStart: (e: React.MouseEvent, employee: Employee) => void;
}

export default function EmployeeRow({
  employee, tasks, dayWidth, employeeColWidth, totalDays,
  getTaskPosition, resizePreview, onTaskClick, onTaskDragStart, onTaskResizeStart,
  onRowClick, onRowDragOver, onRowDrop, onCreateDragStart,
}: Props) {
  return (
    <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider', minHeight: 56 }}>
      <Box sx={{
        width: employeeColWidth, minWidth: employeeColWidth,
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
        sx={{ position: 'relative', width: totalDays * dayWidth, minHeight: 56 }}
        onClick={(e) => onRowClick(e, employee)}
        onDragOver={onRowDragOver}
        onDrop={(e) => onRowDrop(e, employee)}
        onMouseDown={(e) => {
          if (e.button === 0 && (e.target as HTMLElement).closest('[data-task]') === null) {
            onCreateDragStart(e, employee);
          }
        }}
      >
        {/* Grid lines */}
        {Array.from({ length: totalDays }, (_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              left: i * dayWidth,
              top: 0,
              bottom: 0,
              width: dayWidth,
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
            ? pos.width + resizePreview.daysDiff * dayWidth
            : pos.width;
          return (
            <Box key={task.id} data-task>
              <TaskBlock
                task={task}
                left={pos.left}
                width={Math.max(adjustedWidth, dayWidth / 2)}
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
