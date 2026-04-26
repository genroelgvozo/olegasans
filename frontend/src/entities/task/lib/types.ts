import type { Tag } from '../../tag';

export interface PortfolioBrief {
  id: string;
  jira_key: string;
  summary: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  employee_id: string;
  start_date: string;
  end_date: string;
  tags: Tag[];
  portfolio: PortfolioBrief | null;
  created_at: string;
}

export interface TaskCreateInput {
  title: string;
  employee_id: string;
  start_date: string;
  end_date: string;
  tag_ids?: string[];
  portfolio_id?: string | null;
}

export type TaskUpdateInput = Partial<{
  title: string;
  employee_id: string;
  start_date: string;
  end_date: string;
  tag_ids: string[];
  portfolio_id: string | null;
}>;

export interface TaskMoveInput {
  employee_id?: string;
  start_date?: string;
  end_date?: string;
}
