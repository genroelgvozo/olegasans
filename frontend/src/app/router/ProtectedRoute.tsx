import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useCurrentUser } from '../../entities/user';

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { data, isLoading } = useCurrentUser();
  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!data) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
