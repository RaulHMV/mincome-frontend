import { ArrowLeft, Banknote, CreditCard, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ErrorState, LoadingState } from '../../components/common/PageState';
import { getLocale } from '../../i18n';
import { iconFor } from '../../lib/category-icons';
import { cn, formatMXN } from '../../lib/utils';
import BudgetImpactPreview from './Components/BudgetImpactPreview';
import { NEW_OPERATION_TABS, RECURRENCE_OPTIONS } from './Constants/movimientosConstants';
import { cardExpenseOptionLabel, formatCurrencyMXN } from './functions/movimientosHelpers';
import { useNuevaOperacion } from './hooks/useNuevaOperacion';

/** Vista de registro de nuevas operaciones de gasto o ingreso conectada a Redux. */
export default function NuevaOperacion() {
  const { t } = useTranslation('movimientos');
  const {
    type,
    cents,
    amount,
    concept,
    date,
    incomeCategories,
    expenseCategories,
    incomeCategoryId,
    expenseCategoryId,
    depositMethod,
    debitAccountId,
    debitAccounts,
    cashBalance,
    payment,
    cardId,
    cards,
    recurrence,
    selectedBudget,
    isSelectedCardCredit,
    error,
    fieldErrors,
    isSaving,
    isLoading,
    loadError,
    retry,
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
  } = useNuevaOperacion();

  return (
    <div className="w-full space-y-6 pb-6">
      {/* 1. Cabecera alineada a la izquierda */}
      <div className="flex items-start sm:items-center gap-3.5">
        <button
          type="button"
          onClick={() => navigate('/movimientos')}
          aria-label={t('form.backAria')}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-[#E8EBED] hover:text-[#202B33] transition-colors shrink-0 cursor-pointer mt-0.5 sm:mt-0"
        >
          <ArrowLeft className="h-5 w-5 stroke-[2]" />
        </button>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            {t('form.pageTitle')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('form.pageSubtitle')}
          </p>
        </div>
      </div>

      {isLoading && <LoadingState label={t('form.loading')} />}
      {!isLoading && loadError && <ErrorState message={loadError} onRetry={retry} />}

      {/* 2. Tarjeta principal del formulario */}
      {!isLoading && !loadError && (
      <form
        onSubmit={(e) => void submit(e)}
        noValidate
        className="w-full bg-white border border-slate-200 rounded-2xl shadow-sm p-4 sm:p-7 space-y-6"
      >
        {/* Cabecera interna de la tarjeta */}
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base sm:text-lg font-bold text-zinc-900">{t('form.cardTitle')}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t('form.cardSubtitle')}
          </p>
        </div>

        {/* Pestañas de Tipo (Gasto e Ingreso full width) */}
        <div className="bg-slate-100/70 p-1.5 rounded-xl grid grid-cols-2 gap-1.5" role="tablist">
          {NEW_OPERATION_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={type === tab.id}
              onClick={() => handleTypeChange(tab.id)}
              className={cn(
                'py-2.5 text-sm font-semibold transition-all cursor-pointer select-none text-center rounded-lg',
                type === tab.id
                  ? 'bg-white text-[#202B33] shadow-xs'
                  : 'text-slate-600 hover:text-[#202B33]',
              )}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>

        {/* Fila de 3 Inputs Principales (Monto, Concepto, Fecha) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Monto */}
          <div>
            <label htmlFor="amount" className="mb-1.5 block text-xs font-semibold text-slate-600">
              {t('form.amountLabel')}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                $
              </span>
              <input
                id="amount"
                inputMode="numeric"
                value={
                  cents === 0
                    ? ''
                    : (cents / 100).toLocaleString(getLocale(), {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                }
                onChange={(e) => onAmountChange(e.target.value)}
                placeholder="100.00"
                aria-invalid={Boolean(fieldErrors.amount)}
                className={cn('w-full h-11 pl-8 pr-3.5 rounded-lg border bg-white text-sm text-[#202B33] outline-none transition placeholder:text-slate-400 focus:border-[#202B33] focus:ring-1 focus:ring-[#202B33]/10', fieldErrors.amount ? 'border-rose-400' : 'border-slate-200')}
              />
            </div>
            {fieldErrors.amount && <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.amount}</p>}
          </div>

          {/* Concepto */}
          <div>
            <label htmlFor="concept" className="mb-1.5 block text-xs font-semibold text-slate-600">
              {t('form.conceptLabel')}
            </label>
            <input
              id="concept"
              value={concept}
              onChange={(e) => handleConceptChange(e.target.value)}
              placeholder={type === 'ingreso' ? t('form.conceptPlaceholderIncome') : t('form.conceptPlaceholderExpense')}
              maxLength={120}
              aria-invalid={Boolean(fieldErrors.concept)}
              className={cn('w-full h-11 px-3.5 rounded-lg border bg-white text-sm text-[#202B33] outline-none transition placeholder:text-slate-400 focus:border-[#202B33] focus:ring-1 focus:ring-[#202B33]/10', fieldErrors.concept ? 'border-rose-400' : 'border-slate-200')}
            />
            {fieldErrors.concept && <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.concept}</p>}
          </div>

          {/* Fecha */}
          <div>
            <label htmlFor="date" className="mb-1.5 block text-xs font-semibold text-slate-600">
              {t('form.dateLabel')}
            </label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              aria-invalid={Boolean(fieldErrors.date)}
              className={cn('w-full h-11 px-3.5 rounded-lg border bg-white text-sm text-[#202B33] outline-none transition focus:border-[#202B33] focus:ring-1 focus:ring-[#202B33]/10', fieldErrors.date ? 'border-rose-400' : 'border-slate-200')}
            />
            {fieldErrors.date && <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.date}</p>}
          </div>
        </div>

        {/* 5. Rejilla de Categorías / Fuente del ingreso */}
        {type === 'gasto' ? (
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-600">{t('form.categoryLabel')}</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {expenseCategories.map((c) => {
                const Icon = iconFor(c.icon);
                const active = expenseCategoryId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setExpenseCategoryId(c.id)}
                    className={cn(
                      'h-11 px-3 rounded-lg flex items-center justify-center gap-2 text-xs transition cursor-pointer select-none whitespace-nowrap font-medium',
                      active
                        ? 'bg-[#E8EBED] border border-[#D5DCD9] text-[#202B33] font-semibold shadow-2xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>

            <BudgetImpactPreview budget={selectedBudget} pendingAmount={amount} />
          </div>
        ) : (
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-600">{t('form.incomeSourceLabel')}</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {incomeCategories.map((item) => {
                const Icon = iconFor(item.icon);
                const isSelected = incomeCategoryId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setIncomeCategoryId(item.id)}
                    className={cn(
                      'h-11 px-3 rounded-lg flex items-center justify-center gap-2 text-xs transition cursor-pointer select-none whitespace-nowrap font-medium',
                      isSelected
                        ? 'bg-[#E8EBED] border border-[#D5DCD9] text-[#202B33] font-semibold shadow-2xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate">{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 6. Cargo / Medio de Pago */}
        {type === 'gasto' ? (
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-600">{t('form.chargeLabel')}</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <button
                type="button"
                aria-pressed={payment === 'Tarjeta'}
                onClick={() => handlePaymentChange('Tarjeta')}
                className={cn(
                  'h-11 rounded-lg px-4 flex items-center justify-center gap-2 text-xs sm:text-sm transition cursor-pointer select-none',
                  payment === 'Tarjeta'
                    ? 'bg-[#E8EBED] text-[#202B33] border border-[#D5DCD9] shadow-2xs font-semibold'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium',
                )}
              >
                <CreditCard className="w-4 h-4 text-slate-500" />
                <span>{t('form.cardButton')}</span>
              </button>
              <button
                type="button"
                aria-pressed={payment === 'Efectivo'}
                onClick={() => handlePaymentChange('Efectivo')}
                className={cn(
                  'h-11 rounded-lg px-4 flex items-center justify-center gap-2 text-xs sm:text-sm transition cursor-pointer select-none',
                  payment === 'Efectivo'
                    ? 'bg-[#E8EBED] text-[#202B33] border border-[#D5DCD9] shadow-2xs font-semibold'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium',
                )}
              >
                <Banknote className="w-4 h-4 text-slate-500" />
                <span>{t('form.cashButton')}</span>
              </button>
            </div>

            {payment === 'Tarjeta' ? (
              <div className="mt-3.5">
                <label htmlFor="account" className="mb-1.5 block text-xs font-semibold text-slate-600">
                  {t('form.accountOrCardLabel')}
                </label>
                {cards.length === 0 && (
                  <p className="mb-2 text-[11px] text-amber-700">
                    {t('form.noCardsHint')}
                  </p>
                )}
                <select
                  id="account"
                  value={cardId}
                  disabled={cards.length === 0}
                  onChange={(e) => handleCardIdChange(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-[#202B33] outline-none focus:border-[#202B33] disabled:bg-slate-50"
                >
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {cardExpenseOptionLabel(c)}
                    </option>
                  ))}
                </select>
                {isSelectedCardCredit ? (
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {t('form.creditHint')}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {t('form.debitHint')}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-3.5">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-500">{t('form.availableCash')}</span>
                    <span className="font-semibold text-[#202B33] tabular-nums">
                      {formatCurrencyMXN(cashBalance)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-600">{t('form.depositMethodLabel')}</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <button
                type="button"
                aria-pressed={depositMethod === 'debito'}
                onClick={() => setDepositMethod('debito')}
                className={cn(
                  'h-11 rounded-lg px-4 flex items-center justify-center gap-2 text-xs sm:text-sm transition cursor-pointer select-none',
                  depositMethod === 'debito'
                    ? 'bg-[#E8EBED] text-[#202B33] border border-[#D5DCD9] shadow-2xs font-semibold'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium',
                )}
              >
                <CreditCard className="w-4 h-4 text-slate-500" />
                <span>{t('form.debitAccountButton')}</span>
              </button>
              <button
                type="button"
                aria-pressed={depositMethod === 'efectivo'}
                onClick={() => setDepositMethod('efectivo')}
                className={cn(
                  'h-11 rounded-lg px-4 flex items-center justify-center gap-2 text-xs sm:text-sm transition cursor-pointer select-none',
                  depositMethod === 'efectivo'
                    ? 'bg-[#E8EBED] text-[#202B33] border border-[#D5DCD9] shadow-2xs font-semibold'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium',
                )}
              >
                <Banknote className="w-4 h-4 text-slate-500" />
                <span>{t('form.cashButton')}</span>
              </button>
            </div>

            {depositMethod === 'debito' && (
              <div className="mt-3.5">
                <label htmlFor="debit-account" className="mb-1.5 block text-xs font-semibold text-slate-600">
                  {t('form.debitAccountLabel')}
                </label>
                {debitAccounts.length === 0 && (
                  <p className="mb-2 text-[11px] text-amber-700">
                    {t('form.noDebitAccountsHint')}
                  </p>
                )}
                <select
                  id="debit-account"
                  value={debitAccountId}
                  disabled={debitAccounts.length === 0}
                  onChange={(e) => setDebitAccountId(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-[#202B33] outline-none focus:border-[#202B33] disabled:bg-slate-50"
                >
                  {debitAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {t('form.debitAccountOption', { name: a.name, balance: formatMXN(a.balance) })}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* 7. Control de Recurrencia */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-600" id="rec-label">
            {t('form.recurrenceLabel')}
          </span>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3" role="radiogroup" aria-labelledby="rec-label">
            {RECURRENCE_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={recurrence === r}
                onClick={() => setRecurrence(r)}
                className={cn(
                  'h-11 rounded-lg text-xs sm:text-sm font-semibold transition flex items-center justify-center cursor-pointer select-none',
                  recurrence === r
                    ? 'bg-[#E8EBED] text-[#202B33] border border-[#D5DCD9] shadow-2xs font-semibold'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium',
                )}
              >
                {t(`form.recurrence.${r}`)}
              </button>
            ))}
          </div>
          {recurrence !== 'Puntual' && (
            <p className="mt-2 text-xs text-slate-400">
              {t(`form.recurrenceHint.${recurrence}`)}
            </p>
          )}
        </div>

        {/* Mensaje de validación operativa */}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-medium text-rose-700"
          >
            {error}
          </p>
        )}

        {/* 8. Pie de Formulario */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <span className="text-xs text-[#778089]">
            {type === 'gasto' ? t('form.willRecordExpense') : t('form.willRecordIncome')}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/movimientos')}
              className="text-xs sm:text-sm font-medium text-[#778089] hover:text-[#202B33] transition-colors cursor-pointer"
            >
              {t('form.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-10 px-5 rounded-xl bg-[#202B33] hover:bg-[#141A29] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-all active:scale-[0.98] select-none cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isSaving ? t('form.saving') : type === 'gasto' ? t('form.submitExpense') : t('form.submitIncome')}
            </button>
          </div>
        </div>
      </form>
      )}
    </div>
  );
}

