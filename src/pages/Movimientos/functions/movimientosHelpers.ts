import i18n, { getLocale } from '../../../i18n';
import type { ApiCard } from '../../../lib/api/schemas';

/** Formatea importes numéricos en pesos mexicanos ($0,000.00). */
export function formatCurrencyMXN(value: number): string {
  const formatted = new Intl.NumberFormat(getLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `$${formatted}`;
}

/** Etiqueta de una tarjeta en el selector de gasto, con lo que tiene disponible. */
export function cardExpenseOptionLabel(card: ApiCard): string {
  const name = [card.bank, card.alias].filter(Boolean).join(' · ');
  const digits = card.last4 ? ` •••• ${card.last4}` : '';
  const label = `${name}${digits}`;
  if (card.type === 'credit') {
    return i18n.t('movimientos:form.cardOptionCredit', {
      label,
      amount: formatCurrencyMXN(Math.max(0, card.availableCredit ?? 0)),
    });
  }
  return i18n.t('movimientos:form.cardOptionDebit', {
    label,
    amount: formatCurrencyMXN(Math.max(0, card.balance ?? 0)),
  });
}


