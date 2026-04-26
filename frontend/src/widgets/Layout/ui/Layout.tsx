import { AppBar, Box, Button, Divider, Toolbar, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useLogoutMutation } from '../../../entities/user';
import { PortfolioSyncForm } from '../../../features/portfolio-sync';

interface LayoutProps {
  children: ReactNode;
  onOpenEmployees: () => void;
  onOpenTags: () => void;
}

export default function Layout({ children, onOpenEmployees, onOpenTags }: LayoutProps) {
  const logoutMut = useLogoutMutation();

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
          <PortfolioSyncForm />
          <Box sx={{ flexGrow: 1 }} />
          <Button color="inherit" onClick={() => logoutMut.mutate()} disabled={logoutMut.isPending}>
            Выйти
          </Button>
        </Toolbar>
      </AppBar>
      <Box sx={{ flexGrow: 1, overflow: 'hidden' }}>
        {children}
      </Box>
    </Box>
  );
}
