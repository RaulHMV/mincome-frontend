import type { ApiCard } from '../../../lib/api/schemas';

const mxnNumberFormatter = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formatea importes numéricos en pesos mexicanos ($0,000.00). */
export function formatCurrencyMXN(value: number): string {
  return `$${mxnNumberFormatter.format(value)}`;
}

/** Etiqueta de una tarjeta en el selector de gasto, con lo que tiene disponible. */
export function cardExpenseOptionLabel(card: ApiCard): string {
  const name = [card.bank, card.alias].filter(Boolean).join(' · ');
  const digits = card.last4 ? ` •••• ${card.last4}` : '';
  if (card.type === 'credit') {
    return `${name}${digits} (Crédito - Disp: ${formatCurrencyMXN(Math.max(0, card.availableCredit ?? 0))})`;
  }
  return `${name}${digits} (Débito - Disp: ${formatCurrencyMXN(Math.max(0, card.balance ?? 0))})`;
}

/** Extrae el nombre de la meta eliminando prefijos de abono o retiro para redirigir a Apartados. */
export function extractMetaNameFromSavingsConcept(concept: string): string {
  return concept.replace(/^(Abono a|Retiro de)\s+/i, '').trim();
}

