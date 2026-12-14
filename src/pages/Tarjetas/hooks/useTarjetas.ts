import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { cardToBankCard } from '../../../lib/api/view-models';
import { formatMXN } from '../../../lib/utils';
import { cardSchema, positiveMoneySchema, type CardSchemaValues } from '../../../schemas/finance.schema';
import {
  apiErrorMessage,
  useCreateCardMutation,
  useDeleteCardMutation,
  useGetAccountsQuery,
  useGetCardsQuery,
  usePayCardMutation,
  useUpdateCardMutation,
} from '../../../store/api';
import type { BankCard } from '../../../types';
import { buildUpcomingCardDates, getCreditUsagePercentage } from '../functions/tarjetasHelpers';
import type {
  CardsOverviewMetrics,
  CardsToast,
  PayCardPayload,
  PaymentSourceAccount,
} from '../types/tarjetas.types';

/** Mis Tarjetas (RF6 / RNF3): `GET /cards` y `/accounts`; alta, edición, baja y pago contra el API. */
export function useTarjetas() {
  const { t } = useTranslation('tarjetas');
  const navigate = useNavigate();
  const cardsQuery = useGetCardsQuery();
  const accountsQuery = useGetAccountsQuery();
  const [createCard] = useCreateCardMutation();
  const [updateCard] = useUpdateCardMutation();
  const [deleteCard, { isLoading: isDeleting }] = useDeleteCardMutation();
  const [payCard] = usePayCardMutation();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [payingCardId, setPayingCardId] = useState<string | null>(null);
  const [detailCardId, setDetailCardId] = useState<string | null>(null);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [deletingCardId, setDeletingCardId] = useState<string | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [toast, setToast] = useState<CardsToast | null>(null);

  const cards = useMemo(
    () => (cardsQuery.data ?? []).filter((c) => c.isActive).map(cardToBankCard),
    [cardsQuery.data],
  );
  const accounts = useMemo(() => (accountsQuery.data ?? []).filter((a) => a.isActive), [accountsQuery.data]);
  const creditCards = useMemo(() => cards.filter((c) => c.kind === 'Crédito'), [cards]);
  const debitCards = useMemo(() => cards.filter((c) => c.kind === 'Débito'), [cards]);

  const cashBalance = accounts.filter((a) => a.type === 'cash').reduce((sum, a) => sum + a.balance, 0);
  const debitBalance = accounts.filter((a) => a.type === 'debit').reduce((sum, a) => sum + a.balance, 0);

  /** Efectivo y cuentas de débito: de ahí puede salir el pago de una tarjeta. */
  const paymentSources: PaymentSourceAccount[] = useMemo(
    () =>
      accounts
        .filter((a) => a.type !== 'credit')
        .map((a) => ({
          id: a.id,
          label: a.type === 'cash' ? a.name : t('pay.debitAccountLabel', { name: a.name }),
          balance: a.balance,
        }))
        .sort((a, b) => b.balance - a.balance),
    [accounts, t],
  );

  const overview: CardsOverviewMetrics = useMemo(() => {
    const creditUsed = creditCards.reduce((sum, c) => sum + c.used, 0);
    const creditLimit = creditCards.reduce((sum, c) => sum + c.limit, 0);
    return {
      creditUsed,
      creditLimit,
      creditAvailable: Math.max(0, creditLimit - creditUsed),
      utilizationPct: getCreditUsagePercentage(creditUsed, creditLimit),
      liquidBalance: cashBalance + debitBalance,
      creditCount: creditCards.length,
      debitCount: debitCards.length,
    };
  }, [creditCards, debitCards, cashBalance, debitBalance]);

  const upcomingDates = useMemo(() => buildUpcomingCardDates(creditCards), [creditCards]);

  const findCard = (id: string | null) => cards.find((c) => c.id === id) ?? null;
  const payingCard = findCard(payingCardId);
  const detailCard = findCard(detailCardId);
  const editingCard = findCard(editingCardId);
  const deletingCard = findCard(deletingCardId);

  // Bloqueo global de scroll cuando cualquier modal esté activo
  const isAnyModalOpen = isAddModalOpen || Boolean(payingCard || detailCard || editingCard || deletingCard);
  useEffect(() => {
    document.body.style.overflow = isAnyModalOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isAnyModalOpen]);

  // Cerrar menú contextual flotante al hacer clic fuera
  useEffect(() => {
    if (!menuOpenId) return;
    const handleClose = () => setMenuOpenId(null);
    window.addEventListener('click', handleClose);
    return () => window.removeEventListener('click', handleClose);
  }, [menuOpenId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleSaveNewCard = async (candidate: CardSchemaValues): Promise<string | null> => {
    const parsed = cardSchema.safeParse(candidate);
    if (!parsed.success) return parsed.error.issues[0]?.message ?? t('errors.checkCardData');
    const card = parsed.data;
    try {
      await createCard(
        card.kind === 'Crédito'
          ? {
              type: 'credit',
              alias: card.alias,
              bank: card.bank,
              last4: card.last4,
              creditLimit: card.limit,
              cutoffDay: card.cutDay,
              dueDay: card.dueDay,
              initialDebt: card.used,
            }
          : // Una tarjeta de débito nueva crea su propia cuenta con el saldo que se capturó.
            { type: 'debit', alias: card.alias, bank: card.bank, last4: card.last4, accountId: null, initialBalance: card.balance ?? 0 },
      ).unwrap();
    } catch (error) {
      return apiErrorMessage(error, t('errors.createFailed'));
    }
    setIsAddModalOpen(false);
    setToast({ text: t('toast.created', { alias: card.alias }), tone: 'success' });
    return null;
  };

  const handleOpenEdit = (card: BankCard) => {
    setMenuOpenId(null);
    setEditingCardId(card.id);
  };

  const handleRequestDelete = (card: BankCard) => {
    setMenuOpenId(null);
    setDeletingCardId(card.id);
  };

  const handleSaveEditCard = async (cardId: string, candidate: CardSchemaValues): Promise<string | null> => {
    const parsed = cardSchema.safeParse(candidate);
    if (!parsed.success) return parsed.error.issues[0]?.message ?? t('errors.checkCardData');
    const card = parsed.data;
    try {
      await updateCard({
        id: cardId,
        changes:
          card.kind === 'Crédito'
            ? { alias: card.alias, bank: card.bank, last4: card.last4, creditLimit: card.limit, cutoffDay: card.cutDay, dueDay: card.dueDay }
            : { alias: card.alias, bank: card.bank, last4: card.last4 },
      }).unwrap();
    } catch (error) {
      return apiErrorMessage(error, t('errors.updateFailed'));
    }
    setEditingCardId(null);
    setToast({ text: t('toast.updated', { alias: card.alias }), tone: 'success' });
    return null;
  };

  const handleConfirmDelete = async () => {
    if (!deletingCard) return;
    const alias = deletingCard.alias;
    try {
      await deleteCard(deletingCard.id).unwrap();
      setToast({ text: t('toast.deleted', { alias }), tone: 'success' });
    } catch (error) {
      setToast({ text: apiErrorMessage(error, t('errors.deleteFailed')), tone: 'error' });
    }
    setDeletingCardId(null);
  };

  const handleConfirmPay = async (payload: PayCardPayload): Promise<string | null> => {
    const amount = positiveMoneySchema.safeParse(payload.amount);
    if (!amount.success) return amount.error.issues[0]?.message ?? t('errors.invalidAmount');
    const target = cards.find((c) => c.id === payload.cardId);
    if (!target || target.kind !== 'Crédito') return t('errors.creditCardNotFound');
    const source = paymentSources.find((s) => s.id === payload.sourceAccountId);
    if (!source) return t('errors.selectSourceAccount');
    try {
      await payCard(payload).unwrap();
    } catch (error) {
      return apiErrorMessage(error, t('errors.payFailed'));
    }
    setPayingCardId(null);
    setToast({
      text: t('toast.paid', {
        amount: formatMXN(payload.amount),
        alias: target.alias,
        source: source.label,
      }),
      tone: 'success',
    });
    return null;
  };

  /** "Agregar fondos" a una de débito es un ingreso a su cuenta. */
  const handleAddFunds = (card: BankCard) => {
    navigate(`/movimientos/nuevo?tipo=ingreso&cuenta=${encodeURIComponent(card.accountId ?? card.alias)}`);
  };

  const handleViewMovements = (card: BankCard) => {
    navigate(`/historial?cardId=${encodeURIComponent(card.id)}&cuenta=${encodeURIComponent(card.alias)}`);
  };

  const loadError = cardsQuery.error ?? accountsQuery.error;

  return {
    cards,
    creditCards,
    debitCards,
    overview,
    cashBalance,
    debitBalance,
    paymentSources,
    upcomingDates,
    isLoading: cardsQuery.isLoading || accountsQuery.isLoading,
    loadError: loadError ? apiErrorMessage(loadError, t('errors.loadFailed')) : null,
    retry: () => {
      void cardsQuery.refetch();
      void accountsQuery.refetch();
    },
    isAddModalOpen,
    payingCard,
    detailCard,
    editingCard,
    deletingCard,
    isDeleting,
    menuOpenId,
    toast,
    setIsAddModalOpen,
    setPayingCardId,
    setDetailCardId,
    setEditingCardId,
    setDeletingCardId,
    setMenuOpenId,
    setToast,
    handleSaveNewCard,
    handleOpenEdit,
    handleRequestDelete,
    handleSaveEditCard,
    handleConfirmDelete,
    handleConfirmPay,
    handleAddFunds,
    handleViewMovements,
  };
}
