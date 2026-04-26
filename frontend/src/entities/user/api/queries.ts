import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from './authApi';
import type { UserResponse } from '../lib/types';

export const userKeys = {
  all: ['user'] as const,
  current: ['user', 'current'] as const,
};

interface Credentials {
  email: string;
  password: string;
}

export function useCurrentUser() {
  return useQuery<UserResponse | null>({
    queryKey: userKeys.current,
    queryFn: () => authApi.me().catch(() => null),
    staleTime: 60_000,
    retry: false,
  });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: Credentials) => authApi.login(email, password),
    onSuccess: (data) => {
      qc.setQueryData(userKeys.current, data);
    },
  });
}

export function useRegisterMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: Credentials) => authApi.register(email, password),
    onSuccess: (data) => {
      qc.setQueryData(userKeys.current, data);
    },
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      qc.setQueryData(userKeys.current, null);
    },
  });
}
