import { NextResponse } from 'next/server';
import { tasksDueBetween, getAllTasks, saveAllTasks } from '../../../lib/store';
import { sendTaskEmail } from '../../../lib/email';

export const runtime = 'nodejs';

export async function GET() {
  const now = new Date();
  const start = new Date(now.getTime() - 15 * 60 * 1000).toISOString();
  const end = new Date(now.getTime() + 15 * 60 * 1000).toISOString();

  const due = await tasksDueBetween(start, end);
  const results: Array<{ id: string; ok: boolean; message?: string }> = [];

  if (due.length > 0) {
    // send and mark as sent
    const all = await getAllTasks();
    for (const task of due) {
      const res = await sendTaskEmail(task);
      results.push({ id: task.id, ...res });
      if (res.ok) {
        const idx = all.findIndex(t => t.id === task.id);
        if (idx >= 0) all[idx] = { ...all[idx], reminderSentAt: new Date().toISOString() };
      }
    }
    await saveAllTasks(all);
  }

  return NextResponse.json({ checked: due.length, results });
}
