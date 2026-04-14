export interface Employee {
  id: string;
  name: string;
  position: string | null;
  color: string;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  employee_id: string;
  start_date: string;
  end_date: string;
  tags: Tag[];
  portfolio: { id: string; jira_key: string; summary: string; color: string } | null;
  created_at: string;
}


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
