import { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, Autocomplete, Chip, MenuItem, Select,
  FormControl, InputLabel, Stack, IconButton, Box,
} from '@mui/material';
import { Delete } from '@mui/icons-material';
import { useData } from '../store/DataContext';
import type { Task } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  createData: { employee_id: string; start_date: string; end_date: string } | null;
}

export default function TaskModal({ open, onClose, task, createData }: Props) {
  const { employees, tags, portfolios, addTask, updateTask, deleteTask } = useData();
  const [title, setTitle] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [portfolioId, setPortfolioId] = useState<string | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setEmployeeId(task.employee_id);
      setStartDate(task.start_date);
      setEndDate(task.end_date);
      setSelectedTagIds(task.tags.map((t) => t.id));
      setPortfolioId(task.portfolio?.id || null);
    } else if (createData) {
      setTitle('');
      setEmployeeId(createData.employee_id);
      setStartDate(createData.start_date);
      setEndDate(createData.end_date);
      setSelectedTagIds([]);
      setPortfolioId(null);
    }
  }, [task, createData, open]);

  const handleSave = async () => {
    if (!title.trim() || !employeeId) return;
    if (task) {
      await updateTask(task.id, { title, employee_id: employeeId, start_date: startDate, end_date: endDate, tag_ids: selectedTagIds, portfolio_id: portfolioId });
    } else {
      await addTask({ title, employee_id: employeeId, start_date: startDate, end_date: endDate, tag_ids: selectedTagIds, portfolio_id: portfolioId });
    }
    onClose();
  };

  const handleDelete = async () => {
    if (task) {
      await deleteTask(task.id);
      onClose();
    }
  };

  const isEditing = !!task;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {isEditing ? 'Редактирование задачи' : 'Создание задачи'}
        {isEditing && (
          <IconButton color="error" onClick={handleDelete} size="small">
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
        <Button variant="contained" onClick={handleSave}>Сохранить</Button>
      </DialogActions>
    </Dialog>
  );
}
