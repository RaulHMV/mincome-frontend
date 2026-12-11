import type { BankCard, Budget, PaymentMethod, Transaction } from '../../types';
import { formatDate, formatMXN } from '../utils';
import type { ApiAlert, ApiBudget, ApiCard, Movement } from './schemas';

/*
 * Convierten lo que manda la API a los tipos que ya usan las pantallas
 * (src/types), para no reescribir todos los componentes.
 */

export const METHOD_BY_ACCOUNT: Record<Movement['account']['type'], PaymentMethod> = {
  cash: 'Efectivo',
  debit: 'Débito',
  credit: 'Crédito',
};

export function cardLabel(card: { alias: string; last4: string | null }): string {
  return card.last4 ? `${card.alias} ••${card.last4}` : card.alias;
}

/** Una fila de `GET /movements` como la espera la tabla de movimientos. */
export function movementToTransaction(m: Movement): Transaction {
  const base = {
    id: m.id,
    date: m.date,
    amount: m.amount,
    recurring: false,
    method: METHOD_BY_ACCOUNT[m.account.type],
    cuenta: m.card ? cardLabel(m.card) : m.account.name,
    kind: m.kind,
    categoryId: m.category?.id,
    pocketId: m.pocket?.id,
    pocketName: m.pocket?.name,
  };
  switch (m.kind) {
    case 'income':
      return { ...base, type: 'ingreso', concept: m.title, category: m.category?.name ?? 'Ingreso' };
    case 'expense':
      return { ...base, type: 'gasto', concept: m.title, category: m.category?.name ?? 'Gasto' };
    case 'pocketDeposit':
      return { ...base, type: 'ahorro', concept: `Abono a ${m.title}`, category: 'Ahorro' };
    case 'pocketWithdrawal':
      return { ...base, type: 'ahorro', tipo: 'Retiro Ahorro', concept: `Retiro de ${m.title}`, category: 'Ahorro' };
    case 'transfer':
      return {
        ...base,
        type: 'gasto',
        tipo: 'Traspaso',
        concept: m.destinationAccount?.type === 'credit' ? `Pago tarjeta ${m.title}` : `Traspaso a ${m.title}`,
        category: 'Traspaso',
      };
  }
}

/** Solo los ingresos y gastos son transacciones: se editan y borran desde Movimientos. */
export function isEditableTransaction(tx: Transaction): boolean {
  return !tx.kind || tx.kind === 'income' || tx.kind === 'expense';
}

/** Una tarjeta de `GET /cards` como la esperan los selectores de tarjeta. */
export function cardToBankCard(card: ApiCard): BankCard {
  return {
    id: card.id,
    alias: card.alias,
    bank: card.bank ?? '',
    last4: card.last4 ?? '',
    kind: card.type === 'credit' ? 'Crédito' : 'Débito',
    limit: card.creditLimit ?? 0,
    used: card.usedCredit ?? 0,
    balance: card.balance ?? undefined,
    cutDay: card.cutoffDay ?? 1,
    dueDay: card.dueDay ?? 1,
    accountId: card.accountId,
    nextCutoffDate: card.nextCutoffDate,
    nextDueDate: card.nextDueDate,
    paymentToAvoidInterest: card.paymentToAvoidInterest,
  };
}

/** Un presupuesto de la API como el que usa la vista previa de Nueva operación. */
export function apiBudgetToBudget(budget: ApiBudget): Budget {
  return {
    category: budget.category.name,
    limit: budget.limit,
    spent: budget.spent,
    umbralAlerta: budget.alertThreshold,
  };
}

export interface AlertMessage {
  id: string;
  severity: 'danger' | 'warning';
  message: string;
  isRead: boolean;
}

const daysText = (days: number) => (days <= 0 ? 'hoy' : days === 1 ? 'mañana' : `en ${days} días`);

/** Una alerta de `GET /alerts` como texto para la campana del header. */
export function alertToMessage(alert: ApiAlert): AlertMessage {
  const base = { id: alert.id, isRead: alert.isRead };
  switch (alert.type) {
    case 'budget':
      return alert.alertLevel === 'exceeded'
        ? { ...base, severity: 'danger', message: `Rebasaste tu presupuesto de ${alert.category.name} (${Math.round(alert.percentage)}%).` }
        : { ...base, severity: 'warning', message: `Llevas ${Math.round(alert.percentage)}% de tu presupuesto de ${alert.category.name}.` };
    case 'cardPayment':
      return {
        ...base,
        severity: alert.daysLeft <= 3 ? 'danger' : 'warning',
        message: `Paga ${formatMXN(alert.amount)} de ${cardLabel(alert.card)} antes del ${formatDate(alert.dueDate)} (vence ${daysText(alert.daysLeft)}).`,
      };
    case 'pocketGoal':
      return {
        ...base,
        severity: 'warning',
        message: `Tu meta ${alert.pocket.name} vence ${daysText(alert.daysLeft)} y va en ${Math.round(alert.progress)}%.`,
      };
  }
}
