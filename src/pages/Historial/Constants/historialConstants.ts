import type { PaymentMethod, TxType } from '../../../types';
import type {
  HistorialAdvancedFilters,
  HistorialPeriodo,
} from '../types/historial.types';

export const HISTORIAL_PAGE_SIZE = 8;

export const EMPTY_HISTORIAL_FILTERS: HistorialAdvancedFilters = {
  from: '',
  to: '',
  category: 'todas',
  type: 'todos',
  method: 'todos',
  min: '',
  max: '',
};

export const PERIODO_OPTIONS: ReadonlyArray<{
  id: HistorialPeriodo;
  labelKey: string;
}> = [
  { id: 'mes', labelKey: 'periods.currentMonth' },
  { id: '3meses', labelKey: 'periods.last3Months' },
  { id: 'año', labelKey: 'periods.thisYear' },
  { id: 'todo', labelKey: 'periods.all' },
] as const;

export const METHOD_FILTER_OPTIONS: ReadonlyArray<{
  value: 'todos' | PaymentMethod;
  labelKey: string;
}> = [
  { value: 'todos', labelKey: 'methods.all' },
  { value: 'Efectivo', labelKey: 'methods.cash' },
  { value: 'Débito', labelKey: 'methods.debit' },
  { value: 'Crédito', labelKey: 'methods.credit' },
] as const;

export const TYPE_FILTER_OPTIONS: ReadonlyArray<{
  value: 'todos' | TxType;
  labelKey: string;
}> = [
  { value: 'todos', labelKey: 'types.all' },
  { value: 'ingreso', labelKey: 'types.income' },
  { value: 'gasto', labelKey: 'types.expense' },
  { value: 'ahorro', labelKey: 'types.savings' },
] as const;

export const HISTORIAL_INPUT_CLS =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm outline-none focus:border-[#202B33] focus:ring-1 focus:ring-[#202B33] transition';

export const HISTORIAL_LABEL_CLS =
  'mb-1 block text-xs font-semibold text-slate-600';
