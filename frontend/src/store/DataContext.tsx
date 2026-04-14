import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { employeesApi, tagsApi, tasksApi, portfoliosApi, jiraApi } from '../api/endpoints';
import { useAuth } from './AuthContext';
import type { Employee, Tag, Task, Portfolio } from '../types';

interface DataState {
  employees: Employee[];
  tags: Tag[];
  tasks: Task[];
  portfolios: Portfolio[];
  jiraBaseUrl: string;
  isLoading: boolean;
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
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [jiraBaseUrl, setJiraBaseUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadedRangeRef = useRef<{ start: string; end: string } | null>(null);

  const loadEmployees = useCallback(async () => {
    const { data } = await employeesApi.list();
    setEmployees(data);
  }, []);

  const loadTags = useCallback(async () => {
    const { data } = await tagsApi.list();
    setTags(data);
  }, []);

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
    const { data } = await portfoliosApi.list();
    setPortfolios(data);
  }, []);

  const syncPortfolios = useCallback(async (teamName: string) => {
    const { data } = await portfoliosApi.sync(teamName);
    setPortfolios(data.portfolios);
    return data.portfolios;
  }, []);

  const clearPortfolios = useCallback(async () => {
    await portfoliosApi.clear();
    setPortfolios([]);
  }, []);

  const addEmployee = useCallback(async (data: { name: string; position?: string; color?: string }) => {
    const { data: emp } = await employeesApi.create(data);
    setEmployees((prev) => [...prev, emp]);
    return emp;
  }, []);

  const updateEmployee = useCallback(async (id: string, data: Partial<Employee>) => {
    const { data: emp } = await employeesApi.update(id, data);
    setEmployees((prev) => prev.map((e) => (e.id === id ? emp : e)));
  }, []);

  const deleteEmployee = useCallback(async (id: string) => {
    await employeesApi.delete(id);
    setEmployees((prev) => prev.filter((e) => e.id !== id));
    setTasks((prev) => prev.filter((t) => t.employee_id !== id));
  }, []);

  const addTag = useCallback(async (data: { name: string; color?: string }) => {
    const { data: tag } = await tagsApi.create(data);
    setTags((prev) => [...prev, tag]);
    return tag;
  }, []);

  const updateTag = useCallback(async (id: string, data: Partial<Tag>) => {
    const { data: tag } = await tagsApi.update(id, data);
    setTags((prev) => prev.map((t) => (t.id === id ? tag : t)));
  }, []);

  const deleteTag = useCallback(async (id: string) => {
    await tagsApi.delete(id);
    setTags((prev) => prev.filter((t) => t.id !== id));
  }, []);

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
      loadEmployees();
      loadTags();
      loadPortfolios();
      jiraApi.status().then(({ data }) => setJiraBaseUrl(data.base_url || '')).catch(() => {});
    }
  }, [isAuthenticated, loadEmployees, loadTags, loadPortfolios]);

  return (
    <DataContext.Provider value={{
      employees, tags, tasks, portfolios, jiraBaseUrl, isLoading,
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
