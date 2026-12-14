import { useEffect, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Banknote, CreditCard, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ErrorState, LoadingState } from '../../../components/common/PageState';
import type { Category, Transaction as ApiTransaction } from '../../../lib/api/schemas';
import { iconFor } from '../../../lib/category-icons';
import { cn } from '../../../lib/utils';
import { apiErrorMessage, useGetCategoriesQuery, useGetTransactionQuery } from '../../../store/api';
import type { Transaction } from '../../../types';
import type { TransactionEdit } from '../hooks/useMovimientos';

interface EditTransactionModalProps {
  tx: Transaction;
  onClose: () => void;
  onSave: (changes: TransactionEdit) => void;
  isSaving?: boolean;
  serverError?: string | null;
  serverFieldErrors?: Record<string, string>;
}

interface EditFormProps extends Omit<EditTransactionModalProps, 'tx' | 'onClose'> {
  tx: Transaction;
  original: ApiTransaction;
  categories: Category[];
  onCancel: () => void;
}

const FIELD_CLS =
  'w-full h-10 px-3 rounded-lg border bg-white text-xs sm:text-sm text-[#202B33] outline-none focus:border-[#202B33]';

const METHOD_LABEL_KEY: Record<string, string> = {
  Efectivo: 'shared:method.cash',
  Débito: 'shared:method.debit',
  Crédito: 'shared:method.credit',
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-[11px] font-medium text-rose-600" role="alert">
      {message}
    </p>
  );
}

function EditForm({ tx, original, categories, onCancel, onSave, isSaving, serverError, serverFieldErrors = {} }: EditFormProps) {
  const { t } = useTranslation(['movimientos', 'shared']);
  const isIngreso = original.type === 'income';
  const [concept, setConcept] = useState(original.concept);
  const [amount, setAmount] = useState(String(original.amount));
  const [date, setDate] = useState(original.date);
  const [categoryId, setCategoryId] = useState(original.category.id);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const options = categories.filter(
    (c) => (c.isActive || c.id === original.category.id) && (c.appliesTo === 'both' || c.appliesTo === original.type),
  );
  const fieldError = (name: string) => errors[name] ?? serverFieldErrors[name];

  const handleAmountKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault();
  };

  const handleSave = () => {
    const next: Record<string, string> = {};
    const trimmedConcept = concept.trim();
    const parsedAmount = Number(amount);
    if (!trimmedConcept) next.concept = t('editModal.validation.conceptRequired');
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) next.amount = t('editModal.validation.amountPositive');
    else if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) next.amount = t('editModal.validation.maxTwoDecimals');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) next.date = t('editModal.validation.invalidDate');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({ concept: trimmedConcept, amount: Math.round(parsedAmount * 100) / 100, date, categoryId });
  };

  const MethodIcon = tx.method === 'Efectivo' ? Banknote : CreditCard;
  const rawMethod = tx.cuenta ?? tx.method;
  const displayMethod = METHOD_LABEL_KEY[rawMethod] ? t(METHOD_LABEL_KEY[rawMethod]) : rawMethod;

  return (
    <>
      {/* Concepto, monto y fecha */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label htmlFor="edit-concept" className="mb-1.5 block text-xs font-semibold text-slate-600">
            {t('editModal.conceptLabel')}
          </label>
          <input
            id="edit-concept"
            value={concept}
            maxLength={120}
            onChange={(e) => setConcept(e.target.value)}
            aria-invalid={Boolean(fieldError('concept'))}
            className={cn(FIELD_CLS, fieldError('concept') ? 'border-rose-400' : 'border-slate-200')}
          />
          <FieldError message={fieldError('concept')} />
        </div>
        <div>
          <label htmlFor="edit-amount" className="mb-1.5 block text-xs font-semibold text-slate-600">
            {t('editModal.amountLabel')}
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
              $
            </span>
            <input
              id="edit-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onKeyDown={handleAmountKeyDown}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={Boolean(fieldError('amount'))}
              className={cn(FIELD_CLS, 'pl-7', fieldError('amount') ? 'border-rose-400' : 'border-slate-200')}
            />
          </div>
          <FieldError message={fieldError('amount')} />
        </div>
        <div>
          <label htmlFor="edit-date" className="mb-1.5 block text-xs font-semibold text-slate-600">
            {t('editModal.dateLabel')}
          </label>
          <input
            id="edit-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={Boolean(fieldError('date'))}
            className={cn(FIELD_CLS, fieldError('date') ? 'border-rose-400' : 'border-slate-200')}
          />
          <FieldError message={fieldError('date')} />
        </div>
      </div>

      {/* Categoría (las del usuario, de GET /categories) */}
      <div>
        <span className="mb-2 block text-xs font-semibold text-slate-600">
          {isIngreso ? t('editModal.incomeSourceLabel') : t('editModal.expenseCategoryLabel')}
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {options.map((c) => {
            const Icon = iconFor(c.icon);
            const active = categoryId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoryId(c.id)}
                className={cn(
                  'rounded-lg h-14 flex flex-col items-center justify-center gap-1 text-[11px] cursor-pointer select-none transition-all',
                  active
                    ? 'bg-[#E8EBED] text-[#202B33] font-semibold border border-[#D5DCD9] shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium',
                )}
              >
                <Icon className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="truncate max-w-[90px]">{c.name}</span>
              </button>
            );
          })}
        </div>
        <FieldError message={fieldError('categoryId')} />
      </div>

      {/* Medio: solo lectura. Cambiarlo mueve saldos entre cuentas; se hace borrando y registrando de nuevo. */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2">
        <MethodIcon className="w-4 h-4 text-slate-500 shrink-0" />
        <span>
          {isIngreso ? t('editModal.receivedIn') : t('editModal.paidWith')}{' '}
          <strong className="text-[#202B33]">{displayMethod}</strong>.{' '}
          {t('editModal.changeMethodHint')}
        </span>
      </div>

      {serverError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {serverError}
        </p>
      )}

      {/* Acciones del pie */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={onCancel}
          className="text-xs sm:text-sm font-medium text-[#778089] hover:text-[#202B33] transition-colors cursor-pointer px-4 py-2.5"
        >
          {t('editModal.cancel')}
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="h-10 px-5 rounded-xl bg-[#202B33] hover:bg-[#141A29] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-all active:scale-[0.98] select-none cursor-pointer flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {isSaving ? t('editModal.saving') : t('editModal.save')}
        </button>
      </div>
    </>
  );
}

/** Modal para editar un ingreso o gasto: `GET /transactions/:id` para precargar y `PATCH` al guardar. */
export default function EditTransactionModal({ tx, onClose, ...formProps }: EditTransactionModalProps) {
  const { t } = useTranslation('movimientos');
  const isIngreso = tx.type === 'ingreso';
  const transaction = useGetTransactionQuery(tx.id);
  const categories = useGetCategoriesQuery();

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  const loadError = transaction.error ?? categories.error;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-[#202B33]/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isIngreso ? t('editModal.titleIncome') : t('editModal.titleExpense')}
        className="w-full max-w-xl bg-white rounded-3xl border border-slate-100 p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5 animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-[#202B33] tracking-tight">
              {isIngreso ? t('editModal.titleIncome') : t('editModal.titleExpense')}
            </h3>
            <p className="text-xs sm:text-sm text-[#778089] mt-0.5">
              {isIngreso ? t('editModal.subtitleIncome') : t('editModal.subtitleExpense')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('editModal.closeAria')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {transaction.data && categories.data ? (
          <EditForm
            tx={tx}
            original={transaction.data}
            categories={categories.data}
            onCancel={onClose}
            {...formProps}
          />
        ) : loadError ? (
          <ErrorState
            message={apiErrorMessage(loadError, t('errors.loadMovement'))}
            onRetry={() => {
              void transaction.refetch();
              void categories.refetch();
            }}
          />
        ) : (
          <LoadingState label={t('editModal.loading')} />
        )}
      </div>
    </div>,
    document.body,
  );
}
