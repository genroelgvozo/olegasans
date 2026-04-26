import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import {
  employeeKeys,
  useCreateEmployeeMutation,
  useDeleteEmployeeMutation,
  useEmployeesQuery,
} from './queries';

vi.mock('./employeesApi', () => ({
  employeesApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { employeesApi } from './employeesApi';

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

describe('employee queries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('useEmployeesQuery загружает список', async () => {
    vi.mocked(employeesApi.list).mockResolvedValue([
      { id: '1', name: 'Иван', position: null, color: '#000', created_at: '2026-01-01' },
    ]);
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useEmployeesQuery(), { wrapper });
    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(result.current.data?.[0].name).toBe('Иван');
  });

  it('useEmployeesQuery не запрашивает при enabled=false', () => {
    const { wrapper } = makeWrapper();
    renderHook(() => useEmployeesQuery({ enabled: false }), { wrapper });
    expect(employeesApi.list).not.toHaveBeenCalled();
  });

  it("useCreateEmployeeMutation инвалидирует ['employees']", async () => {
    vi.mocked(employeesApi.create).mockResolvedValue({
      id: '2', name: 'X', position: null, color: '#fff', created_at: '2026-01-01',
    });
    const { client, wrapper } = makeWrapper();
    client.setQueryData(employeeKeys.list(), []);
    const { result } = renderHook(() => useCreateEmployeeMutation(), { wrapper });
    await result.current.mutateAsync({ name: 'X' });
    expect(client.getQueryState(employeeKeys.list())?.isInvalidated).toBe(true);
  });

  it("useDeleteEmployeeMutation инвалидирует ['employees'] и ['tasks']", async () => {
    vi.mocked(employeesApi.delete).mockResolvedValue(undefined);
    const { client, wrapper } = makeWrapper();
    client.setQueryData(employeeKeys.list(), [
      { id: '1', name: 'X', position: null, color: '#000', created_at: '2026-01-01' },
    ]);
    client.setQueryData(['tasks', 'list'], []);
    const { result } = renderHook(() => useDeleteEmployeeMutation(), { wrapper });
    await result.current.mutateAsync('1');
    expect(client.getQueryState(employeeKeys.list())?.isInvalidated).toBe(true);
    expect(client.getQueryState(['tasks', 'list'])?.isInvalidated).toBe(true);
  });
});
