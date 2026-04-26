export interface Employee {
  id: string;
  name: string;
  position: string | null;
  color: string;
  created_at: string;
}

export interface EmployeeCreateInput {
  name: string;
  position?: string | null;
  color?: string;
}

export interface EmployeeUpdateInput {
  name?: string;
  position?: string | null;
  color?: string;
}
