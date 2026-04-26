import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import { useCurrentUser, useLoginMutation, useLogoutMutation, userKeys } from './queries';

vi.mock('./authApi', () => ({
  authApi: {
    me: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    refresh: vi.fn(),
  },
}));

import { authApi } from './authApi';

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

describe('user queries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('useCurrentUser возвращает данные пользователя при успехе', async () => {
    vi.mocked(authApi.me).mockResolvedValue({ email: 'a@b.c' });
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCurrentUser(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ email: 'a@b.c' }));
  });

  it('useCurrentUser возвращает null при 401 (api отбрасывается)', async () => {
    vi.mocked(authApi.me).mockRejectedValue(new Error('401'));
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCurrentUser(), { wrapper });
    await waitFor(() => expect(result.current.isFetched).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it('useLoginMutation кладёт пользователя в cache после успеха', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ email: 'l@b.c' });
    const { client, wrapper } = makeWrapper();
    const { result } = renderHook(() => useLoginMutation(), { wrapper });
    await result.current.mutateAsync({ email: 'l@b.c', password: 'pw' });
    expect(client.getQueryData(userKeys.current)).toEqual({ email: 'l@b.c' });
  });

  it('useLogoutMutation очищает пользователя в cache', async () => {
    vi.mocked(authApi.logout).mockResolvedValue(undefined);
    const { client, wrapper } = makeWrapper();
    client.setQueryData(userKeys.current, { email: 'x@y.z' });
    const { result } = renderHook(() => useLogoutMutation(), { wrapper });
    await result.current.mutateAsync();
    expect(client.getQueryData(userKeys.current)).toBeNull();
  });
});
