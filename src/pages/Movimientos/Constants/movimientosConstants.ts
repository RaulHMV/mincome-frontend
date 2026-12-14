import type {
  MovimientosTab,
  NewOperationFlowType,
  RecurrenceOption,
} from '../types/movimientos.types';

export const MOVIMIENTOS_TABS: readonly MovimientosTab[] = [
  'Todos',
  'Gastos',
  'Ingresos',
  'Ahorros',
] as const;

export const MOVIMIENTOS_PAGE_SIZE = 10;

export const NEW_OPERATION_TABS: readonly { id: NewOperationFlowType; labelKey: string }[] = [
  { id: 'gasto', labelKey: 'form.tabs.gasto' },
  { id: 'ingreso', labelKey: 'form.tabs.ingreso' },
] as const;

export const RECURRENCE_OPTIONS: readonly RecurrenceOption[] = [
  'Puntual',
  'Quincenal',
  'Mensual',
] as const;
