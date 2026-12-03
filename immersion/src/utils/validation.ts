import { z } from 'zod';

export const DreamDraftSchema = z.object({
  title: z.string().trim().min(2, 'Give this dream a short title.').max(120),
  content: z.string().trim().min(20, 'Add a little more detail so the Oracle has something meaningful to reflect.').max(20_000),
  dreamDate: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date format YYYY-MM-DD.')
    .refine((value) => {
      const [year, month, day] = value.split('-').map(Number);
      if (!year || !month || !day) return false;
      const date = new Date(Date.UTC(year, month - 1, day));
      return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
    }, 'Enter a real calendar date.'),
  isLucid: z.boolean(),
  audioUri: z.string().nullable().default(null),
});
