import type { LucideIcon } from 'lucide-react';

export type ChartPeriod = '6m' | '1y';

export type BudgetStatus = 'warning' | 'danger' | 'ok';

export interface MetricItem {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
}

export interface ChartBarItem {
  month: string;
  /** Alto de la barra, de 0 a 100. */
  heightPct: number;
  active: boolean;
  amount: string;
}

export interface BudgetItem {
  id: string;
  categoryId: number;
  name: string;
  icon: LucideIcon;
  limit: number;
  spent: number;
  pct: number;
  status: BudgetStatus;
}

/** Una fila del modal "Ajustar límites"; `limit` es null si la categoría no tiene presupuesto. */
export interface BudgetLimitRow {
  categoryId: number;
  name: string;
  icon: LucideIcon;
  limit: number | null;
}

export interface RecentTransactionItem {
  id: string;
  name: string;
  category: string;
  date: string;
  amount: string;
  tone: string;
  icon: LucideIcon;
}

