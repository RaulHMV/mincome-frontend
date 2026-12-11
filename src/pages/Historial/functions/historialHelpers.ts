import type { MovementKind } from '../../../lib/api/schemas';
import { currentMonth, daysAgoIso, monthRange, todayIso } from '../../../lib/dates';
import type { MovementFilters } from '../../../store/api';
import type { PaymentMethod, TxType } from '../../../types';
import type { HistorialAdvancedFilters, HistorialPeriodo } from '../types/historial.types';

const KINDS_BY_TYPE: Record<TxType, MovementKind[]> = {
  ingreso: ['income'],
  gasto: ['expense'],
  ahorro: ['pocketDeposit', 'pocketWithdrawal'],
};

const ACCOUNT_TYPE_BY_METHOD: Record<PaymentMethod, MovementFilters['accountType']> = {
  Efectivo: 'cash',
  Débito: 'debit',
  Crédito: 'credit',
};

/** El periodo rápido como rango de fechas (el back filtra con `from` y `to`). */
export function periodoRange(periodo: HistorialPeriodo): { from?: string; to?: string } {
  if (periodo === 'mes') return monthRange(currentMonth());
  if (periodo === '3meses') return { from: daysAgoIso(90), to: todayIso() };
  if (periodo === 'año') {
    const year = todayIso().slice(0, 4);
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }
  return {};
}

const later = (a?: string, b?: string) => (!a ? b : !b ? a : a > b ? a : b);
const earlier = (a?: string, b?: string) => (!a ? b : !b ? a : a < b ? a : b);

function toAmount(raw: string): number | undefined {
  if (raw.trim() === '') return undefined;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

interface BuildFiltersParams {
  searchTerm: string;
  periodo: HistorialPeriodo;
  filters: HistorialAdvancedFilters;
  /** `?cardId=` / `?accountId=` / `?cuenta=` desde Mis Tarjetas. */
  cardId: string | null;
  accountId: string | null;
  cuentaFiltro: string | null;
  page: number;
  pageSize: number;
}

/** Junta búsqueda, periodo y filtros avanzados en los query params de `GET /movements`. */
export function buildMovementFilters({
  searchTerm,
  periodo,
  filters,
  cardId,
  accountId,
  cuentaFiltro,
  page,
  pageSize,
}: BuildFiltersParams): MovementFilters {
  const range = periodoRange(periodo);
  // Periodo y fechas avanzadas se combinan: gana el rango más estrecho.
  const from = later(range.from, filters.from || undefined);
  const to = earlier(range.to, filters.to || undefined);
  // Sin id, el nombre de la tarjeta se busca como texto (el back busca también en la cuenta).
  const q = [searchTerm.trim(), !cardId && !accountId ? (cuentaFiltro ?? '').trim() : '']
    .filter(Boolean)
    .join(' ');

  return {
    q: q || undefined,
    from,
    to,
    kind: filters.type === 'todos' ? undefined : KINDS_BY_TYPE[filters.type],
    categoryId: filters.category === 'todas' ? undefined : Number(filters.category),
    accountType: filters.method === 'todos' ? undefined : ACCOUNT_TYPE_BY_METHOD[filters.method],
    cardId: cardId ?? undefined,
    accountId: accountId ?? undefined,
    minAmount: toAmount(filters.min),
    maxAmount: toAmount(filters.max),
    page,
    pageSize,
  };
}
