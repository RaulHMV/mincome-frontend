import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, X } from 'lucide-react';
import i18n, { getLocale } from '../../../i18n';
import { positiveMoneySchema } from '../../../schemas/finance.schema';
import type { BudgetFieldErrors } from '../hooks/useDashboardBudgets';
import type { BudgetLimitRow } from '../types/dashboard.types';

interface AdjustLimitsModalProps {
  isOpen: boolean;
  rows: BudgetLimitRow[];
  onClose: () => void;
  onSave: (values: Array<{ categoryId: number; limit: number | null }>) => void;
  isSaving?: boolean;
  saveError?: string | null;
}

function buildInitialInputs(rows: BudgetLimitRow[]): Record<number, string> {
  const initial: Record<number, string> = {};
  for (const row of rows) initial[row.categoryId] = row.limit === null ? '' : String(row.limit);
  return initial;
}

/** Vacío significa "sin presupuesto"; si hay algo, debe ser un monto válido. */
function validateLimit(rawValue: string): string | null {
  if (rawValue.trim() === '') return null;
  const parsed = positiveMoneySchema.safeParse(Number(rawValue));
  return parsed.success ? null : (parsed.error.issues[0]?.message ?? i18n.t('dashboard:limitsModal.invalidAmount'));
}

function AdjustLimitsModalContent({ rows, onClose, onSave, isSaving, saveError }: Omit<AdjustLimitsModalProps, 'isOpen'>) {
  const { t } = useTranslation('dashboard');
  const [inputs, setInputs] = useState<Record<number, string>>(() => buildInitialInputs(rows));
  const [fieldErrors, setFieldErrors] = useState<BudgetFieldErrors>({});

  const handleLimitChange = (categoryId: number, rawValue: string) => {
    const nextValue = /^\d*\.?\d*$/.test(rawValue) ? rawValue : '';
    setInputs((prev) => ({ ...prev, [categoryId]: nextValue }));
    const error = validateLimit(nextValue);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (error) next[categoryId] = error;
      else delete next[categoryId];
      return next;
    });
  };

  const handleLimitKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault();
  };

  const handleLimitPaste = (categoryId: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData('text');
    if (/^\d*\.?\d*$/.test(pastedText)) return;
    e.preventDefault();
    const cleaned = pastedText.replace(/[$,\s]/g, '');
    handleLimitChange(categoryId, /^(\d+\.?\d*|\.\d+)$/.test(cleaned) ? cleaned : '');
  };

  const handleSaveClick = () => {
    const errors: BudgetFieldErrors = {};
    for (const row of rows) {
      const error = validateLimit(inputs[row.categoryId] ?? '');
      if (error) errors[row.categoryId] = error;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    onSave(
      rows.map((row) => {
        const raw = (inputs[row.categoryId] ?? '').trim();
        return { categoryId: row.categoryId, limit: raw === '' ? null : Number(raw) };
      }),
    );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      {/* Fondo oscuro de cobertura absoluta */}
      <div className="fixed inset-0 bg-[#202B33]/60 backdrop-blur-sm transition-opacity" onClick={onClose} />

      {/* Tarjeta del Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="adjust-limits-title"
        className="relative w-full max-w-[580px] rounded-3xl border border-[#EBE7E0] bg-white p-6 sm:p-7 shadow-2xl z-10 my-auto"
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between pb-4 border-b border-[#EBE7E0]">
          <div>
            <h3 id="adjust-limits-title" className="text-base sm:lg font-bold text-[#202B33] tracking-tight">
              {t('limitsModal.title')}
            </h3>
            <p className="text-xs sm:text-sm text-[#778089] mt-1">
              {t('limitsModal.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#778089] hover:bg-slate-100 hover:text-[#202B33] transition -mr-1 -mt-1 cursor-pointer"
            aria-label={t('limitsModal.closeAria')}
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        {/* Una fila por categoría de gasto, con scroll interno */}
        <div className="my-4 max-h-[50vh] sm:max-h-[55vh] overflow-y-auto pr-1.5 space-y-2.5">
          {rows.length === 0 && <p className="py-6 text-center text-sm text-[#778089]">{t('limitsModal.loadingCategories')}</p>}
          {rows.map((row) => {
            const Icon = row.icon;
            const rowError = fieldErrors[row.categoryId];
            const inputId = `budget-limit-${row.categoryId}`;
            return (
              <div
                key={row.categoryId}
                className="p-3 rounded-2xl bg-slate-50/70 border border-[#EBE7E0] hover:bg-slate-50 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-[#EBE7E0] text-[#535F68] shadow-2xs shrink-0">
                      <Icon className="w-4 h-4 stroke-[1.5]" />
                    </span>
                    <div className="min-w-0">
                      <label htmlFor={inputId} className="block text-xs sm:text-sm font-semibold text-[#202B33] truncate">
                        {row.name}
                      </label>
                      <p className="text-[11px] text-[#778089]">
                        {row.limit === null
                          ? t('limitsModal.noBudget')
                          : t('limitsModal.currentLimit', { amount: row.limit.toLocaleString(getLocale()) })}
                      </p>
                    </div>
                  </div>
                  <div className="relative w-32 shrink-0">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#778089] select-none">$</span>
                    <input
                      id={inputId}
                      type="number"
                      min="0"
                      step="100"
                      placeholder="—"
                      value={inputs[row.categoryId] ?? ''}
                      onChange={(e) => handleLimitChange(row.categoryId, e.target.value)}
                      onKeyDown={handleLimitKeyDown}
                      onPaste={(e) => handleLimitPaste(row.categoryId, e)}
                      aria-invalid={Boolean(rowError)}
                      className={`w-full rounded-xl border bg-white py-2 pl-7 pr-3 text-right text-xs sm:text-sm font-bold text-[#202B33] outline-none focus:border-[#202B33] focus:ring-1 focus:ring-[#202B33] tabular-nums shadow-2xs transition ${rowError ? 'border-rose-400' : 'border-[#EBE7E0]'}`}
                    />
                  </div>
                </div>
                {rowError && (
                  <p className="mt-1.5 text-right text-[11px] font-medium text-rose-600" role="alert">
                    {rowError}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {saveError && (
          <p role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {saveError}
          </p>
        )}

        {/* Acciones */}
        <div className="pt-3 border-t border-[#EBE7E0] flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl border border-[#EBE7E0] bg-white text-xs sm:text-sm font-medium text-[#64748B] hover:bg-slate-50 hover:text-[#202B33] transition cursor-pointer shadow-2xs"
          >
            {t('limitsModal.cancel')}
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            disabled={isSaving || rows.length === 0}
            className="flex-1 h-11 rounded-xl bg-[#202B33] text-xs sm:text-sm font-semibold text-white hover:bg-[#141A29] shadow-2xs transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {isSaving ? t('limitsModal.saving') : t('limitsModal.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdjustLimitsModal({ isOpen, ...props }: AdjustLimitsModalProps) {
  if (!isOpen) return null;
  return <AdjustLimitsModalContent {...props} />;
}
