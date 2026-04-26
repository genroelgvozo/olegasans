import { Button, Paper, TextField } from '@mui/material';

interface Props {
  left: number;
  topOffset: number;
  title: string;
  onChange: (s: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export default function QuickCreateInput({ left, topOffset, title, onChange, onSave, onCancel }: Props) {
  return (
    <Paper
      elevation={4}
      sx={{
        position: 'absolute',
        left,
        top: topOffset + 60,
        zIndex: 10,
        p: 1,
        display: 'flex',
        gap: 1,
        alignItems: 'center',
      }}
    >
      <TextField
        autoFocus
        size="small"
        placeholder="Название задачи"
        value={title}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSave();
          if (e.key === 'Escape') onCancel();
        }}
        sx={{ width: 200 }}
      />
      <Button size="small" variant="contained" onClick={onSave}>OK</Button>
      <Button size="small" onClick={onCancel}>X</Button>
    </Paper>
  );
}
