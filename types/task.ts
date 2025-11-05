import { z } from 'zod';

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  notes: z.string().optional(),
  dueAt: z.string(), // ISO
  email: z.string().email(),
  completedAt: z.string().nullable().optional(),
  reminderSentAt: z.string().nullable().optional(),
});

export type Task = z.infer<typeof TaskSchema>;
