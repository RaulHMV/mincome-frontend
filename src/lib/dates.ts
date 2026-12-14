/** Fechas locales del dispositivo en el formato de la API (AAAA-MM-DD y AAAA-MM). */

import { getLocale } from '../i18n';

const pad = (n: number) => String(n).padStart(2, '0');

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Hoy, en la zona del dispositivo. */
export function todayIso(): string {
  return toIsoDate(new Date());
}

/** El mes de hoy: AAAA-MM. */
export function currentMonth(): string {
  return todayIso().slice(0, 7);
}

/** Fecha ISO de hace `days` días. */
export function daysAgoIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toIsoDate(date);
}

/** "diciembre de 2026" para un mes AAAA-MM. */
export function monthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' });
}

/** "dic" para un mes AAAA-MM. */
export function shortMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const label = new Date(year, monthNumber - 1, 1).toLocaleDateString(getLocale(), { month: 'short' });
  return label.replace('.', '').replace(/^./, (c) => c.toUpperCase());
}

/** Primer y último día de un mes AAAA-MM. */
export function monthRange(month: string): { from: string; to: string } {
  const [year, monthNumber] = month.split('-').map(Number);
  return { from: `${month}-01`, to: toIsoDate(new Date(year, monthNumber, 0)) };
}

/** Días de hoy a una fecha AAAA-MM-DD (0 si es hoy, negativo si ya pasó). */
export function daysUntil(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / 86_400_000);
}

/** Días hasta la próxima vez que llegue ese día del mes (hoy cuenta como 0). */
export function daysUntilDayOfMonth(day: number): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let target = new Date(now.getFullYear(), now.getMonth(), day);
  if (target < today) target = new Date(now.getFullYear(), now.getMonth() + 1, day);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}
