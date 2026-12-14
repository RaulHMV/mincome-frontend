import i18n from '../../i18n';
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
      return { ...base, type: 'ingreso', concept: m.title, category: m.category?.name ?? i18n.t('errors:movements.fallbackIncome') };
    case 'expense':
      return { ...base, type: 'gasto', concept: m.title, category: m.category?.name ?? i18n.t('errors:movements.fallbackExpense') };
    case 'pocketDeposit':
      return { ...base, type: 'ahorro', concept: i18n.t('errors:movements.pocketDeposit', { title: m.title }), category: i18n.t('errors:movements.categorySavings') };
    case 'pocketWithdrawal':
      return { ...base, type: 'ahorro', tipo: 'Retiro Ahorro', concept: i18n.t('errors:movements.pocketWithdrawal', { title: m.title }), category: i18n.t('errors:movements.categorySavings') };
    case 'transfer':
      return {
        ...base,
        type: 'gasto',
        tipo: 'Traspaso',
        concept:
          m.destinationAccount?.type === 'credit'
            ? i18n.t('errors:movements.cardPayment', { title: m.title })
            : i18n.t('errors:movements.transferTo', { title: m.title }),
        category: i18n.t('errors:movements.categoryTransfer'),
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

const daysText = (days: number) => {
  if (days <= 0) return i18n.t('errors:alerts.daysToday');
  if (days === 1) return i18n.t('errors:alerts.daysTomorrow');
  return i18n.t('errors:alerts.daysIn', { count: days });
};

/** Una alerta de `GET /alerts` como texto para la campana del header. */
export function alertToMessage(alert: ApiAlert): AlertMessage {
  const base = { id: alert.id, isRead: alert.isRead };
  switch (alert.type) {
    case 'budget':
      return alert.alertLevel === 'exceeded'
        ? {
            ...base,
            severity: 'danger',
            message: i18n.t('errors:alerts.budgetExceeded', {
              category: alert.category.name,
              percentage: Math.round(alert.percentage),
            }),
          }
        : {
            ...base,
            severity: 'warning',
            message: i18n.t('errors:alerts.budgetWarning', {
              category: alert.category.name,
              percentage: Math.round(alert.percentage),
            }),
          };
    case 'cardPayment':
      return {
        ...base,
        severity: alert.daysLeft <= 3 ? 'danger' : 'warning',
        message: i18n.t('errors:alerts.cardPayment', {
          amount: formatMXN(alert.amount),
          card: cardLabel(alert.card),
          dueDate: formatDate(alert.dueDate),
          when: daysText(alert.daysLeft),
        }),
      };
    case 'pocketGoal':
      return {
        ...base,
        severity: 'warning',
        message: i18n.t('errors:alerts.pocketGoal', {
          pocket: alert.pocket.name,
          when: daysText(alert.daysLeft),
          progress: Math.round(alert.progress),
        }),
      };
  }
}
