import { kv } from '@vercel/kv';
import { hasKV } from './env';
import type { Task } from '../types/task';

let memoryTasks: Task[] = [];
const KEY = 'agent:tasks:v1';

export async function getAllTasks(): Promise<Task[]> {
  if (hasKV) {
    const data = await kv.get<Task[]>(KEY);
    return Array.isArray(data) ? data : [];
  }
  return memoryTasks;
}

export async function saveAllTasks(tasks: Task[]): Promise<void> {
  if (hasKV) {
    await kv.set(KEY, tasks);
  } else {
    memoryTasks = tasks;
  }
}

export async function upsertTask(task: Task): Promise<void> {
  const tasks = await getAllTasks();
  const idx = tasks.findIndex(t => t.id === task.id);
  if (idx >= 0) tasks[idx] = task; else tasks.unshift(task);
  await saveAllTasks(tasks);
}

export async function deleteTask(id: string): Promise<void> {
  const tasks = await getAllTasks();
  const filtered = tasks.filter(t => t.id !== id);
  await saveAllTasks(filtered);
}

export async function tasksDueBetween(startISO: string, endISO: string): Promise<Task[]> {
  const start = new Date(startISO).getTime();
  const end = new Date(endISO).getTime();
  const tasks = await getAllTasks();
  return tasks.filter(t => {
    const due = new Date(t.dueAt).getTime();
    return due >= start && due <= end && !t.completedAt && !t.reminderSentAt;
  });
}
