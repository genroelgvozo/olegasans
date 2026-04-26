import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { employeesApi } from './employeesApi';
import type { Employee, EmployeeCreateInput, EmployeeUpdateInput } from '../lib/types';

export const employeeKeys = {
  all: ['employees'] as const,
  list: () => ['employees', 'list'] as const,
};

export function useEmployeesQuery(opts?: { enabled?: boolean }) {
  return useQuery<Employee[]>({
    queryKey: employeeKeys.list(),
    queryFn: () => employeesApi.list(),
    enabled: opts?.enabled ?? true,
  });
}

export function useCreateEmployeeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EmployeeCreateInput) => employeesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all });
    },
  });
}

export function useUpdateEmployeeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: EmployeeUpdateInput }) =>
      employeesApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all });
    },
  });
}

export function useDeleteEmployeeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => employeesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all });
      qc.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}
