import { z } from 'zod';

const num = z.coerce.number();

export const spendingByCategorySchema = z.object({
  type: z.literal('spendingByCategory'),
  data: z.object({
    total: num.optional(),
    categories: z.array(z.object({ name: z.string(), amount: num, percent: num.optional() })),
  }),
});

export const transactionsSchema = z.object({
  type: z.literal('transactions'),
  data: z.object({
    items: z.array(
      z.object({
        id: z.union([z.string(), z.number()]).optional(),
        date: z.string(),
        concept: z.string(),
        category: z.string().optional(),
        amount: num,
        type: z.enum(['income', 'expense']).optional(),
      }),
    ),
  }),
});

export const budgetsSchema = z.object({
  type: z.literal('budgets'),
  data: z.object({
    items: z.array(z.object({ category: z.string(), spent: num, limit: num })),
  }),
});

export const savingsSchema = z.object({
  type: z.literal('savings'),
  data: z.object({
    items: z.array(z.object({ name: z.string(), saved: num, target: num })),
  }),
});

export const cardsSchema = z.object({
  type: z.literal('cards'),
  data: z.object({
    items: z.array(
      z.object({
        name: z.string(),
        last4: z.string().optional(),
        dueDate: z.string(),
        balance: num,
        limit: num.optional(),
      }),
    ),
  }),
});

export const netWorthSchema = z.object({
  type: z.literal('netWorthEvolution'),
  data: z.object({ points: z.array(z.object({ label: z.string(), value: num })) }),
});

export const projectionSchema = z.object({
  type: z.literal('projection'),
  data: z.object({
    points: z.array(
      z.object({
        label: z.string(),
        actual: num.nullish(),
        projected: num.nullish(),
      }),
    ),
  }),
});

const blockSchemas = [
  spendingByCategorySchema,
  transactionsSchema,
  budgetsSchema,
  savingsSchema,
  cardsSchema,
  netWorthSchema,
  projectionSchema,
] as const;

export type PiggyBlock = z.infer<(typeof blockSchemas)[number]>;
export type PiggyBlockType = PiggyBlock['type'];

/** Valida cada bloque por separado; los desconocidos o mal formados se descartan. */
export function parseBlocks(raw: unknown): PiggyBlock[] {
  if (!Array.isArray(raw)) return [];
  const out: PiggyBlock[] = [];
  for (const item of raw) {
    for (const schema of blockSchemas) {
      const r = schema.safeParse(item);
      if (r.success) {
        out.push(r.data);
        break;
      }
    }
  }
  return out;
}
