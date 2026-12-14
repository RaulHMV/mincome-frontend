import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { Account, ApiCard, Category } from '../../../lib/api/schemas';
import { apiBudgetToBudget } from '../../../lib/api/view-models';
import { todayIso } from '../../../lib/dates';
import {
  apiErrorMessage,
  apiFieldErrors,
  useCreateRecurringTransactionMutation,
  useCreateTransactionMutation,
  useGetAccountsQuery,
  useGetBudgetsQuery,
  useGetCardsQuery,
  useGetCategoriesQuery,
  type TransactionInput,
} from '../../../store/api';
import type { NewOperationFlowType, RecurrenceOption } from '../types/movimientos.types';

function isValidCalendarDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function matchDebitAccount(accounts: Account[], cuentaParam: string | null): Account | undefined {
  if (!cuentaParam) return accounts[0];
  const wanted = cuentaParam.toLowerCase();
  return accounts.find((a) => a.id === cuentaParam || a.name.toLowerCase().includes(wanted)) ?? accounts[0];
}

const appliesTo = (type: 'income' | 'expense') => (c: Category) =>
  c.isActive && (c.appliesTo === type || c.appliesTo === 'both');

/** Registrar un ingreso o gasto: categorías, cuentas y tarjetas del API; guarda con POST. */
export function useNuevaOperacion() {
  const { t } = useTranslation('movimientos');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const categoriesQuery = useGetCategoriesQuery();
  const accountsQuery = useGetAccountsQuery();
  const cardsQuery = useGetCardsQuery();
  const [createTransaction, { isLoading: isSavingOne }] = useCreateTransactionMutation();
  const [createRecurring, { isLoading: isSavingRecurring }] = useCreateRecurringTransactionMutation();

  const [type, setType] = useState<NewOperationFlowType>(() =>
    searchParams.get('tipo') === 'ingreso' ? 'ingreso' : 'gasto',
  );
  const [cents, setCents] = useState(0);
  const [concept, setConcept] = useState('');
  const [date, setDate] = useState(todayIso);
  const [incomeCategoryId, setIncomeCategoryId] = useState<number | null>(null);
  const [expenseCategoryId, setExpenseCategoryId] = useState<number | null>(null);
  const [depositMethod, setDepositMethod] = useState<'efectivo' | 'debito'>(() =>
    searchParams.get('cuenta') ? 'debito' : 'efectivo',
  );
  const [debitAccountId, setDebitAccountId] = useState<string | null>(null);
  const [payment, setPayment] = useState<'Efectivo' | 'Tarjeta'>('Efectivo');
  const [cardId, setCardId] = useState<string | null>(null);
  const [recurrence, setRecurrence] = useState<RecurrenceOption>('Puntual');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const incomeCategories = useMemo(() => categories.filter(appliesTo('income')), [categories]);
  const expenseCategories = useMemo(() => categories.filter(appliesTo('expense')), [categories]);
  const accounts = useMemo(() => (accountsQuery.data ?? []).filter((a) => a.isActive), [accountsQuery.data]);
  const cashAccount = accounts.find((a) => a.type === 'cash');
  const debitAccounts = useMemo(() => accounts.filter((a) => a.type === 'debit'), [accounts]);
  const cards: ApiCard[] = useMemo(() => (cardsQuery.data ?? []).filter((c) => c.isActive), [cardsQuery.data]);

  // Selecciones por defecto (la primera opción) mientras el usuario no elija otra.
  const incomeCategory = incomeCategories.find((c) => c.id === incomeCategoryId) ?? incomeCategories[0];
  const expenseCategory = expenseCategories.find((c) => c.id === expenseCategoryId) ?? expenseCategories[0];
  const debitAccount =
    debitAccounts.find((a) => a.id === debitAccountId) ?? matchDebitAccount(debitAccounts, searchParams.get('cuenta'));
  const selectedCard = cards.find((c) => c.id === cardId) ?? cards[0];

  const budgetsQuery = useGetBudgetsQuery(isValidCalendarDate(date) ? date.slice(0, 7) : undefined, {
    skip: type !== 'gasto',
  });
  const selectedBudget = useMemo(() => {
    const budget = budgetsQuery.data?.find((b) => b.isActive && b.category.id === expenseCategory?.id);
    return budget ? apiBudgetToBudget(budget) : undefined;
  }, [budgetsQuery.data, expenseCategory]);

  const amount = cents / 100;
  const isSaving = isSavingOne || isSavingRecurring;
  const isLoading = categoriesQuery.isLoading || accountsQuery.isLoading || cardsQuery.isLoading;
  const loadError = categoriesQuery.error ?? accountsQuery.error ?? cardsQuery.error;

  const clearErrors = () => {
    setError(null);
    setFieldErrors({});
  };

  const handleTypeChange = (nextType: NewOperationFlowType) => {
    setType(nextType);
    clearErrors();
  };

  const onAmountChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 10);
    setCents(digits ? parseInt(digits, 10) : 0);
    clearErrors();
  };

  const handleConceptChange = (value: string) => {
    setConcept(value);
    clearErrors();
  };

  const handleDateChange = (value: string) => {
    setDate(value);
    clearErrors();
  };

  const handlePaymentChange = (nextPayment: 'Efectivo' | 'Tarjeta') => {
    setPayment(nextPayment);
    clearErrors();
  };

  const handleCardIdChange = (nextCardId: string) => {
    setCardId(nextCardId);
    clearErrors();
  };

  /** Arma el body del POST, o regresa el error a mostrar. */
  const buildInput = (): TransactionInput | string => {
    if (amount <= 0) return t('form.validation.amountPositive');
    if (!isValidCalendarDate(date)) return t('form.validation.invalidDate');
    const trimmedConcept = concept.trim();
    if (trimmedConcept.length > 120) return t('form.validation.conceptMaxLength');

    if (type === 'ingreso') {
      if (!trimmedConcept) return t('form.validation.incomeConceptRequired');
      if (!incomeCategory) return t('form.validation.incomeCategoryRequired');
      const account = depositMethod === 'efectivo' ? cashAccount : debitAccount;
      if (!account) {
        return depositMethod === 'efectivo'
          ? t('form.validation.cashAccountMissing')
          : t('form.validation.debitAccountMissing');
      }
      return {
        type: 'income',
        subtype: recurrence === 'Puntual' ? 'variable' : 'recurring',
        categoryId: incomeCategory.id,
        amount,
        date,
        concept: trimmedConcept,
        paymentMethod: depositMethod === 'efectivo' ? 'cash' : 'transfer',
        accountId: account.id,
        cardId: null,
      };
    }

    if (!expenseCategory) return t('form.validation.expenseCategoryRequired');
    if (payment === 'Tarjeta' && !selectedCard) return t('form.validation.cardRequired');
    if (payment === 'Efectivo' && !cashAccount) return t('form.validation.cashAccountMissing');
    return {
      type: 'expense',
      subtype: recurrence === 'Puntual' ? 'variable' : 'fixed',
      categoryId: expenseCategory.id,
      amount,
      date,
      // En gastos el concepto es opcional para el usuario: se manda el nombre de la categoría.
      concept: trimmedConcept || expenseCategory.name,
      paymentMethod: payment === 'Tarjeta' ? 'card' : 'cash',
      cardId: payment === 'Tarjeta' ? selectedCard!.id : null,
      accountId: payment === 'Tarjeta' ? null : cashAccount!.id,
    };
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    clearErrors();
    const input = buildInput();
    if (typeof input === 'string') {
      setError(input);
      return;
    }
    try {
      if (recurrence === 'Puntual') {
        await createTransaction(input).unwrap();
      } else {
        const { date: startDate, ...rest } = input;
        const monthly = recurrence === 'Mensual';
        await createRecurring({
          ...rest,
          frequency: monthly ? 'monthly' : 'semimonthly',
          dayOfMonth: monthly ? Number(startDate.slice(8, 10)) : null,
          startDate,
          endDate: null,
        }).unwrap();
      }
      navigate('/movimientos');
    } catch (err) {
      setError(apiErrorMessage(err, t('errors.createMovement')));
      setFieldErrors(apiFieldErrors(err));
    }
  };

  return {
    type,
    cents,
    amount,
    concept,
    date,
    incomeCategories,
    expenseCategories,
    incomeCategoryId: incomeCategory?.id ?? null,
    expenseCategoryId: expenseCategory?.id ?? null,
    depositMethod,
    debitAccountId: debitAccount?.id ?? '',
    debitAccounts,
    cashBalance: cashAccount?.balance ?? 0,
    payment,
    cardId: selectedCard?.id ?? '',
    cards,
    isSelectedCardCredit: selectedCard?.type === 'credit',
    recurrence,
    selectedBudget,
    error,
    fieldErrors,
    isSaving,
    isLoading,
    loadError: loadError ? apiErrorMessage(loadError, t('errors.loadFormData')) : null,
    retry: () => {
      void categoriesQuery.refetch();
      void accountsQuery.refetch();
      void cardsQuery.refetch();
    },
    navigate,
    setIncomeCategoryId,
    setExpenseCategoryId,
    setDepositMethod,
    setDebitAccountId,
    setRecurrence,
    handleTypeChange,
    onAmountChange,
    handleConceptChange,
    handleDateChange,
    handlePaymentChange,
    handleCardIdChange,
    submit,
  };
}
