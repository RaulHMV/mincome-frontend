import type { LucideIcon } from 'lucide-react';
import { CATEGORY_ICON_MAP } from '../Constants/dashboardConstants';
import type { BudgetStatus, ChartBarItem, ChartPeriod } from '../types/dashboard.types';

const SHORT_MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/** Calcula el porcentaje consumido de un presupuesto respecto a su límite. */
export function calculateBudgetPercentage(spent: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.round((spent / limit) * 100);
}

/** Determina el estado del presupuesto: normal (<80%), advertencia (>=80%) o sobregiro (>=100%). */
export function getBudgetStatus(pct: number): BudgetStatus {
  if (pct >= 100) return 'danger';
  if (pct >= 80) return 'warning';
  return 'ok';
}

/** Devuelve la clase de color de barra según el estado del presupuesto. */
export function getBudgetBarColor(status: BudgetStatus): string {
  return status === 'danger' ? 'bg-rose-500' : status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500';
}

/** "$16k", "$1.2M": etiquetas cortas para el eje de la gráfica. */
export function formatCompactMXN(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${sign}$${Math.round(abs)}`;
}

/** Redondea hacia arriba a un número "bonito" (1, 2, 2.5, 5 × 10^n) para el tope del eje. */
function niceCeil(value: number): number {
  if (value <= 0) return 1000;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * magnitude >= value) ?? 10;
  return step * magnitude;
}

/**
 * Barras de la gráfica de patrimonio a partir de `netWorthHistory` (del más viejo al más
 * nuevo): los últimos 6 o 12 meses, con el eje escalado al mayor valor.
 */
export function buildNetWorthChart(
  history: Array<{ month: string; netWorth: number }>,
  period: ChartPeriod,
  shortLabel: (month: string) => string,
): { bars: ChartBarItem[]; levels: string[] } {
  const points = history.slice(period === '6m' ? -6 : -12);
  const top = niceCeil(Math.max(0, ...points.map((p) => p.netWorth)));
  const levels = [1, 2 / 3, 1 / 3, 0].map((f) => formatCompactMXN(top * f));
  const bars = points.map((p, index) => ({
    month: shortLabel(p.month),
    heightPct: p.netWorth > 0 ? Math.max(2, Math.min(100, (p.netWorth / top) * 100)) : 0,
    active: index === points.length - 1,
    amount: `$${Math.round(p.netWorth).toLocaleString('es-MX')}`,
  }));
  return { bars, levels };
}

/** Formatea montos numéricos al formato local mexicano. */
export function formatBudgetAmount(value: number): string {
  return value.toLocaleString('es-MX');
}

/** Formatea importes en pesos mexicanos con 2 decimales ($0,000.00). */
export function formatCurrencyMXN(value: number): string {
  return `$${value.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Resuelve el ícono de Lucide asociado a una categoría de movimiento o presupuesto. */
export function getCategoryIcon(category: string): LucideIcon {
  return CATEGORY_ICON_MAP[category] ?? CATEGORY_ICON_MAP.Otro;
}

/** Formatea fecha ISO (YYYY-MM-DD) a formato corto legible (ej. 24 Oct). */
export function formatTransactionDate(dateIso: string): string {
  const parts = dateIso.split('-');
  if (parts.length !== 3) return dateIso;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthLabel = SHORT_MONTHS[monthIdx];
  if (!monthLabel || Number.isNaN(day)) return dateIso;
  return `${day} ${monthLabel}`;
}
