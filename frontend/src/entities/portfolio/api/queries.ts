import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { portfoliosApi } from './portfoliosApi';
import type { JiraStatus, Portfolio } from '../lib/types';

export const portfolioKeys = {
  all: ['portfolios'] as const,
  list: () => ['portfolios', 'list'] as const,
  jiraStatus: () => ['jira', 'status'] as const,
};

export function usePortfoliosQuery(opts?: { enabled?: boolean }) {
  return useQuery<Portfolio[]>({
    queryKey: portfolioKeys.list(),
    queryFn: () => portfoliosApi.list(),
    enabled: opts?.enabled ?? true,
  });
}

export function useJiraStatusQuery(opts?: { enabled?: boolean }) {
  return useQuery<JiraStatus>({
    queryKey: portfolioKeys.jiraStatus(),
    queryFn: () => portfoliosApi.jiraStatus(),
    enabled: opts?.enabled ?? true,
    staleTime: Infinity,
  });
}

export function useSyncPortfoliosMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (teamName: string) => portfoliosApi.sync(teamName),
    onSuccess: (data) => {
      qc.setQueryData(portfolioKeys.list(), data.portfolios);
      qc.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useClearPortfoliosMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => portfoliosApi.clear(),
    onSuccess: () => {
      qc.setQueryData(portfolioKeys.list(), []);
      qc.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}
