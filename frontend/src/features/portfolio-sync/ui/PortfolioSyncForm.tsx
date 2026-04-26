import { useState, type KeyboardEvent } from 'react';
import { CircularProgress, IconButton, TextField } from '@mui/material';
import { Delete, Sync } from '@mui/icons-material';
import {
  useClearPortfoliosMutation,
  usePortfoliosQuery,
  useSyncPortfoliosMutation,
} from '../../../entities/portfolio';

export default function PortfolioSyncForm() {
  const [teamName, setTeamName] = useState('');
  const portfoliosQuery = usePortfoliosQuery();
  const syncMut = useSyncPortfoliosMutation();
  const clearMut = useClearPortfoliosMutation();

  const trimmed = teamName.trim();
  const hasPortfolios = (portfoliosQuery.data?.length ?? 0) > 0;

  const handleSync = async () => {
    if (!trimmed || syncMut.isPending) return;
    try {
      await syncMut.mutateAsync(trimmed);
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      alert(typeof detail === 'string' ? detail : 'Ошибка синхронизации портфолио');
    }
  };

  const handleClear = async () => {
    try {
      await clearMut.mutateAsync();
    } catch {
      alert('Ошибка очистки портфолио');
    }
  };

  const handleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') handleSync();
  };

  return (
    <>
      <TextField
        size="small"
        placeholder="Delivery Team"
        value={teamName}
        onChange={(e) => setTeamName(e.target.value)}
        onKeyDown={handleKey}
        sx={{
          width: 180,
          '& .MuiInputBase-root': { bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', height: 32 },
          '& .MuiInputBase-input::placeholder': { color: 'rgba(255,255,255,0.6)' },
        }}
      />
      <IconButton
        color="inherit"
        size="small"
        onClick={handleSync}
        disabled={syncMut.isPending || !trimmed}
        sx={{ ml: 0.5 }}
        title="Загрузить портфолио"
      >
        {syncMut.isPending ? <CircularProgress size={18} color="inherit" /> : <Sync />}
      </IconButton>
      {hasPortfolios && (
        <IconButton
          color="inherit"
          size="small"
          onClick={handleClear}
          disabled={clearMut.isPending}
          title="Очистить портфолио"
        >
          <Delete fontSize="small" />
        </IconButton>
      )}
    </>
  );
}
