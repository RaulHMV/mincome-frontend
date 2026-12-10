import { ChartPie, CreditCard, PiggyBank, TrendingUp, type LucideIcon } from 'lucide-react';
import type { PiggyBlock } from './piggyBlockTypes';

/** Preguntas para empezar la plática: las tarjetas de la bienvenida. */
export const STARTERS: { question: string; icon: LucideIcon }[] = [
  { question: '¿Cuánto puedo ahorrar este mes?', icon: PiggyBank },
  { question: 'Resume mis gastos por categoría', icon: ChartPie },
  { question: '¿Qué tarjeta vence primero?', icon: CreditCard },
  { question: '¿Cómo ha crecido mi patrimonio?', icon: TrendingUp },
];

/** Preguntas para seguir la plática según lo último que mostró Piggy. */
export const FOLLOW_UPS: Partial<Record<PiggyBlock['type'], string[]>> = {
  monthSummary: ['¿En qué gasto más?', '¿Y el mes pasado?'],
  spendingByCategory: ['¿Y el mes pasado?', '¿Cómo van mis presupuestos?'],
  movements: ['Resume mis gastos por categoría', '¿Y el mes pasado?'],
  budgets: ['¿En qué gasto más?', '¿Cuánto puedo ahorrar este mes?'],
  cards: ['¿Qué tarjeta me conviene usar hoy?', '¿Qué pagos vienen?'],
  calendarEvents: ['¿Me alcanza para todos mis pagos?'],
  accounts: ['¿Cómo ha crecido mi patrimonio?'],
  balanceProjection: ['¿Qué pagos vienen?', '¿Cuánto puedo ahorrar este mes?'],
};
