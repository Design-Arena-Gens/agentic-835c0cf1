import { NextResponse } from 'next/server';
import { z } from 'zod';
import { TaskSchema } from '../../../../types/task';
import { deleteTask, upsertTask } from '../../../../lib/store';

export const runtime = 'nodejs';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const json = await req.json();
  const parsed = TaskSchema.safeParse(json);
  if (!parsed.success || parsed.data.id !== params.id) return NextResponse.json({ error: 'Invalid task' }, { status: 400 });
  await upsertTask(parsed.data);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  await deleteTask(params.id);
  return NextResponse.json({ ok: true });
}
