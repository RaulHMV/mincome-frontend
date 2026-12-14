import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { TFunction } from 'i18next';
import { ArrowUpRight, Banknote, Calendar, Landmark, Plus, Wallet } from 'lucide-react';
import { ErrorState, LoadingState } from '../../components/common/PageState';
import { getLocale } from '../../i18n';
import { iconFor } from '../../lib/category-icons';
import { monthLabel, shortMonthLabel } from '../../lib/dates';
import { apiErrorMessage, useGetDashboardQuery } from '../../store/api';
import { useAppSelector } from '../../store/hooks';
import { selectUserFirstName } from '../../store/slices/authSlice';
import AdjustLimitsModal from './Components/AdjustLimitsModal';
import BalanceCards from './Components/BalanceCards';
import BudgetMonitor from './Components/BudgetMonitor';
import IncomeExpenseChart from './Components/IncomeExpenseChart';
import RecentMovements from './Components/RecentMovements';
import { buildNetWorthChart, formatCurrencyMXN, formatTransactionDate } from './functions/dashboardHelpers';
import { useDashboardBudgets } from './hooks/useDashboardBudgets';
import type { ChartPeriod, MetricItem, RecentTransactionItem } from './types/dashboard.types';
import type { Dashboard as DashboardData, Movement } from '../../lib/api/schemas';

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const SIGN_BY_KIND: Record<Movement['kind'], string> = {
  income: '+',
  pocketWithdrawal: '+',
  expense: '-',
  transfer: '-',
  pocketDeposit: '',
};

function buildMetrics(data: DashboardData, t: TFunction<'dashboard'>): MetricItem[] {
  const { summary } = data;
  const monthName = monthLabel(data.month).split(' ')[0];
  const expenseShare = summary.monthIncome > 0 ? Math.round((summary.monthExpense / summary.monthIncome) * 100) : null;
  return [
    {
      title: t('metrics.netWorth.title'),
      value: formatCurrencyMXN(summary.netWorth),
      subtitle: t('metrics.netWorth.subtitle'),
      icon: Landmark,
      color: 'text-[#202B33]',
    },
    {
      title: t('metrics.freeBalance.title'),
      value: formatCurrencyMXN(summary.freeBalance),
      subtitle: t('metrics.freeBalance.subtitle'),
      icon: Banknote,
      color: 'text-emerald-600',
    },
    {
      title: t('metrics.pocketsBalance.title'),
      value: formatCurrencyMXN(summary.pocketsBalance),
      subtitle: t('metrics.pocketsBalance.inProgress', { count: summary.pocketsInProgress }),
      icon: Wallet,
      color: 'text-[#315B50]',
    },
    {
      title: t('metrics.monthExpense.title'),
      value: formatCurrencyMXN(summary.monthExpense),
      subtitle:
        expenseShare === null
          ? t('metrics.monthExpense.noIncome', { month: monthName })
          : t('metrics.monthExpense.shareOfIncome', { share: expenseShare, month: monthName }),
      icon: ArrowUpRight,
      color: 'text-[#202B33]',
    },
  ];
}

function toRecentItem(m: Movement, t: TFunction<'dashboard'>): RecentTransactionItem {
  const isOutflow = m.kind === 'expense' || m.kind === 'transfer';
  const category =
    m.category?.name ??
    (m.kind === 'transfer'
      ? t('recent.fallbackTransfer')
      : m.kind === 'pocketDeposit' || m.kind === 'pocketWithdrawal'
        ? t('recent.fallbackPocket')
        : '');
  return {
    id: m.id,
    name: m.title,
    category,
    date: formatTransactionDate(m.date),
    amount: `${SIGN_BY_KIND[m.kind]}${formatCurrencyMXN(m.amount)}`,
    tone: isOutflow ? 'text-[#202B33]' : 'text-emerald-600',
    icon: iconFor(m.category?.icon ?? m.pocket?.icon ?? m.icon),
  };
}

export default function Dashboard() {
  const { t } = useTranslation('dashboard');
  const locale = getLocale();
  const navigate = useNavigate();
  const [period, setPeriod] = useState<ChartPeriod>('6m');
  const firstName = useAppSelector(selectUserFirstName);

  const { data, isLoading, error, refetch } = useGetDashboardQuery();
  const budgetState = useDashboardBudgets(data?.budgets ?? [], data?.month);

  const metrics = useMemo(() => (data ? buildMetrics(data, t) : []), [data, t]);
  const recentItems = useMemo(() => (data ? data.recentMovements.map((m) => toRecentItem(m, t)) : []), [data, t]);
  const chart = useMemo(
    () => buildNetWorthChart(data?.netWorthHistory ?? [], period, shortMonthLabel, locale),
    [data, period, locale],
  );

  return (
    <div className="space-y-4 font-sans">
      {/* 1. Cabecera con botón y píldora del mes */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#202B33] tracking-tight">{t('header.title')}</h1>
          <p className="text-xs sm:text-sm text-[#778089] mt-0.5">{t('header.greeting', { name: firstName })}</p>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto">
          {data && (
            <div className="h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#535F68] flex items-center gap-2 shadow-2xs select-none">
              <Calendar className="w-4 h-4 text-[#778089] stroke-[1.5]" />
              <span>{capitalize(monthLabel(data.month))}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('/movimientos/nuevo')}
            className="h-10 px-4 rounded-xl bg-[#202B33] hover:bg-[#141A29] text-white text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 stroke-[1.5]" />
            <span>{t('header.newMovement')}</span>
          </button>
        </div>
      </div>

      {isLoading && <LoadingState label={t('loading')} />}
      {!isLoading && !data && (
        <ErrorState message={apiErrorMessage(error, t('loadError'))} onRetry={() => void refetch()} />
      )}

      {data && (
        <>
          {/* 2 & 3. Tarjetas métricas y banner de Crédito Utilizado */}
          <BalanceCards metrics={metrics} creditUsed={data.credit.used} creditLimit={data.credit.limit} />

          {/* 4 & 5. Gráfica de patrimonio y presupuestos del mes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start mb-4">
            <IncomeExpenseChart
              period={period}
              chartBars={chart.bars}
              levels={chart.levels}
              onPeriodChange={setPeriod}
              footerLabel={`${capitalize(monthLabel(data.month))}: ${formatCurrencyMXN(data.summary.netWorth)}`}
            />
            <BudgetMonitor budgets={budgetState.budgets} onAdjustLimits={budgetState.openModal} />
          </div>

          {/* 6. Últimos movimientos */}
          <RecentMovements transactions={recentItems} />

          <AdjustLimitsModal
            isOpen={budgetState.isModalOpen}
            rows={budgetState.limitRows}
            onClose={budgetState.closeModal}
            onSave={(values) => void budgetState.saveBudgets(values)}
            isSaving={budgetState.isSaving}
            saveError={budgetState.saveError}
          />
        </>
      )}
    </div>
  );
}
