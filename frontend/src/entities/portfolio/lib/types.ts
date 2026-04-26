export interface Portfolio {
  id: string;
  jira_key: string;
  summary: string;
  status: string;
  color: string;
  start_date: string | null;
  end_date: string | null;
  team_name: string;
  fetched_at: string;
}

export interface PortfolioSyncResponse {
  portfolios: Portfolio[];
  synced_at: string;
}

export interface JiraStatus {
  configured: boolean;
  base_url: string;
}
