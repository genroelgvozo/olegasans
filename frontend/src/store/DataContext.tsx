import { createContext, useContext, useState, useCallback, useEffect, useRef, useMemo, type ReactNode } from 'react';
import { tasksApi } from '../api/endpoints';
import { useAuth } from './AuthContext';
import {
  useCreateEmployeeMutation,
  useDeleteEmployeeMutation,
  useEmployeesQuery,
  useUpdateEmployeeMutation,
  type Employee,
} from '../entities/employee';
import {
  useCreateTagMutation,
  useDeleteTagMutation,
  useTagsQuery,
  useUpdateTagMutation,
  type Tag,
} from '../entities/tag';
import {
  useClearPortfoliosMutation,
  useJiraStatusQuery,
  usePortfoliosQuery,
  useSyncPortfoliosMutation,
  type Portfolio,
} from '../entities/portfolio';
import { calendarApi } from '../entities/calendar';
import type { DayType, Task } from '../types';

interface DataState {
  employees: Employee[];
  tags: Tag[];
  tasks: Task[];
  portfolios: Portfolio[];
  jiraBaseUrl: string;
  isLoading: boolean;
  calendarDays: Map<string, DayType>;
  ensureCalendarYears: (years: number[]) => Promise<void>;
  loadEmployees: () => Promise<void>;
  loadTags: () => Promise<void>;
  loadTasks: (startDate?: string, endDate?: string) => Promise<void>;
  loadPortfolios: () => Promise<void>;
  syncPortfolios: (teamName: string) => Promise<Portfolio[]>;
  clearPortfolios: () => Promise<void>;
  addEmployee: (data: { name: string; position?: string; color?: string }) => Promise<Employee>;
  updateEmployee: (id: string, data: Partial<Employee>) => Promise<void>;
  deleteEmployee: (id: string) => Promise<void>;
  addTag: (data: { name: string; color?: string }) => Promise<Tag>;
  updateTag: (id: string, data: Partial<Tag>) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
  addTask: (data: { title: string; employee_id: string; start_date: string; end_date: string; tag_ids?: string[]; portfolio_id?: string | null }) => Promise<Task>;
  updateTask: (id: string, data: Partial<{ title: string; employee_id: string; start_date: string; end_date: string; tag_ids: string[]; portfolio_id: string | null }>) => Promise<void>;
  moveTask: (id: string, data: { employee_id?: string; start_date?: string; end_date?: string }) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
}

const DataContext = createContext<DataState | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();

  const employeesQuery = useEmployeesQuery({ enabled: isAuthenticated });
  const tagsQuery = useTagsQuery({ enabled: isAuthenticated });
  const portfoliosQuery = usePortfoliosQuery({ enabled: isAuthenticated });
  const jiraStatusQuery = useJiraStatusQuery({ enabled: isAuthenticated });

  const createEmployeeMut = useCreateEmployeeMutation();
  const updateEmployeeMut = useUpdateEmployeeMutation();
  const deleteEmployeeMut = useDeleteEmployeeMutation();
  const createTagMut = useCreateTagMutation();
  const updateTagMut = useUpdateTagMutation();
  const deleteTagMut = useDeleteTagMutation();
  const syncPortfoliosMut = useSyncPortfoliosMutation();
  const clearPortfoliosMut = useClearPortfoliosMutation();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [calendarDays, setCalendarDays] = useState<Map<string, DayType>>(new Map());

  const loadedRangeRef = useRef<{ start: string; end: string } | null>(null);
  const loadedYearsRef = useRef<Set<number>>(new Set());
  const inflightYearsRef = useRef<Set<number>>(new Set());

  const ensureCalendarYears = useCallback(async (years: number[]) => {
    const need = years.filter(
      (y) => !loadedYearsRef.current.has(y) && !inflightYearsRef.current.has(y),
    );
    if (need.length === 0) return;
    need.forEach((y) => inflightYearsRef.current.add(y));
    try {
      const data = await calendarApi.get(need);
      setCalendarDays((prev) => {
        const next = new Map(prev);
        data.years.forEach((y) => y.days.forEach((d) => next.set(d.date, d.type)));
        return next;
      });
      data.years.forEach((y) => loadedYearsRef.current.add(y.year));
    } catch {
      // Silent: TimelineHeader падает на fallback (только сб/вс)
    } finally {
      need.forEach((y) => inflightYearsRef.current.delete(y));
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    await employeesQuery.refetch();
  }, [employeesQuery]);

  const loadTags = useCallback(async () => {
    await tagsQuery.refetch();
  }, [tagsQuery]);

  const loadTasks = useCallback(async (startDate?: string, endDate?: string) => {
    if (!startDate || !endDate) {
      const { data } = await tasksApi.list();
      setTasks(data);
      loadedRangeRef.current = null;
      return;
    }

    const loaded = loadedRangeRef.current;
    if (loaded && startDate >= loaded.start && endDate <= loaded.end) return;

    setIsLoading(true);
    try {
      const { data } = await tasksApi.list(startDate, endDate);
      setTasks((prev) => {
        const map = new Map(prev.map((t) => [t.id, t]));
        data.forEach((t) => map.set(t.id, t));
        return [...map.values()];
      });
      loadedRangeRef.current = {
        start: loaded ? (startDate < loaded.start ? startDate : loaded.start) : startDate,
        end: loaded ? (endDate > loaded.end ? endDate : loaded.end) : endDate,
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadPortfolios = useCallback(async () => {
    await portfoliosQuery.refetch();
  }, [portfoliosQuery]);

  const syncPortfolios = useCallback(
    async (teamName: string) => {
      const result = await syncPortfoliosMut.mutateAsync(teamName);
      return result.portfolios;
    },
    [syncPortfoliosMut],
  );

  const clearPortfolios = useCallback(
    () => clearPortfoliosMut.mutateAsync(),
    [clearPortfoliosMut],
  );

  const addEmployee = useCallback(
    (data: { name: string; position?: string; color?: string }) => createEmployeeMut.mutateAsync(data),
    [createEmployeeMut],
  );

  const updateEmployee = useCallback(
    async (id: string, data: Partial<Employee>) => {
      await updateEmployeeMut.mutateAsync({ id, data });
    },
    [updateEmployeeMut],
  );

  const deleteEmployee = useCallback(
    async (id: string) => {
      await deleteEmployeeMut.mutateAsync(id);
      setTasks((prev) => prev.filter((t) => t.employee_id !== id));
    },
    [deleteEmployeeMut],
  );

  const addTag = useCallback(
    (data: { name: string; color?: string }) => createTagMut.mutateAsync(data),
    [createTagMut],
  );

  const updateTag = useCallback(
    async (id: string, data: Partial<Tag>) => {
      await updateTagMut.mutateAsync({ id, data });
    },
    [updateTagMut],
  );

  const deleteTag = useCallback(
    async (id: string) => {
      await deleteTagMut.mutateAsync(id);
    },
    [deleteTagMut],
  );

  const addTask = useCallback(async (data: { title: string; employee_id: string; start_date: string; end_date: string; tag_ids?: string[]; portfolio_id?: string | null }) => {
    const { data: task } = await tasksApi.create(data);
    setTasks((prev) => [...prev, task]);
    return task;
  }, []);

  const updateTask = useCallback(async (id: string, data: Partial<{ title: string; employee_id: string; start_date: string; end_date: string; tag_ids: string[]; portfolio_id: string | null }>) => {
    const { data: task } = await tasksApi.update(id, data);
    setTasks((prev) => prev.map((t) => (t.id === id ? task : t)));
  }, []);

  const moveTask = useCallback(async (id: string, data: { employee_id?: string; start_date?: string; end_date?: string }) => {
    const { data: task } = await tasksApi.move(id, data);
    setTasks((prev) => prev.map((t) => (t.id === id ? task : t)));
  }, []);

  const deleteTask = useCallback(async (id: string) => {
    await tasksApi.delete(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      const y = new Date().getFullYear();
      ensureCalendarYears([y - 1, y, y + 1]);
    }
  }, [isAuthenticated, ensureCalendarYears]);

  const employees = useMemo(() => employeesQuery.data ?? [], [employeesQuery.data]);
  const tags = useMemo(() => tagsQuery.data ?? [], [tagsQuery.data]);
  const portfolios = useMemo(() => portfoliosQuery.data ?? [], [portfoliosQuery.data]);
  const jiraBaseUrl = jiraStatusQuery.data?.base_url ?? '';

  return (
    <DataContext.Provider value={{
      employees, tags, tasks, portfolios, jiraBaseUrl, isLoading,
      calendarDays, ensureCalendarYears,
      loadEmployees, loadTags, loadTasks, loadPortfolios, syncPortfolios, clearPortfolios,
      addEmployee, updateEmployee, deleteEmployee,
      addTag, updateTag, deleteTag,
      addTask, updateTask, moveTask, deleteTask,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
