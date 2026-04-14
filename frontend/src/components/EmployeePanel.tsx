import { useState } from 'react';
import {
  Drawer, Box, Typography, List, ListItem, ListItemText, ListItemAvatar,
  Avatar, IconButton, TextField, Button, Stack,
} from '@mui/material';
import { Edit, Delete, Add } from '@mui/icons-material';
import { useData } from '../store/DataContext';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function EmployeePanel({ open, onClose }: Props) {
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useData();
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [color, setColor] = useState('#1976d2');

  const resetForm = () => {
    setName('');
    setPosition('');
    setColor('#1976d2');
    setAdding(false);
    setEditId(null);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    if (editId) {
      await updateEmployee(editId, { name, position: position || undefined, color });
    } else {
      await addEmployee({ name, position: position || undefined, color });
    }
    resetForm();
  };

  const startEdit = (emp: typeof employees[0]) => {
    setEditId(emp.id);
    setName(emp.name);
    setPosition(emp.position || '');
    setColor(emp.color);
    setAdding(true);
  };

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 360, p: 2 }}>
        <Typography variant="h6" gutterBottom>Сотрудники</Typography>
        <List>
          {employees.map((emp) => (
            <ListItem key={emp.id} secondaryAction={
              <Stack direction="row">
                <IconButton size="small" onClick={() => startEdit(emp)}><Edit fontSize="small" /></IconButton>
                <IconButton size="small" onClick={() => deleteEmployee(emp.id).catch(() => alert('Ошибка удаления сотрудника'))}><Delete fontSize="small" /></IconButton>
              </Stack>
            }>
              <ListItemAvatar>
                <Avatar sx={{ bgcolor: emp.color }}>{emp.name[0]}</Avatar>
              </ListItemAvatar>
              <ListItemText primary={emp.name} secondary={emp.position} />
            </ListItem>
          ))}
        </List>

        {adding ? (
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <TextField label="Имя" size="small" fullWidth value={name} onChange={(e) => setName(e.target.value)} />
            <TextField label="Должность" size="small" fullWidth value={position} onChange={(e) => setPosition(e.target.value)} />
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="body2">Цвет:</Typography>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" size="small" onClick={handleSave}>
                {editId ? 'Обновить' : 'Добавить'}
              </Button>
              <Button size="small" onClick={resetForm}>Отмена</Button>
            </Stack>
          </Stack>
        ) : (
          <Button startIcon={<Add />} onClick={() => setAdding(true)} sx={{ mt: 1 }}>
            Добавить сотрудника
          </Button>
        )}
      </Box>
    </Drawer>
  );
}
