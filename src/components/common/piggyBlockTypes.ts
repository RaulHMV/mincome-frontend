import { z } from 'zod';

/*
 * Lo que manda el AI wrapper en `blocks` (docs/bloques.md y src/mcp/blocks.ts de mincome-ai-wrapper).
 * Solo se piden los campos que se pintan: si el back agrega otros, el bloque sigue siendo válido.
 */

const num = z.coerce.number();
const named = z.object({ name: z.string() });
const alertLevel = z.enum(['none', 'warning', 'exceeded']);

export type AlertLevel = z.infer<typeof alertLevel>;

const blockSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('monthSummary'),
    data: z.object({ month: z.string(), summary: z.object({ monthIncome: num, monthExpense: num }) }),
  }),
  z.object({
    type: z.literal('netWorthHistory'),
    data: z.array(z.object({ month: z.string(), netWorth: num })),
  }),
  z.object({
    type: z.literal('accounts'),
    data: z.array(z.object({ id: z.string(), name: z.string(), balance: num })),
  }),
  z.object({
    type: z.literal('movements'),
    data: z.object({
      total: num,
      items: z.array(
        z.object({
          id: z.string(),
          kind: z.string(),
          title: z.string(),
          amount: num,
          date: z.string(),
          category: named.nullable(),
          account: named,
          pocket: named.nullable(),
        }),
      ),
    }),
  }),
  z.object({
    type: z.literal('spendingByCategory'),
    data: z.object({
      from: z.string(),
      to: z.string(),
      total: num,
      categories: z.array(
        z.object({ category: named.nullable(), amount: num, percentage: num, movements: num }),
      ),
    }),
  }),
  z.object({
    type: z.literal('budgets'),
    data: z.array(
      z.object({ id: z.string(), category: named, limit: num, spent: num, percentage: num, alertLevel }),
    ),
  }),
  z.object({
    type: z.literal('alerts'),
    data: z.array(
      z.discriminatedUnion('type', [
        z.object({ id: z.string(), type: z.literal('budget'), percentage: num, category: named }),
        z.object({
          id: z.string(),
          type: z.literal('cardPayment'),
          dueDate: z.string(),
          amount: num,
          card: z.object({ alias: z.string() }),
        }),
        z.object({
          id: z.string(),
          type: z.literal('pocketGoal'),
          targetDate: z.string(),
          progress: num,
          pocket: named,
        }),
      ]),
    ),
  }),
  z.object({
    type: z.literal('cards'),
    data: z.array(
      z.object({
        id: z.string(),
        alias: z.string(),
        last4: z.string().nullable(),
        type: z.enum(['credit', 'debit']),
        nextDueDate: z.string().nullable(),
        paymentToAvoidInterest: num.nullable(),
      }),
    ),
  }),
  z.object({
    type: z.literal('pockets'),
    data: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        balance: num,
        targetAmount: num.nullable(),
        progress: num.nullable(),
      }),
    ),
  }),
  z.object({
    type: z.literal('calendarEvents'),
    data: z.array(
      z.object({
        date: z.string(),
        type: z.enum(['payment', 'income', 'cutoff']),
        title: z.string(),
        amount: num.nullable(),
        source: z.object({ type: z.string() }),
      }),
    ),
  }),
  z.object({
    type: z.literal('balanceProjection'),
    data: z.object({
      date: z.string(),
      freeBalance: num,
      incomeUntilDate: num,
      paymentsUntilDate: num,
      extraIncome: num,
      extraExpense: num,
      savingsUntilDate: num,
      projectedFreeBalance: num,
    }),
  }),
]);

export type PiggyBlock = z.infer<typeof blockSchema>;

/** Valida cada bloque por separado; los desconocidos o mal formados se descartan. */
export function parseBlocks(raw: unknown): PiggyBlock[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const result = blockSchema.safeParse(item);
    return result.success ? [result.data] : [];
  });
}
