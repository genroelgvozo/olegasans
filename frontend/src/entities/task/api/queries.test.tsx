import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import {
  taskKeys,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useMoveTaskMutation,
  useTasksQuery,
  useUpdateTaskMutation,
} from './queries';

vi.mock('./tasksApi', () => ({
  tasksApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    move: vi.fn(),
    delete: vi.fn(),
  },
}));

import { tasksApi } from './tasksApi';

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

const sampleTask = {
  id: 't1', title: 'X', employee_id: 'e1',
  start_date: '2026-01-01', end_date: '2026-01-02',
  tags: [], portfolio: null, created_at: '2026-01-01',
};

describe('task queries', () => {
  beforeEach(() => vi.clearAllMocks());

  it('useTasksQuery с диапазоном вызывает list с двумя датами', async () => {
    vi.mocked(tasksApi.list).mockResolvedValue([sampleTask]);
    const { wrapper } = makeWrapper();
    const { result } = renderHook(
      () => useTasksQuery({ start: '2026-01-01', end: '2026-01-31' }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(tasksApi.list).toHaveBeenCalledWith('2026-01-01', '2026-01-31');
  });

  it('queryKey включает диапазон — разные диапазоны = разные ключи', () => {
    const a = taskKeys.list({ start: '2026-01-01', end: '2026-01-15' });
    const b = taskKeys.list({ start: '2026-01-10', end: '2026-01-25' });
    expect(a).not.toEqual(b);
  });

  it('все мутации инвалидируют ["tasks"]', async () => {
    vi.mocked(tasksApi.create).mockResolvedValue(sampleTask);
    vi.mocked(tasksApi.update).mockResolvedValue(sampleTask);
    vi.mocked(tasksApi.move).mockResolvedValue(sampleTask);
    vi.mocked(tasksApi.delete).mockResolvedValue(undefined);

    for (const useMut of [
      useCreateTaskMutation, useUpdateTaskMutation, useMoveTaskMutation, useDeleteTaskMutation,
    ]) {
      const { client, wrapper } = makeWrapper();
      const key = taskKeys.list({ start: '2026-01-01', end: '2026-01-31' });
      client.setQueryData(key, [sampleTask]);
      const { result } = renderHook(() => useMut(), { wrapper });
      // @ts-expect-error mutations have different argument shapes; call with any payload
      await result.current.mutateAsync(useMut === useCreateTaskMutation
        ? { title: 'X', employee_id: 'e1', start_date: '2026-01-01', end_date: '2026-01-02' }
        : useMut === useDeleteTaskMutation
          ? 't1'
          : { id: 't1', data: {} },
      );
      expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    }
  });
});
