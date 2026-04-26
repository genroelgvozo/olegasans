import { useState, type FormEvent } from 'react';
import { Button, Stack, TextField, Typography } from '@mui/material';
import {
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  type Employee,
} from '../../../entities/employee';

interface Props {
  editing: Employee | null;
  onDone: () => void;
}

export default function EmployeeForm({ editing, onDone }: Props) {
  const [name, setName] = useState(editing?.name ?? '');
  const [position, setPosition] = useState(editing?.position ?? '');
  const [color, setColor] = useState(editing?.color ?? '#1976d2');

  const createMut = useCreateEmployeeMutation();
  const updateMut = useUpdateEmployeeMutation();
  const isPending = createMut.isPending || updateMut.isPending;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const data = { name: trimmed, position: position || undefined, color };
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, data });
    } else {
      await createMut.mutateAsync(data);
    }
    onDone();
  };

  return (
    <Stack component="form" spacing={1.5} sx={{ mt: 1 }} onSubmit={handleSubmit}>
      <TextField
        label="Имя"
        size="small"
        fullWidth
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Должность"
        size="small"
        fullWidth
        value={position}
        onChange={(e) => setPosition(e.target.value)}
      />
      <Stack direction="row" spacing={1} alignItems="center">
        <Typography variant="body2">Цвет:</Typography>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      </Stack>
      <Stack direction="row" spacing={1}>
        <Button type="submit" variant="contained" size="small" disabled={isPending || !name.trim()}>
          {editing ? 'Обновить' : 'Добавить'}
        </Button>
        <Button size="small" onClick={onDone} disabled={isPending}>
          Отмена
        </Button>
      </Stack>
    </Stack>
  );
}
