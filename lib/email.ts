import { Resend } from 'resend';
import { hasResend } from './env';
import type { Task } from '../types/task';

const resend = hasResend ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendTaskEmail(task: Task): Promise<{ ok: boolean; message?: string }> {
  if (!hasResend || !resend) {
    return { ok: false, message: 'Email service not configured' };
  }
  try {
    await resend.emails.send({
      from: 'Agent <notifications@resend.dev>',
      to: task.email,
      subject: `Reminder: ${task.title}`,
      text: [
        `Task: ${task.title}`,
        task.notes ? `Notes: ${task.notes}` : undefined,
        `Due: ${new Date(task.dueAt).toLocaleString()}`,
        '' ,
        'This reminder was sent by your Personal Agent.'
      ].filter(Boolean).join('\n')
    });
    return { ok: true };
  } catch (e: any) {
    return { ok: false, message: e?.message || 'Failed to send' };
  }
}
