import { useState } from 'react';
import { Box, Button, Chip, Drawer, Stack, Typography } from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import {
  useDeleteTagMutation,
  useTagsQuery,
  type Tag,
} from '../../../entities/tag';
import { TagForm } from '../../../features/tag-crud';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function TagPanel({ open, onClose }: Props) {
  const { data: tags = [] } = useTagsQuery();
  const deleteMut = useDeleteTagMutation();
  const [editing, setEditing] = useState<Tag | null>(null);
  const [adding, setAdding] = useState(false);

  const closeForm = () => {
    setEditing(null);
    setAdding(false);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMut.mutateAsync(id);
    } catch {
      alert('Ошибка удаления тега');
    }
  };

  const showForm = adding || editing !== null;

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
              onDelete={() => handleDelete(tag.id)}
              deleteIcon={
                <Delete sx={{ color: 'rgba(255,255,255,0.7) !important' }} fontSize="small" />
              }
              onClick={() => { setEditing(tag); setAdding(false); }}
            />
          ))}
        </Stack>

        {showForm ? (
          <TagForm key={editing?.id ?? 'new'} editing={editing} onDone={closeForm} />
        ) : (
          <Button startIcon={<Add />} onClick={() => setAdding(true)}>
            Добавить тег
          </Button>
        )}
      </Box>
    </Drawer>
  );
}
