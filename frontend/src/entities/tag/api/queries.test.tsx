import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import { tagKeys, useDeleteTagMutation, useTagsQuery, useUpdateTagMutation } from './queries';

vi.mock('./tagsApi', () => ({
  tagsApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { tagsApi } from './tagsApi';

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

describe('tag queries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('useTagsQuery загружает список', async () => {
    vi.mocked(tagsApi.list).mockResolvedValue([{ id: '1', name: 'go', color: '#0f0' }]);
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useTagsQuery(), { wrapper });
    await waitFor(() => expect(result.current.data).toHaveLength(1));
  });

  it("useUpdateTagMutation инвалидирует ['tags'] и ['tasks']", async () => {
    vi.mocked(tagsApi.update).mockResolvedValue({ id: '1', name: 'go', color: '#fff' });
    const { client, wrapper } = makeWrapper();
    client.setQueryData(tagKeys.list(), [{ id: '1', name: 'go', color: '#000' }]);
    client.setQueryData(['tasks', 'list'], []);
    const { result } = renderHook(() => useUpdateTagMutation(), { wrapper });
    await result.current.mutateAsync({ id: '1', data: { color: '#fff' } });
    expect(client.getQueryState(tagKeys.list())?.isInvalidated).toBe(true);
    expect(client.getQueryState(['tasks', 'list'])?.isInvalidated).toBe(true);
  });

  it('useDeleteTagMutation инвалидирует кеш', async () => {
    vi.mocked(tagsApi.delete).mockResolvedValue(undefined);
    const { client, wrapper } = makeWrapper();
    client.setQueryData(tagKeys.list(), [{ id: '1', name: 'go', color: '#000' }]);
    const { result } = renderHook(() => useDeleteTagMutation(), { wrapper });
    await result.current.mutateAsync('1');
    expect(client.getQueryState(tagKeys.list())?.isInvalidated).toBe(true);
  });
});
