import { useState } from 'react';
import {
  Drawer, Box, Typography, Stack, Chip, TextField, Button,
} from '@mui/material';
import { Delete, Add } from '@mui/icons-material';
import { useData } from '../store/DataContext';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function TagPanel({ open, onClose }: Props) {
  const { tags, addTag, updateTag, deleteTag } = useData();
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#9c27b0');

  const resetForm = () => {
    setName('');
    setColor('#9c27b0');
    setAdding(false);
    setEditId(null);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    if (editId) {
      await updateTag(editId, { name, color });
    } else {
      await addTag({ name, color });
    }
    resetForm();
  };

  const startEdit = (tag: typeof tags[0]) => {
    setEditId(tag.id);
    setName(tag.name);
    setColor(tag.color);
    setAdding(true);
  };

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 320, p: 2 }}>
        <Typography variant="h6" gutterBottom>Теги</Typography>
        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
          {tags.map((tag) => (
            <Chip
              key={tag.id}
              label={tag.name}
              sx={{ bgcolor: tag.color, color: '#fff' }}
              onDelete={() => deleteTag(tag.id).catch(() => alert('Ошибка удаления тега'))}
              deleteIcon={<Delete sx={{ color: 'rgba(255,255,255,0.7) !important' }} fontSize="small" />}
              onClick={() => startEdit(tag)}
            />
          ))}
        </Stack>

        {adding ? (
          <Stack spacing={1.5}>
            <TextField label="Название" size="small" fullWidth value={name} onChange={(e) => setName(e.target.value)} />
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
          <Button startIcon={<Add />} onClick={() => setAdding(true)}>
            Добавить тег
          </Button>
        )}
      </Box>
    </Drawer>
  );
}
