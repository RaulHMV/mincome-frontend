import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate } from '../../../lib/utils';
import type { Transaction } from '../../../types';
import { formatCurrencyMXN } from '../functions/movimientosHelpers';

interface DeleteTransactionModalProps {
  tx: Transaction;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting?: boolean;
  error?: string | null;
}

const METHOD_LABEL_KEY: Record<string, string> = {
  Efectivo: 'shared:method.cash',
  Débito: 'shared:method.debit',
  Crédito: 'shared:method.credit',
};

/** Modal de confirmación destructiva para eliminar un movimiento registrado. */
export default function DeleteTransactionModal({
  tx,
  onClose,
  onConfirm,
  isDeleting = false,
  error = null,
}: DeleteTransactionModalProps) {
  const { t } = useTranslation(['movimientos', 'shared']);
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  const isIngreso = tx.type === 'ingreso' || tx.tipo === 'Retiro Ahorro';
  const isAhorro = tx.type === 'ahorro' && tx.tipo !== 'Retiro Ahorro';

  const absAmount = Math.abs(tx.amount ?? tx.monto ?? 0);
  const formattedAmount =
    isIngreso || isAhorro ? `+${formatCurrencyMXN(absAmount)}` : `-${formatCurrencyMXN(absAmount)}`;

  const amountColor = isIngreso
    ? 'text-emerald-600'
    : isAhorro
      ? 'text-[#315B50]'
      : 'text-[#202B33]';

  const displayDate = /^\d{4}-\d{2}-\d{2}$/.test(tx.date)
    ? formatDate(tx.date)
    : tx.fecha || tx.date;

  const rawMethod = tx.cuenta || tx.method || tx.medio;
  const displayMethod = rawMethod
    ? (METHOD_LABEL_KEY[rawMethod] ? t(METHOD_LABEL_KEY[rawMethod]) : rawMethod)
    : t('shared:method.cash');

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-[#202B33]/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('deleteModal.dialogAria')}
        className="w-full max-w-md bg-white rounded-3xl border border-slate-100 p-6 sm:p-7 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Cabecera con ícono de advertencia */}
        <div className="flex items-center justify-between">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 shadow-2xs">
            <AlertTriangle className="w-5 h-5 stroke-[2]" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('deleteModal.closeAria')}
            className="p-1 text-slate-400 hover:text-[#202B33] rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Título y descripción */}
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[#202B33] tracking-tight">
            {t('deleteModal.title')}
          </h3>
          <p className="text-xs sm:text-sm text-[#778089] mt-1 leading-relaxed">
            {t('deleteModal.description')}
          </p>
        </div>

        {/* Tarjeta del movimiento a eliminar */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                {tx.category || tx.categoria || t('deleteModal.fallbackCategory')}
              </p>
              <p
                className="text-sm font-semibold text-[#202B33] truncate mt-0.5"
                title={tx.concept || tx.concepto}
              >
                {tx.concept || tx.concepto || t('deleteModal.fallbackConcept')}
              </p>
            </div>
            <span className={`text-base font-bold tabular-nums shrink-0 ${amountColor}`}>
              {formattedAmount}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-[#778089] pt-2 border-t border-slate-200/60">
            <span>{displayDate}</span>
            <span className="font-medium text-slate-600">
              {displayMethod}
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        {/* Acciones */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="text-xs sm:text-sm font-medium text-[#778089] hover:text-[#202B33] transition-colors cursor-pointer px-4 py-2.5"
          >
            {t('deleteModal.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold shadow-2xs transition-all active:scale-[0.98] select-none cursor-pointer flex items-center justify-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Trash2 className="w-4 h-4 stroke-[1.5]" />
            <span>{isDeleting ? t('deleteModal.deleting') : t('deleteModal.confirm')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

