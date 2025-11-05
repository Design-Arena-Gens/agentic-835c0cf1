import { NextResponse } from 'next/server';
import { z } from 'zod';
import { TaskSchema } from '../../../types/task';
import { getAllTasks, upsertTask } from '../../../lib/store';

export const runtime = 'nodejs';

export async function GET() {
  const tasks = await getAllTasks();
  return NextResponse.json(tasks);
}

export async function POST(req: Request) {
  const json = await req.json();
  const parsed = TaskSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid task' }, { status: 400 });
  await upsertTask(parsed.data);
  return NextResponse.json({ ok: true });
}
