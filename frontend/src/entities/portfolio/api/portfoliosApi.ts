import { api } from '../../../shared/api/client';
import type { JiraStatus, Portfolio, PortfolioSyncResponse } from '../lib/types';

export const portfoliosApi = {
  list: () => api.get<Portfolio[]>('/portfolios').then((r) => r.data),
  sync: (teamName: string) =>
    api
      .post<PortfolioSyncResponse>('/portfolios/sync', { team_name: teamName })
      .then((r) => r.data),
  clear: () => api.delete('/portfolios').then(() => undefined),
  jiraStatus: () => api.get<JiraStatus>('/jira/status').then((r) => r.data),
};
