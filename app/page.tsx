"use client";

import { useEffect, useMemo, useState } from "react";
import { format, isPast, parseISO } from "date-fns";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";

const TaskSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  notes: z.string().optional(),
  dueAt: z.string(), // ISO
  email: z.string().email(),
  completedAt: z.string().nullable().optional(),
  reminderSentAt: z.string().nullable().optional(),
});
export type Task = z.infer<typeof TaskSchema>;

function loadLocalTasks(): Task[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("tasks");
    if (!raw) return [];
    const data = JSON.parse(raw);
    const parsed = z.array(TaskSchema).safeParse(data);
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function saveLocalTasks(tasks: Task[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

async function capabilities() {
  const res = await fetch("/api/capabilities", { cache: "no-store" });
  if (!res.ok) return { emailEnabled: false, serverStoreEnabled: false };
  return res.json();
}

async function createTaskServer(task: Task) {
  try {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function updateTaskServer(task: Task) {
  try {
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function deleteTaskServer(id: string) {
  try {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
}

export default function HomePage() {
  const [tasks, setTasks] = useState<Task[]>(loadLocalTasks());
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [dueAt, setDueAt] = useState<string>(new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16));
  const [email, setEmail] = useState("");
  const [caps, setCaps] = useState<{ emailEnabled: boolean; serverStoreEnabled: boolean }>({ emailEnabled: false, serverStoreEnabled: false });

  useEffect(() => {
    capabilities().then(setCaps).catch(() => {});
  }, []);

  useEffect(() => {
    saveLocalTasks(tasks);
  }, [tasks]);

  // Local reminder via Notification API
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (Notification && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    const timers: number[] = [];
    const now = Date.now();
    tasks.filter(t => !t.completedAt).forEach(task => {
      const when = new Date(task.dueAt).getTime();
      const delay = when - now;
      if (delay > 0 && delay < 1000 * 60 * 60 * 24 * 7) {
        const id = window.setTimeout(() => {
          if (Notification && Notification.permission === "granted") {
            new Notification(`Task due: ${task.title}`, { body: task.notes || undefined });
          }
        }, delay);
        timers.push(id);
      }
    });
    return () => timers.forEach(id => clearTimeout(id));
  }, [tasks]);

  const upcoming = useMemo(() => tasks.slice().sort((a, b) => a.dueAt.localeCompare(b.dueAt)), [tasks]);

  async function addTask() {
    const task: Task = { id: uuidv4(), title, notes: notes || undefined, dueAt: new Date(dueAt).toISOString(), email, completedAt: null, reminderSentAt: null };
    setTasks(prev => [task, ...prev]);
    setTitle(""); setNotes("");
    if (caps.serverStoreEnabled) await createTaskServer(task);
  }

  async function toggleDone(task: Task) {
    const updated: Task = { ...task, completedAt: task.completedAt ? null : new Date().toISOString() };
    setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    if (caps.serverStoreEnabled) await updateTaskServer(updated);
  }

  async function removeTask(task: Task) {
    setTasks(prev => prev.filter(t => t.id !== task.id));
    if (caps.serverStoreEnabled) await deleteTaskServer(task.id);
  }

  async function sendEmailNow(task: Task) {
    await fetch('/api/send-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ taskId: task.id, task }) });
  }

  return (
    <div>
      <div className="card">
        <h2>Create Task</h2>
        <div className="row">
          <div style={{ flex: 2, minWidth: 240 }}>
            <label>Title</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="What do you need to do?" />
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label>Due (local time)</label>
            <input type="datetime-local" value={dueAt} onChange={e => setDueAt(e.target.value)} />
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <label>Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div style={{ flex: 1, minWidth: 300 }}>
            <label>Notes</label>
            <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional details" />
          </div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button onClick={addTask} disabled={!title || !email}>Add Task</button>
          <span className="badge">Server store: {caps.serverStoreEnabled ? 'on' : 'off'}</span>
          <span className="badge">Email: {caps.emailEnabled ? 'on' : 'off'}</span>
        </div>
      </div>

      <div className="card">
        <h2>Upcoming</h2>
        {upcoming.length === 0 && <p>No tasks yet.</p>}
        {upcoming.map(task => (
          <div className="task" key={task.id}>
            <input type="checkbox" checked={!!task.completedAt} onChange={() => toggleDone(task)} />
            <div>
              <h3>{task.title} {task.completedAt && <span className="badge">done</span>} {isPast(parseISO(task.dueAt)) && !task.completedAt && <span className="badge" style={{ background: '#b91c1c' }}>overdue</span>}</h3>
              <small>Due {format(parseISO(task.dueAt), 'PPpp')} ? {task.email}</small>
              {task.notes && <p style={{ marginTop: 6 }}>{task.notes}</p>}
            </div>
            <div className="actions">
              <button className="secondary" onClick={() => sendEmailNow(task)}>Send email</button>
              <button className="secondary" onClick={() => removeTask(task)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
