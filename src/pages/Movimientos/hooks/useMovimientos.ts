import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MovementKind } from '../../../lib/api/schemas';
import { movementToTransaction } from '../../../lib/api/view-models';
import { currentMonth, monthRange } from '../../../lib/dates';
import {
  apiErrorMessage,
  apiFieldErrors,
  useDeleteTransactionMutation,
  useGetMovementsQuery,
  useUpdateTransactionMutation,
} from '../../../store/api';
import type { Transaction } from '../../../types';
import { MOVIMIENTOS_PAGE_SIZE } from '../Constants/movimientosConstants';
import type { MovimientosTab } from '../types/movimientos.types';

const KINDS_BY_TAB: Record<MovimientosTab, MovementKind[] | undefined> = {
  Todos: undefined,
  Gastos: ['expense'],
  Ingresos: ['income'],
  Ahorros: ['pocketDeposit', 'pocketWithdrawal'],
};

export interface TransactionEdit {
  concept: string;
  amount: number;
  date: string;
  categoryId: number;
}

/** Movimientos: pestañas, paginación y KPIs del mes desde `GET /movements`; editar y borrar transacciones. */
export function useMovimientos() {
  const { t } = useTranslation('movimientos');
  const [filter, setFilter] = useState<MovimientosTab>('Todos');
  const [page, setPage] = useState(1);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editFieldErrors, setEditFieldErrors] = useState<Record<string, string>>({});

  const list = useGetMovementsQuery({ kind: KINDS_BY_TAB[filter], page, pageSize: MOVIMIENTOS_PAGE_SIZE });
  // Los KPIs son del mes en curso, sin importar la pestaña.
  const monthSummary = useGetMovementsQuery({ ...monthRange(currentMonth()), pageSize: 1 });

  const [updateTransaction, { isLoading: isSavingEdit }] = useUpdateTransactionMutation();
  const [deleteTransaction, { isLoading: isDeleting }] = useDeleteTransactionMutation();

  const visible = useMemo(() => (list.data?.items ?? []).map(movementToTransaction), [list.data]);
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / MOVIMIENTOS_PAGE_SIZE));
  const current = Math.min(page, pages);

  const summary = monthSummary.data?.summary;
  const totals = {
    totalIngreso: summary?.income ?? 0,
    totalGasto: summary?.expense ?? 0,
    totalAhorro: summary?.pocketDeposits ?? 0,
  };

  const handleFilterChange = (tab: MovimientosTab) => {
    setFilter(tab);
    setPage(1);
  };

  const handleEdit = (tx: Transaction) => {
    setActionError(null);
    setEditFieldErrors({});
    setEditingTx(tx);
  };

  const handleSaveEdit = async (changes: TransactionEdit) => {
    if (!editingTx) return;
    setActionError(null);
    setEditFieldErrors({});
    try {
      await updateTransaction({ id: editingTx.id, changes }).unwrap();
      setEditingTx(null);
    } catch (error) {
      setActionError(apiErrorMessage(error, t('errors.saveChanges')));
      setEditFieldErrors(apiFieldErrors(error));
    }
  };

  const handleDeleteRequest = (id: string) => {
    setActionError(null);
    setDeletingTx(visible.find((item) => item.id === id) ?? null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setActionError(null);
    try {
      await deleteTransaction(deletingTx.id).unwrap();
      setDeletingTx(null);
      // Si era el último de la página, regresa una.
      if (visible.length === 1 && current > 1) setPage(current - 1);
    } catch (error) {
      setActionError(apiErrorMessage(error, t('errors.deleteMovement')));
    }
  };

  return {
    totals,
    filter,
    current,
    pages,
    visible,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    loadError: list.error ? apiErrorMessage(list.error, t('errors.loadMovements')) : null,
    retry: () => void list.refetch(),
    editingTx,
    deletingTx,
    actionError,
    editFieldErrors,
    isSavingEdit,
    isDeleting,
    setPage,
    setEditingTx,
    setDeletingTx,
    handleFilterChange,
    handleEdit,
    handleSaveEdit,
    handleDeleteRequest,
    handleConfirmDelete,
  };
}
