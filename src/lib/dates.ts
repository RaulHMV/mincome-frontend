/** Fechas locales del dispositivo en el formato de la API (AAAA-MM-DD y AAAA-MM). */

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
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
}

/** "dic" para un mes AAAA-MM. */
export function shortMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const label = new Date(year, monthNumber - 1, 1).toLocaleDateString('es-MX', { month: 'short' });
  return label.replace('.', '').replace(/^./, (c) => c.toUpperCase());
}

/** Primer y último día de un mes AAAA-MM. */
export function monthRange(month: string): { from: string; to: string } {
  const [year, monthNumber] = month.split('-').map(Number);
  return { from: `${month}-01`, to: toIsoDate(new Date(year, monthNumber, 0)) };
}
