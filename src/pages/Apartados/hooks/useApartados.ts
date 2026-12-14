import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import type { Pocket } from '../../../lib/api/schemas';
import { formatMXN } from '../../../lib/utils';
import {
  apiErrorMessage,
  useCreatePocketMutation,
  useGetAccountsQuery,
  useGetDashboardQuery,
  useGetPocketsQuery,
  useMovePocketMutation,
  useReleasePocketMutation,
  useUpdatePocketMutation,
} from '../../../store/api';
import type { Goal, GoalIcon } from '../../../types';
import { GOAL_ICON_MAP, MAX_GOAL_NAME_LENGTH, MAX_GOALS } from '../Constants/apartadosConstants';
import type { AccountOption, TransferDialogState, TransferMode } from '../types/apartados.types';

/** Un apartado de la API como lo pintan las tarjetas de metas. */
function pocketToGoal(pocket: Pocket): Goal {
  const icon = pocket.icon && pocket.icon in GOAL_ICON_MAP ? (pocket.icon as GoalIcon) : 'ahorro';
  return { id: pocket.id, name: pocket.name, saved: pocket.balance, target: pocket.targetAmount ?? 0, icon };
}

function parseNumericInput(raw: string): number {
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function hasDuplicateGoalName(goals: Goal[], name: string, excludeId?: string): boolean {
  const normalized = name.trim().toLowerCase();
  return goals.some((g) => g.id !== excludeId && g.name.trim().toLowerCase() === normalized);
}

interface EditGoalDraft {
  goalId: string;
  name: string;
  target: string;
  icon: GoalIcon;
  error: string | null;
}

/** Apartados: `GET /pockets` y `/accounts`; crear, editar, abonar, retirar y liberar contra el API. */
export function useApartados() {
  const { t } = useTranslation('apartados');
  const pocketsQuery = useGetPocketsQuery();
  const accountsQuery = useGetAccountsQuery();
  const dashboardQuery = useGetDashboardQuery();
  const [createPocket, { isLoading: isCreating }] = useCreatePocketMutation();
  const [updatePocket, { isLoading: isUpdating }] = useUpdatePocketMutation();
  const [movePocket, { isLoading: isMoving }] = useMovePocketMutation();
  const [releasePocket, { isLoading: isReleasing }] = useReleasePocketMutation();

  const goals = useMemo(() => (pocketsQuery.data ?? []).map(pocketToGoal), [pocketsQuery.data]);

  /** Efectivo y cuentas de débito: de ahí sale o ahí llega el dinero de un apartado. */
  const accounts: AccountOption[] = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.isActive && a.type !== 'credit')
        .map((a) => ({
          id: a.id,
          label: a.type === 'cash' ? a.name : t('accountSelect.debitLabel', { name: a.name }),
          balance: a.balance,
        }))
        .sort((a, b) => b.balance - a.balance),
    [accountsQuery.data, t],
  );
  const [chosenAccountId, setChosenAccountId] = useState<string | null>(null);
  const accountId = accounts.find((a) => a.id === chosenAccountId)?.id ?? accounts[0]?.id ?? '';
  const selectedAccount = accounts.find((a) => a.id === accountId);

  const summary = dashboardQuery.data?.summary;
  const freeBalance = summary?.freeBalance ?? accounts.reduce((sum, a) => sum + a.balance, 0);
  const totalSaved = summary?.pocketsBalance ?? goals.reduce((sum, g) => sum + g.saved, 0);
  const totalNetWorth = summary?.netWorth ?? freeBalance + totalSaved;

  const isLoading = pocketsQuery.isLoading || accountsQuery.isLoading;
  const loadError = pocketsQuery.error ?? accountsQuery.error;

  const [searchParams, setSearchParams] = useSearchParams();
  const editMetaParam = searchParams.get('editMeta');

  // Estado del modal de transferencia (+ Abonar / - Retirar)
  const [dialog, setDialog] = useState<TransferDialogState>(null);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);

  // Estado del modal "Nueva meta de ahorro"
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createTarget, setCreateTarget] = useState('');
  const [createInitial, setCreateInitial] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<GoalIcon>('ahorro');
  const [createError, setCreateError] = useState<string | null>(null);

  // Estado del modal "Editar meta de ahorro" (soporta apertura manual o por ?editMeta=)
  const [manualEditingGoalId, setManualEditingGoalId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditGoalDraft | null>(null);

  const urlMatchedGoal = useMemo(() => {
    if (!editMetaParam || goals.length === 0) return null;
    const targetParam = editMetaParam.toLowerCase().trim();
    return (
      goals.find((g) => {
        const nameLower = g.name.toLowerCase().trim();
        return (
          nameLower === targetParam ||
          nameLower.includes(targetParam) ||
          targetParam.includes(nameLower)
        );
      }) ?? null
    );
  }, [editMetaParam, goals]);

  const editingGoal = useMemo(() => {
    if (manualEditingGoalId) {
      return goals.find((g) => g.id === manualEditingGoalId) ?? null;
    }
    return urlMatchedGoal;
  }, [goals, manualEditingGoalId, urlMatchedGoal]);

  const activeEditDraft: EditGoalDraft | null = editingGoal
    ? editDraft && editDraft.goalId === editingGoal.id
      ? editDraft
      : {
          goalId: editingGoal.id,
          name: editingGoal.name,
          target: editingGoal.target.toString(),
          icon: editingGoal.icon,
          error: null,
        }
    : null;

  const editName = activeEditDraft?.name ?? '';
  const editTarget = activeEditDraft?.target ?? '';
  const editIcon: GoalIcon = activeEditDraft?.icon ?? 'ahorro';
  const editError = activeEditDraft?.error ?? null;
  const editTargetNum = parseNumericInput(editTarget);

  // Bloqueo total de scroll de fondo cuando cualquier modal esté abierto
  useEffect(() => {
    const isAnyModalOpen = isCreateModalOpen || Boolean(editingGoal) || Boolean(dialog);
    document.body.style.overflow = isAnyModalOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isCreateModalOpen, editingGoal, dialog]);

  const clearEditMetaSearchParam = () => {
    if (searchParams.has('editMeta')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('editMeta');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const openEditModal = (goalToEdit: Goal) => {
    setManualEditingGoalId(goalToEdit.id);
    setEditDraft({
      goalId: goalToEdit.id,
      name: goalToEdit.name,
      target: goalToEdit.target.toString(),
      icon: goalToEdit.icon,
      error: null,
    });
  };

  const closeEditModal = () => {
    setManualEditingGoalId(null);
    setEditDraft(null);
    clearEditMetaSearchParam();
  };

  const updateEditDraft = (patch: Partial<Omit<EditGoalDraft, 'goalId'>>) => {
    if (!editingGoal) return;
    setEditDraft((prev) => {
      const base: EditGoalDraft =
        prev && prev.goalId === editingGoal.id
          ? prev
          : {
              goalId: editingGoal.id,
              name: editingGoal.name,
              target: editingGoal.target.toString(),
              icon: editingGoal.icon,
              error: null,
            };
      return {
        ...base,
        ...patch,
      };
    });
  };

  const handleSaveEdit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingGoal) return;

    const cleanName = editName.trim();
    if (!cleanName) {
      updateEditDraft({ error: t('errors.nameRequired') });
      return;
    }
    if (cleanName.length > MAX_GOAL_NAME_LENGTH) {
      updateEditDraft({
        error: t('errors.nameTooLong', { max: MAX_GOAL_NAME_LENGTH }),
      });
      return;
    }
    if (hasDuplicateGoalName(goals, cleanName, editingGoal.id)) {
      updateEditDraft({ error: t('errors.duplicateOtherName') });
      return;
    }
    if (editTargetNum <= 0) {
      updateEditDraft({ error: t('errors.targetPositive') });
      return;
    }

    try {
      await updatePocket({
        id: editingGoal.id,
        changes: { name: cleanName, targetAmount: editTargetNum, icon: editIcon },
      }).unwrap();
    } catch (error) {
      updateEditDraft({ error: apiErrorMessage(error, t('errors.saveFailed')) });
      return;
    }
    closeEditModal();
  };

  // Transferencias (+ Abonar / - Retirar)
  const activeTransferGoal = dialog ? goals.find((g) => g.id === dialog.goalId) : undefined;
  const transferValue = parseNumericInput(transferAmount);
  const transferMax =
    dialog?.mode === 'abonar' ? (selectedAccount?.balance ?? 0) : (activeTransferGoal?.saved ?? 0);
  // Liberar devuelve todo el saldo: no se captura un monto.
  const isTransferInvalid =
    !selectedAccount ||
    (dialog?.mode === 'liberar' ? transferMax <= 0 : transferValue <= 0 || transferValue > transferMax);

  const openTransferDialog = (goalId: string, mode: TransferMode) => {
    setDialog({ goalId, mode });
    setTransferAmount('');
    setTransferError(null);
  };

  const closeTransferDialog = () => {
    setDialog(null);
    setTransferAmount('');
    setTransferError(null);
  };

  const handleTransferAmountChange = (value: string) => {
    setTransferAmount(value);
    setTransferError(null);
  };

  const confirmTransfer = async () => {
    if (!dialog || !activeTransferGoal) return;
    if (!selectedAccount) {
      setTransferError(t('errors.accountRequired'));
      return;
    }

    try {
      if (dialog.mode === 'liberar') {
        await releasePocket({ id: activeTransferGoal.id, destinationAccountId: selectedAccount.id }).unwrap();
        closeTransferDialog();
        if (editingGoal?.id === activeTransferGoal.id) closeEditModal();
        return;
      }

      if (transferValue <= 0) {
        setTransferError(t('errors.amountPositive'));
        return;
      }
      if (transferValue > transferMax) {
        setTransferError(
          dialog.mode === 'abonar'
            ? t('errors.exceedsAccountBalance', { account: selectedAccount.label, max: formatMXN(transferMax) })
            : t('errors.exceedsGoalSaved', { max: formatMXN(transferMax) }),
        );
        return;
      }
      await movePocket({
        id: activeTransferGoal.id,
        type: dialog.mode === 'abonar' ? 'deposit' : 'withdrawal',
        amount: transferValue,
        accountId: selectedAccount.id,
      }).unwrap();
      closeTransferDialog();
    } catch (error) {
      setTransferError(apiErrorMessage(error, t('errors.transferFailed')));
    }
  };

  /** "Liberar y completar meta": primero se elige a qué cuenta regresa el dinero. */
  const handleReleaseGoal = (goalToRelease: Goal) => openTransferDialog(goalToRelease.id, 'liberar');

  // Crear nueva meta de ahorro
  const isLimitReached = goals.length >= MAX_GOALS;
  const createTargetNum = parseNumericInput(createTarget);
  const createInitialNum = parseNumericInput(createInitial);

  const openCreateModal = () => {
    setCreateName('');
    setCreateTarget('');
    setCreateInitial('');
    setSelectedIcon('ahorro');
    setCreateError(null);
    setIsCreateModalOpen(true);
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setCreateError(null);
  };

  const handleCreateGoal = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (goals.length >= MAX_GOALS) {
      setCreateError(t('errors.maxGoalsReached', { max: MAX_GOALS }));
      return;
    }

    const cleanName = createName.trim();
    if (!cleanName) {
      setCreateError(t('errors.nameRequired'));
      return;
    }
    if (cleanName.length > MAX_GOAL_NAME_LENGTH) {
      setCreateError(t('errors.nameTooLong', { max: MAX_GOAL_NAME_LENGTH }));
      return;
    }
    if (hasDuplicateGoalName(goals, cleanName)) {
      setCreateError(t('errors.duplicateName'));
      return;
    }
    if (createTargetNum <= 0) {
      setCreateError(t('errors.targetPositive'));
      return;
    }
    if (createInitialNum < 0) {
      setCreateError(t('errors.initialNegative'));
      return;
    }
    if (createInitialNum > 0 && !selectedAccount) {
      setCreateError(t('errors.initialAccountRequired'));
      return;
    }
    if (selectedAccount && createInitialNum > selectedAccount.balance) {
      setCreateError(
        t('errors.initialExceedsAccount', {
          account: selectedAccount.label,
          balance: formatMXN(selectedAccount.balance),
        }),
      );
      return;
    }
    if (createInitialNum > createTargetNum) {
      setCreateError(t('errors.initialExceedsTarget'));
      return;
    }

    try {
      await createPocket({
        name: cleanName,
        targetAmount: createTargetNum,
        icon: selectedIcon,
        initialAmount: createInitialNum,
        sourceAccountId: createInitialNum > 0 ? accountId : null,
      }).unwrap();
    } catch (error) {
      setCreateError(apiErrorMessage(error, t('errors.createFailed')));
      return;
    }

    setCreateName('');
    setCreateTarget('');
    setCreateInitial('');
    setSelectedIcon('ahorro');
    setCreateError(null);
    setIsCreateModalOpen(false);
  };

  return {
    goals,
    freeBalance,
    totalSaved,
    totalNetWorth,
    isLimitReached,
    isLoading,
    loadError: loadError ? apiErrorMessage(loadError, t('errors.loadFailed')) : null,
    retry: () => {
      void pocketsQuery.refetch();
      void accountsQuery.refetch();
    },
    accounts,
    accountId,
    setAccountId: setChosenAccountId,
    isSavingTransfer: isMoving || isReleasing,
    isCreating,
    isUpdating,
    // Transfer modal
    dialog,
    activeTransferGoal,
    transferAmount,
    transferValue,
    transferMax,
    isTransferInvalid,
    transferError,
    openTransferDialog,
    closeTransferDialog,
    handleTransferAmountChange,
    confirmTransfer,
    // Release goal
    handleReleaseGoal,
    // Create modal
    isCreateModalOpen,
    createName,
    createTarget,
    createInitial,
    createTargetNum,
    createInitialNum,
    selectedIcon,
    createError,
    openCreateModal,
    closeCreateModal,
    setCreateName: (value: string) => {
      setCreateName(value);
      setCreateError(null);
    },
    setCreateTarget: (value: string) => {
      setCreateTarget(value);
      setCreateError(null);
    },
    setCreateInitial: (value: string) => {
      setCreateInitial(value);
      setCreateError(null);
    },
    setSelectedIcon,
    handleCreateGoal,
    // Edit modal
    editingGoal,
    editName,
    editTarget,
    editTargetNum,
    editIcon,
    editError,
    openEditModal,
    closeEditModal,
    setEditName: (value: string) => updateEditDraft({ name: value, error: null }),
    setEditTarget: (value: string) => updateEditDraft({ target: value, error: null }),
    setEditIcon: (icon: GoalIcon) => updateEditDraft({ icon }),
    handleSaveEdit,
  };
}
