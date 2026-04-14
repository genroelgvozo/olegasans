import { Paper, Typography, Chip, Box } from '@mui/material';
import type { Task } from '../../types';

interface Props {
  task: Task;
  left: number;
  width: number;
  onClick: (task: Task) => void;
  onDragStart: (e: React.DragEvent, task: Task) => void;
  onResizeStart: (e: React.MouseEvent, task: Task) => void;
}

export default function TaskBlock({ task, left, width, onClick, onDragStart, onResizeStart }: Props) {
  return (
    <Paper
      elevation={2}
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onClick={(e) => { e.stopPropagation(); onClick(task); }}
      sx={{
        position: 'absolute',
        left,
        top: 4,
        width,
        height: 'calc(100% - 8px)',
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        px: 1,
        py: 0.5,
        cursor: 'grab',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        '&:hover': { opacity: 0.9 },
        borderRadius: 1,
        userSelect: 'none',
        ...(task.portfolio && { borderLeft: `4px solid ${task.portfolio.color}` }),
      }}
    >
      <Typography variant="caption" fontWeight={600} noWrap>
        {task.title}
      </Typography>
      {task.tags.length > 0 && (
        <Box sx={{ display: 'flex', gap: 0.5, mt: 0.25, overflow: 'hidden' }}>
          {task.tags.map((tag) => (
            <Chip
              key={tag.id}
              label={tag.name}
              size="small"
              sx={{
                height: 16,
                fontSize: 9,
                bgcolor: tag.color,
                color: '#fff',
                '& .MuiChip-label': { px: 0.5 },
              }}
            />
          ))}
        </Box>
      )}
      {/* Resize handle */}
      <Box
        onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, task); }}
        sx={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: 8,
          cursor: 'ew-resize',
          '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' },
        }}
      />
    </Paper>
  );
}
