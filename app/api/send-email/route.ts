import { NextResponse } from 'next/server';
import { sendTaskEmail } from '../../../lib/email';
import { TaskSchema } from '../../../types/task';
import { getAllTasks, upsertTask } from '../../../lib/store';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await req.json();
  const { taskId } = body || {};
  let task = body?.task ? TaskSchema.parse(body.task) : null;
  if (!task && taskId) {
    const tasks = await getAllTasks();
    task = tasks.find(t => t.id === taskId) || null;
  }
  if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

  const sent = await sendTaskEmail(task);
  if (sent.ok) {
    // mark reminder sent
    task.reminderSentAt = new Date().toISOString();
    await upsertTask(task);
  }
  return NextResponse.json(sent, { status: sent.ok ? 200 : 400 });
}
