import { z } from 'zod';

/*
 * Lo que responde la API (docs/contrato-api.md §2). Solo se validan los campos que usa
 * el front; los demás se descartan, así que el back puede agregar campos sin romper nada.
 */

const money = z.number();
const nullableText = z.string().nullable();

export const accountTypeSchema = z.enum(['cash', 'debit', 'credit']);
export const cardTypeSchema = z.enum(['credit', 'debit']);
export const alertLevelSchema = z.enum(['none', 'warning', 'exceeded']);
export const movementKindSchema = z.enum(['income', 'expense', 'pocketDeposit', 'pocketWithdrawal', 'transfer']);

export const categorySummarySchema = z.object({ id: z.number(), name: z.string(), icon: nullableText });
export const accountSummarySchema = z.object({ id: z.string(), name: z.string(), type: accountTypeSchema });
export const cardSummarySchema = z.object({
  id: z.string(),
  alias: z.string(),
  last4: nullableText,
  type: cardTypeSchema,
});
export const pocketSummarySchema = z.object({ id: z.string(), name: z.string(), icon: nullableText });

export const movementSchema = z.object({
  id: z.string(),
  kind: movementKindSchema,
  title: z.string(),
  amount: money,
  date: z.string(),
  time: nullableText,
  category: categorySummarySchema.nullable(),
  icon: nullableText,
  account: accountSummarySchema,
  card: cardSummarySchema.nullable(),
  pocket: pocketSummarySchema.nullable(),
  destinationAccount: accountSummarySchema.nullable(),
});

export const movementSummarySchema = z.object({
  income: money,
  expense: money,
  pocketDeposits: money,
  pocketWithdrawals: money,
  balance: money,
});

export const movementPageSchema = z.object({
  items: z.array(movementSchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  summary: movementSummarySchema,
});

export const budgetSchema = z.object({
  id: z.string(),
  category: categorySummarySchema,
  limit: money,
  alertThreshold: z.number(),
  spent: money,
  percentage: z.number(),
  alertLevel: alertLevelSchema,
  isActive: z.boolean(),
});

export const dashboardSchema = z.object({
  month: z.string(),
  summary: z.object({
    netWorth: money,
    freeBalance: money,
    pocketsBalance: money,
    pocketsInProgress: z.number(),
    monthExpense: money,
    monthIncome: money,
  }),
  credit: z.object({ used: money, limit: money }),
  netWorthHistory: z.array(z.object({ month: z.string(), netWorth: money })),
  budgets: z.array(budgetSchema),
  recentMovements: z.array(movementSchema),
});

export const categorySchema = categorySummarySchema.extend({
  appliesTo: z.enum(['income', 'expense', 'both']),
  isSystem: z.boolean(),
  isActive: z.boolean(),
});

export const accountSchema = accountSummarySchema.extend({
  balance: money,
  isActive: z.boolean(),
  cards: z.array(cardSummarySchema),
});

export const cardSchema = z.object({
  id: z.string(),
  alias: z.string(),
  bank: nullableText,
  last4: nullableText,
  type: cardTypeSchema,
  colorHex: nullableText,
  isActive: z.boolean(),
  accountId: z.string(),
  creditLimit: money.nullable(),
  cutoffDay: z.number().nullable(),
  dueDay: z.number().nullable(),
  usedCredit: money.nullable(),
  availableCredit: money.nullable(),
  nextCutoffDate: nullableText,
  nextDueDate: nullableText,
  paymentToAvoidInterest: money.nullable(),
  balance: money.nullable(),
});

const alertVariantSchema = z.discriminatedUnion('type', [
  z.object({
    id: z.string(),
    type: z.literal('budget'),
    isRead: z.boolean(),
    alertLevel: alertLevelSchema,
    percentage: z.number(),
    category: categorySummarySchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal('cardPayment'),
    isRead: z.boolean(),
    dueDate: z.string(),
    daysLeft: z.number(),
    amount: money,
    card: cardSummarySchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal('pocketGoal'),
    isRead: z.boolean(),
    targetDate: z.string(),
    daysLeft: z.number(),
    progress: z.number(),
    pocket: pocketSummarySchema,
  }),
]);

/** Una alerta de un tipo que el front todavía no conoce se descarta, no rompe la lista. */
export const alertListSchema = z
  .array(z.unknown())
  .transform((items) => items.flatMap((item) => {
    const parsed = alertVariantSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  }));

export const pocketSchema = z.object({
  id: z.string(),
  name: z.string(),
  balance: money,
  targetAmount: money.nullable(),
  targetDate: nullableText,
  progress: z.number().nullable(),
  icon: nullableText,
  colorHex: nullableText,
  isActive: z.boolean(),
});

export const pocketMovementResultSchema = z.object({ pocket: pocketSchema });

export const calendarEventSchema = z.object({
  date: z.string(),
  type: z.enum(['payment', 'income', 'cutoff']),
  title: z.string(),
  amount: money.nullable(),
  source: z.object({ type: z.string(), id: z.string() }),
});

export const calendarSchema = z.object({ month: z.string(), events: z.array(calendarEventSchema) });

export const balanceProjectionSchema = z.object({
  date: z.string(),
  freeBalance: money,
  incomeUntilDate: money,
  paymentsUntilDate: money,
  extraIncome: money,
  extraExpense: money,
  dailySaving: money,
  savingsUntilDate: money,
  projectedFreeBalance: money,
});

export const transactionSchema = z.object({
  id: z.string().nullable(),
  date: z.string(),
  time: nullableText,
  type: z.enum(['income', 'expense']),
  amount: money,
  concept: z.string(),
  alertLevel: alertLevelSchema,
  category: categorySummarySchema,
});

export const transactionResultSchema = z.object({
  transaction: transactionSchema,
  budget: budgetSchema.nullable(),
});

export const recurringTransactionResultSchema = z.object({
  recurringTransaction: z.object({ id: z.string() }),
  generatedTransactions: z.array(transactionSchema),
});

export type MovementKind = z.infer<typeof movementKindSchema>;
export type Movement = z.infer<typeof movementSchema>;
export type MovementPage = z.infer<typeof movementPageSchema>;
export type ApiBudget = z.infer<typeof budgetSchema>;
export type Dashboard = z.infer<typeof dashboardSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Account = z.infer<typeof accountSchema>;
export type ApiCard = z.infer<typeof cardSchema>;
export type ApiAlert = z.infer<typeof alertListSchema>[number];
export type Pocket = z.infer<typeof pocketSchema>;
export type ApiCalendar = z.infer<typeof calendarSchema>;
export type ApiCalendarEvent = z.infer<typeof calendarEventSchema>;
export type BalanceProjection = z.infer<typeof balanceProjectionSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type TransactionResult = z.infer<typeof transactionResultSchema>;
