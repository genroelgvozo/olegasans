import { api } from '../../../shared/api/client';
import type { Employee, EmployeeCreateInput, EmployeeUpdateInput } from '../lib/types';

export const employeesApi = {
  list: () => api.get<Employee[]>('/employees').then((r) => r.data),
  create: (data: EmployeeCreateInput) =>
    api.post<Employee>('/employees', data).then((r) => r.data),
  update: (id: string, data: EmployeeUpdateInput) =>
    api.put<Employee>(`/employees/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/employees/${id}`).then(() => undefined),
};
