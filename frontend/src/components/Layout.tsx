import { useState } from 'react';
import { AppBar, Toolbar, Typography, Button, Box, TextField, IconButton, CircularProgress, Divider } from '@mui/material';
import { Sync, Delete } from '@mui/icons-material';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
  onOpenEmployees: () => void;
  onOpenTags: () => void;
}

export default function Layout({ children, onOpenEmployees, onOpenTags }: LayoutProps) {
  const { logout } = useAuth();
  const { portfolios, syncPortfolios, clearPortfolios } = useData();
  const [teamName, setTeamName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSync = async () => {
    if (!teamName.trim()) return;
    setLoading(true);
    try {
      await syncPortfolios(teamName.trim());
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ fontWeight: 600, mr: 2 }}>
            OlegAsana
          </Typography>
          <Button color="inherit" onClick={onOpenEmployees}>Сотрудники</Button>
          <Button color="inherit" onClick={onOpenTags}>Теги</Button>
          <Divider orientation="vertical" flexItem sx={{ mx: 1, borderColor: 'rgba(255,255,255,0.3)' }} />
          <TextField
            size="small"
            placeholder="Delivery Team"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSync(); }}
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
            disabled={loading || !teamName.trim()}
            sx={{ ml: 0.5 }}
            title="Загрузить портфолио"
          >
            {loading ? <CircularProgress size={18} color="inherit" /> : <Sync />}
          </IconButton>
          {portfolios.length > 0 && (
            <IconButton color="inherit" size="small" onClick={() => clearPortfolios().catch(() => alert('Ошибка очистки портфолио'))} title="Очистить портфолио">
              <Delete fontSize="small" />
            </IconButton>
          )}
          <Box sx={{ flexGrow: 1 }} />
          <Button color="inherit" onClick={logout}>Выйти</Button>
        </Toolbar>
      </AppBar>
      <Box sx={{ flexGrow: 1, overflow: 'hidden' }}>
        {children}
      </Box>
    </Box>
  );
}
