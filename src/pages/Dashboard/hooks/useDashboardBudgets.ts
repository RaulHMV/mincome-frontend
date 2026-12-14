import { useEffect, useMemo, useState } from 'react';
import i18n from '../../../i18n';
import type { ApiBudget } from '../../../lib/api/schemas';
import { iconFor } from '../../../lib/category-icons';
import {
  apiErrorMessage,
  useGetCategoriesQuery,
  usePutBudgetsMutation,
  type BudgetChange,
} from '../../../store/api';
import type { BudgetItem, BudgetLimitRow, BudgetStatus } from '../types/dashboard.types';

export type BudgetFieldErrors = Record<string, string>;

const STATUS_BY_ALERT: Record<ApiBudget['alertLevel'], BudgetStatus> = {
  none: 'ok',
  warning: 'warning',
  exceeded: 'danger',
};

/** Presupuestos del mes (de `GET /dashboard`) y el modal "Ajustar límites" (`PUT /budgets`). */
export function useDashboardBudgets(apiBudgets: ApiBudget[], month: string | undefined) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [putBudgets, { isLoading: isSaving }] = usePutBudgetsMutation();
  const { data: categories = [] } = useGetCategoriesQuery(undefined, { skip: !isModalOpen });

  const budgets: BudgetItem[] = useMemo(
    () =>
      apiBudgets
        .filter((b) => b.isActive)
        .map((b) => ({
          id: b.id,
          categoryId: b.category.id,
          name: b.category.name,
          icon: iconFor(b.category.icon),
          limit: b.limit,
          spent: b.spent,
          pct: Math.round(b.percentage),
          status: STATUS_BY_ALERT[b.alertLevel],
        })),
    [apiBudgets],
  );

  /** Una fila por categoría de gasto: con su límite si ya tiene presupuesto, vacía si no. */
  const limitRows: BudgetLimitRow[] = useMemo(() => {
    const rows = new Map<number, BudgetLimitRow>();
    for (const b of budgets) {
      rows.set(b.categoryId, { categoryId: b.categoryId, name: b.name, icon: b.icon, limit: b.limit });
    }
    for (const c of categories) {
      if (c.isActive && c.appliesTo !== 'income' && !rows.has(c.id)) {
        rows.set(c.id, { categoryId: c.id, name: c.name, icon: iconFor(c.icon), limit: null });
      }
    }
    return [...rows.values()];
  }, [budgets, categories]);

  useEffect(() => {
    document.body.style.overflow = isModalOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isModalOpen]);

  const openModal = () => {
    setSaveError(null);
    setIsModalOpen(true);
  };
  const closeModal = () => setIsModalOpen(false);

  /** Manda solo lo que cambió. Vaciar el monto de una categoría quita su presupuesto. */
  const saveBudgets = async (values: Array<{ categoryId: number; limit: number | null }>) => {
    const changes: BudgetChange[] = [];
    for (const { categoryId, limit } of values) {
      const before = limitRows.find((row) => row.categoryId === categoryId)?.limit ?? null;
      if (limit === before) continue;
      changes.push(limit === null ? { categoryId, isActive: false } : { categoryId, limit, isActive: true });
    }
    if (changes.length === 0) {
      setIsModalOpen(false);
      return;
    }
    setSaveError(null);
    try {
      await putBudgets({ month, changes }).unwrap();
      setIsModalOpen(false);
    } catch (error) {
      setSaveError(apiErrorMessage(error, i18n.t('dashboard:limitsModal.saveError')));
    }
  };

  return { budgets, limitRows, isModalOpen, openModal, closeModal, saveBudgets, isSaving, saveError };
}
