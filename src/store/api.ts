import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react';
import { z } from 'zod';
import { ApiError, apiFetch, readError } from '../lib/api-client';
import {
  accountSchema,
  alertListSchema,
  budgetSchema,
  cardSchema,
  categorySchema,
  dashboardSchema,
  movementPageSchema,
  recurringTransactionResultSchema,
  transactionResultSchema,
  transactionSchema,
  type Account,
  type ApiAlert,
  type ApiBudget,
  type ApiCard,
  type Category,
  type Dashboard,
  type MovementKind,
  type MovementPage,
  type Transaction,
  type TransactionResult,
} from '../lib/api/schemas';

/** Error de una llamada: el del contrato (`{ error: { code, message, fields } }`). */
export interface ApiQueryError {
  status: number;
  code: string;
  message: string;
  fields: Record<string, string> | null;
}

type Params = Record<string, string | number | boolean | null | undefined>;

interface RequestArgs {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  params?: Params;
  body?: unknown;
  /** Los POST que mueven dinero llevan Idempotency-Key: uno nuevo por envío. */
  idempotent?: boolean;
}

function toQueryString(params: Params = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

const toQueryError = (error: ApiError): ApiQueryError => ({
  status: error.status,
  code: error.code,
  message: error.message,
  fields: error.fields,
});

/** Llama a la API con `apiFetch` (token y renovación) y valida la respuesta con Zod. */
const baseQuery: BaseQueryFn<string | RequestArgs, unknown, ApiQueryError, { schema?: z.ZodType }> = async (
  args,
  _api,
  extraOptions,
) => {
  const { url, method = 'GET', params, body, idempotent } = typeof args === 'string' ? { url: args } : args;
  const headers: Record<string, string> = {};
  if (idempotent) headers['Idempotency-Key'] = crypto.randomUUID();
  try {
    const response = await apiFetch(`${url}${toQueryString(params)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) return { error: toQueryError(await readError(response)) };
    if (response.status === 204) return { data: null };
    const json: unknown = await response.json().catch(() => null);
    if (!extraOptions?.schema) return { data: json };
    const parsed = extraOptions.schema.safeParse(json);
    if (!parsed.success) {
      console.error('La API respondió algo que no esperábamos', url, parsed.error.issues);
      return {
        error: { status: response.status, code: 'bad_response', message: 'El servidor respondió algo que no esperábamos.', fields: null },
      };
    }
    return { data: parsed.data };
  } catch (error) {
    if (error instanceof ApiError) return { error: toQueryError(error) };
    return { error: { status: 0, code: 'unknown', message: 'Algo salió mal. Inténtalo de nuevo en un momento.', fields: null } };
  }
};

/** El mensaje para el usuario de un error de RTK Query. */
export function apiErrorMessage(error: unknown, fallback = 'Algo salió mal. Inténtalo de nuevo en un momento.'): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return fallback;
}

/** El primer error por campo, si la API lo mandó. */
export function apiFieldErrors(error: unknown): Record<string, string> {
  if (error && typeof error === 'object' && 'fields' in error && error.fields && typeof error.fields === 'object') {
    return error.fields as Record<string, string>;
  }
  return {};
}

export interface MovementFilters {
  kind?: MovementKind[];
  from?: string;
  to?: string;
  q?: string;
  categoryId?: number;
  accountType?: 'cash' | 'debit' | 'credit';
  accountId?: string;
  cardId?: string;
  minAmount?: number;
  maxAmount?: number;
  page?: number;
  pageSize?: number;
}

export interface TransactionInput {
  type: 'income' | 'expense';
  subtype: 'recurring' | 'variable' | 'fixed';
  categoryId: number;
  amount: number;
  date: string;
  time?: string | null;
  concept: string;
  merchant?: string | null;
  notes?: string | null;
  paymentMethod: 'cash' | 'transfer' | 'card';
  cardId: string | null;
  accountId: string | null;
}

export interface RecurringTransactionInput extends Omit<TransactionInput, 'date' | 'time' | 'merchant' | 'notes'> {
  frequency: 'weekly' | 'semimonthly' | 'monthly' | 'yearly';
  dayOfMonth: number | null;
  startDate: string;
  endDate: string | null;
}

export interface BudgetChange {
  categoryId: number;
  limit?: number;
  alertThreshold?: number;
  isActive?: boolean;
}

/**
 * Todos los datos financieros llevan la etiqueta `Finance`: cualquier escritura (o una
 * respuesta de Piggy, que puede registrar un gasto) la invalida y las pantallas se recargan.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Finance', 'Categories'],
  endpoints: (build) => ({
    getDashboard: build.query<Dashboard, string | void>({
      query: (month) => ({ url: '/dashboard', params: { month: month ?? undefined } }),
      extraOptions: { schema: dashboardSchema },
      providesTags: ['Finance'],
    }),
    getMovements: build.query<MovementPage, MovementFilters>({
      query: ({ kind, ...filters }) => ({ url: '/movements', params: { ...filters, kind: kind?.join(',') } }),
      extraOptions: { schema: movementPageSchema },
      providesTags: ['Finance'],
    }),
    getTransaction: build.query<Transaction, string>({
      query: (id) => `/transactions/${id}`,
      extraOptions: { schema: transactionSchema },
      providesTags: ['Finance'],
    }),
    getCategories: build.query<Category[], void>({
      query: () => '/categories',
      extraOptions: { schema: z.array(categorySchema) },
      providesTags: ['Categories'],
    }),
    getAccounts: build.query<Account[], void>({
      query: () => '/accounts',
      extraOptions: { schema: z.array(accountSchema) },
      providesTags: ['Finance'],
    }),
    getCards: build.query<ApiCard[], void>({
      query: () => '/cards',
      extraOptions: { schema: z.array(cardSchema) },
      providesTags: ['Finance'],
    }),
    getBudgets: build.query<ApiBudget[], string | void>({
      query: (month) => ({ url: '/budgets', params: { month: month ?? undefined } }),
      extraOptions: { schema: z.array(budgetSchema) },
      providesTags: ['Finance'],
    }),
    getAlerts: build.query<ApiAlert[], void>({
      query: () => '/alerts',
      extraOptions: { schema: alertListSchema },
      providesTags: ['Finance'],
    }),
    putBudgets: build.mutation<ApiBudget[], { month?: string; changes: BudgetChange[] }>({
      query: ({ month, changes }) => ({ url: '/budgets', method: 'PUT', params: { month }, body: changes }),
      extraOptions: { schema: z.array(budgetSchema) },
      invalidatesTags: ['Finance'],
    }),
    createTransaction: build.mutation<TransactionResult, TransactionInput>({
      query: (body) => ({ url: '/transactions', method: 'POST', body, idempotent: true }),
      extraOptions: { schema: transactionResultSchema },
      invalidatesTags: ['Finance'],
    }),
    updateTransaction: build.mutation<TransactionResult, { id: string; changes: Partial<TransactionInput> }>({
      query: ({ id, changes }) => ({ url: `/transactions/${id}`, method: 'PATCH', body: changes }),
      extraOptions: { schema: transactionResultSchema },
      invalidatesTags: ['Finance'],
    }),
    deleteTransaction: build.mutation<null, string>({
      query: (id) => ({ url: `/transactions/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Finance'],
    }),
    createRecurringTransaction: build.mutation<unknown, RecurringTransactionInput>({
      query: (body) => ({ url: '/recurring-transactions', method: 'POST', body, idempotent: true }),
      extraOptions: { schema: recurringTransactionResultSchema },
      invalidatesTags: ['Finance'],
    }),
  }),
});

export const {
  useGetDashboardQuery,
  useGetMovementsQuery,
  useGetTransactionQuery,
  useGetCategoriesQuery,
  useGetAccountsQuery,
  useGetCardsQuery,
  useGetBudgetsQuery,
  useGetAlertsQuery,
  usePutBudgetsMutation,
  useCreateTransactionMutation,
  useUpdateTransactionMutation,
  useDeleteTransactionMutation,
  useCreateRecurringTransactionMutation,
} = api;
