import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import {
  portfolioKeys,
  useClearPortfoliosMutation,
  usePortfoliosQuery,
  useSyncPortfoliosMutation,
} from './queries';

vi.mock('./portfoliosApi', () => ({
  portfoliosApi: {
    list: vi.fn(),
    sync: vi.fn(),
    clear: vi.fn(),
    jiraStatus: vi.fn(),
  },
}));

import { portfoliosApi } from './portfoliosApi';

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

describe('portfolio queries', () => {
  beforeEach(() => vi.clearAllMocks());

  it('usePortfoliosQuery загружает список', async () => {
    vi.mocked(portfoliosApi.list).mockResolvedValue([
      {
        id: '1', jira_key: 'P-1', summary: 's', status: 'todo', color: '#000',
        start_date: null, end_date: null, team_name: 't', fetched_at: '2026-01-01',
      },
    ]);
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => usePortfoliosQuery(), { wrapper });
    await waitFor(() => expect(result.current.data).toHaveLength(1));
  });

  it('useSyncPortfoliosMutation кладёт portfolios в cache и инвалидирует tasks', async () => {
    const portfolios = [{
      id: '1', jira_key: 'P-1', summary: 's', status: 'todo', color: '#000',
      start_date: null, end_date: null, team_name: 't', fetched_at: '2026-01-01',
    }];
    vi.mocked(portfoliosApi.sync).mockResolvedValue({ portfolios, synced_at: '2026-01-01' });
    const { client, wrapper } = makeWrapper();
    client.setQueryData(['tasks', 'list'], []);
    const { result } = renderHook(() => useSyncPortfoliosMutation(), { wrapper });
    await result.current.mutateAsync('Team A');
    expect(client.getQueryData(portfolioKeys.list())).toEqual(portfolios);
    expect(client.getQueryState(['tasks', 'list'])?.isInvalidated).toBe(true);
  });

  it('useClearPortfoliosMutation очищает кеш portfolios', async () => {
    vi.mocked(portfoliosApi.clear).mockResolvedValue(undefined);
    const { client, wrapper } = makeWrapper();
    client.setQueryData(portfolioKeys.list(), [
      {
        id: '1', jira_key: 'P-1', summary: 's', status: 'todo', color: '#000',
        start_date: null, end_date: null, team_name: 't', fetched_at: '2026-01-01',
      },
    ]);
    const { result } = renderHook(() => useClearPortfoliosMutation(), { wrapper });
    await result.current.mutateAsync();
    expect(client.getQueryData(portfolioKeys.list())).toEqual([]);
  });
});
