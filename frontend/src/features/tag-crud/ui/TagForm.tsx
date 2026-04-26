import { useState, type FormEvent } from 'react';
import { Button, Stack, TextField, Typography } from '@mui/material';
import {
  useCreateTagMutation,
  useUpdateTagMutation,
  type Tag,
} from '../../../entities/tag';

interface Props {
  editing: Tag | null;
  onDone: () => void;
}

export default function TagForm({ editing, onDone }: Props) {
  const [name, setName] = useState(editing?.name ?? '');
  const [color, setColor] = useState(editing?.color ?? '#9c27b0');

  const createMut = useCreateTagMutation();
  const updateMut = useUpdateTagMutation();
  const isPending = createMut.isPending || updateMut.isPending;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const data = { name: trimmed, color };
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, data });
    } else {
      await createMut.mutateAsync(data);
    }
    onDone();
  };

  return (
    <Stack component="form" spacing={1.5} onSubmit={handleSubmit}>
      <TextField
        label="Название"
        size="small"
        fullWidth
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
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
