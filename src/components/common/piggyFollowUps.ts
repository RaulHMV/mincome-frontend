import { ChartPie, CreditCard, PiggyBank, TrendingUp, type LucideIcon } from 'lucide-react';
import type { PiggyBlock } from './piggyBlockTypes';

/** Claves de traducción (namespace `piggy`) para empezar la plática. */
export const STARTERS: { key: string; icon: LucideIcon }[] = [
  { key: 'starters.savings', icon: PiggyBank },
  { key: 'starters.spendingByCategory', icon: ChartPie },
  { key: 'starters.nextCardDue', icon: CreditCard },
  { key: 'starters.netWorthGrowth', icon: TrendingUp },
];

/** Claves de traducción (namespace `piggy`) para seguir la plática según el último bloque. */
export const FOLLOW_UPS: Partial<Record<PiggyBlock['type'], string[]>> = {
  monthSummary: ['followUps.topSpending', 'followUps.lastMonth'],
  spendingByCategory: ['followUps.lastMonth', 'followUps.budgetsStatus'],
  movements: ['starters.spendingByCategory', 'followUps.lastMonth'],
  budgets: ['followUps.topSpending', 'starters.savings'],
  cards: ['followUps.bestCardToday', 'followUps.upcomingPayments'],
  calendarEvents: ['followUps.affordPayments'],
  accounts: ['starters.netWorthGrowth'],
  balanceProjection: ['followUps.upcomingPayments', 'starters.savings'],
};
