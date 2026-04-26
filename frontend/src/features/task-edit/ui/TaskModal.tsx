import { useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from '@mui/material';
import { Delete } from '@mui/icons-material';
import { useEmployeesQuery } from '../../../entities/employee';
import { useTagsQuery } from '../../../entities/tag';
import { usePortfoliosQuery } from '../../../entities/portfolio';
import {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useUpdateTaskMutation,
  type Task,
} from '../../../entities/task';

interface CreateDraft {
  employee_id: string;
  start_date: string;
  end_date: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  createData: CreateDraft | null;
}

export default function TaskModal({ open, onClose, task, createData }: Props) {
  // Re-mount при переключении задачи — state initializers перечитают props.
  const editorKey = task?.id ?? (createData ? `new:${createData.employee_id}:${createData.start_date}` : 'closed');
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      {open && (
        <TaskEditor key={editorKey} task={task} createData={createData} onClose={onClose} />
      )}
    </Dialog>
  );
}

interface EditorProps {
  task: Task | null;
  createData: CreateDraft | null;
  onClose: () => void;
}

function TaskEditor({ task, createData, onClose }: EditorProps) {
  const { data: employees = [] } = useEmployeesQuery();
  const { data: tags = [] } = useTagsQuery();
  const { data: portfolios = [] } = usePortfoliosQuery();
  const createMut = useCreateTaskMutation();
  const updateMut = useUpdateTaskMutation();
  const deleteMut = useDeleteTaskMutation();

  const [title, setTitle] = useState(task?.title ?? '');
  const [employeeId, setEmployeeId] = useState(task?.employee_id ?? createData?.employee_id ?? '');
  const [startDate, setStartDate] = useState(task?.start_date ?? createData?.start_date ?? '');
  const [endDate, setEndDate] = useState(task?.end_date ?? createData?.end_date ?? '');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(task?.tags.map((t) => t.id) ?? []);
  const [portfolioId, setPortfolioId] = useState<string | null>(task?.portfolio?.id ?? null);

  const isEditing = !!task;
  const isPending = createMut.isPending || updateMut.isPending || deleteMut.isPending;

  const handleSave = async () => {
    if (!title.trim() || !employeeId) return;
    const payload = {
      title,
      employee_id: employeeId,
      start_date: startDate,
      end_date: endDate,
      tag_ids: selectedTagIds,
      portfolio_id: portfolioId,
    };
    if (task) {
      await updateMut.mutateAsync({ id: task.id, data: payload });
    } else {
      await createMut.mutateAsync(payload);
    }
    onClose();
  };

  const handleDelete = async () => {
    if (!task) return;
    await deleteMut.mutateAsync(task.id);
    onClose();
  };

  return (
    <>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {isEditing ? 'Редактирование задачи' : 'Создание задачи'}
        {isEditing && (
          <IconButton color="error" onClick={handleDelete} size="small" disabled={isPending}>
            <Delete />
          </IconButton>
        )}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField label="Название" fullWidth value={title} onChange={(e) => setTitle(e.target.value)} />
          <FormControl fullWidth>
            <InputLabel>Сотрудник</InputLabel>
            <Select value={employeeId} label="Сотрудник" onChange={(e) => setEmployeeId(e.target.value)}>
              {employees.map((emp) => (
                <MenuItem key={emp.id} value={emp.id}>{emp.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Stack direction="row" spacing={2}>
            <TextField label="Начало" type="date" fullWidth value={startDate} onChange={(e) => setStartDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField label="Конец" type="date" fullWidth value={endDate} onChange={(e) => setEndDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          </Stack>
          <Autocomplete
            multiple
            options={tags}
            getOptionLabel={(t) => t.name}
            value={tags.filter((t) => selectedTagIds.includes(t.id))}
            onChange={(_, value) => setSelectedTagIds(value.map((t) => t.id))}
            renderTags={(value, getTagProps) =>
              value.map((tag, index) => (
                <Chip {...getTagProps({ index })} key={tag.id} label={tag.name} size="small" sx={{ bgcolor: tag.color, color: '#fff' }} />
              ))
            }
            renderInput={(params) => <TextField {...params} label="Теги" />}
          />
          {portfolios.length > 0 && (
            <FormControl fullWidth>
              <InputLabel>Портфолио</InputLabel>
              <Select
                value={portfolioId || ''}
                label="Портфолио"
                onChange={(e) => setPortfolioId(e.target.value || null)}
              >
                <MenuItem value="">
                  <em>Без портфолио</em>
                </MenuItem>
                {portfolios.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: p.color }} />
                      {p.jira_key} — {p.summary}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Отмена</Button>
        <Button variant="contained" onClick={handleSave} disabled={isPending}>Сохранить</Button>
      </DialogActions>
    </>
  );
}
