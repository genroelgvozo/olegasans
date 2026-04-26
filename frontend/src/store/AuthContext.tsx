import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from '../shared/api/client';
import {
  useCurrentUser,
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
  userKeys,
} from '../entities/user';

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { data, isLoading } = useCurrentUser();
  const loginMut = useLoginMutation();
  const registerMut = useRegisterMutation();
  const logoutMut = useLogoutMutation();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      qc.setQueryData(userKeys.current, null);
    });
    return () => setUnauthorizedHandler(null);
  }, [qc]);

  const value = useMemo<AuthState>(
    () => ({
      isAuthenticated: !!data,
      isLoading,
      login: async (email, password) => {
        await loginMut.mutateAsync({ email, password });
      },
      register: async (email, password) => {
        await registerMut.mutateAsync({ email, password });
      },
      logout: () => {
        logoutMut.mutate();
      },
    }),
    [data, isLoading, loginMut, registerMut, logoutMut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
