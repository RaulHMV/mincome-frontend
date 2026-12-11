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

export const NEW_OPERATION_TABS: readonly { id: NewOperationFlowType; label: string }[] = [
  { id: 'gasto', label: 'Gasto' },
  { id: 'ingreso', label: 'Ingreso' },
] as const;

export const RECURRENCE_OPTIONS: readonly RecurrenceOption[] = [
  'Puntual',
  'Quincenal',
  'Mensual',
] as const;
