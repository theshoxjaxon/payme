import { z } from 'zod';

export const incomeIdSchema = z.uuid();

// string -> Date. z.coerce.date() can't be described in JSON Schema, which
// made the Swagger spec (/docs-json) fail with a 500.
const dateString = z.string().pipe(z.coerce.date());

export const createIncomeSchema = z.object({
  amount: z.number().int().positive().max(1_000_000_000_000),
  source: z.string().trim().min(1).max(100),
  note: z.string().trim().max(500).optional(),
  receivedAt: dateString.optional(),
});
export type CreateIncomeDto = z.infer<typeof createIncomeSchema>;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * from/to: sana oralig'i (ikkalasi ham ixtiyoriy, chegaralar kiradi).
 * to faqat sana bo'lsa (2026-12-14), o'sha kunning oxirigacha (UTC) olinadi.
 */
const periodSchema = z.object({
  from: dateString.optional(),
  to: z
    .string()
    .transform((v) => (DATE_ONLY.test(v) ? `${v}T23:59:59.999Z` : v))
    .pipe(z.coerce.date())
    .optional(),
});

const fromNotAfterTo = (q: { from?: Date; to?: Date }) =>
  !q.from || !q.to || q.from <= q.to;
const fromNotAfterToMessage = {
  message: "from sanasi to sanasidan keyin bo'lmasligi kerak",
  path: ['from'],
};

export const listIncomesQuerySchema = periodSchema
  .extend({
    source: z.string().trim().min(1).max(100).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine(fromNotAfterTo, fromNotAfterToMessage);
export type ListIncomesQuery = z.infer<typeof listIncomesQuerySchema>;

export const incomeStatsQuerySchema = periodSchema
  .extend({
    groupBy: z.enum(['day', 'month']).default('day'),
  })
  .refine(fromNotAfterTo, fromNotAfterToMessage);
export type IncomeStatsQuery = z.infer<typeof incomeStatsQuerySchema>;
