import { getLocale } from '../../../i18n';

/** Días de la semana (lunes a domingo) formateados con Intl según el idioma activo. */
export function getWeekDays(locale = getLocale()): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  // 2024-01-01 fue lunes
  return Array.from({ length: 7 }, (_, i) =>
    formatter.format(new Date(2024, 0, 1 + i)).replace(/\.$/, '').toUpperCase(),
  );
}

export const CALENDAR_LEGEND_KEYS = {
  incomes: 'legend.incomes',
  expenses: 'legend.expenses',
} as const;
