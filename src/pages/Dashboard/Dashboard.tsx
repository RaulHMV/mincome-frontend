import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Banknote, Calendar, Landmark, Plus, Wallet } from 'lucide-react';
import { ErrorState, LoadingState } from '../../components/common/PageState';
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

function buildMetrics(data: DashboardData): MetricItem[] {
  const { summary } = data;
  const monthName = monthLabel(data.month).split(' ')[0];
  const expenseShare = summary.monthIncome > 0 ? Math.round((summary.monthExpense / summary.monthIncome) * 100) : null;
  return [
    {
      title: 'Patrimonio Total',
      value: formatCurrencyMXN(summary.netWorth),
      subtitle: 'Saldo Libre + Capital en Apartados',
      icon: Landmark,
      color: 'text-[#202B33]',
    },
    {
      title: 'Saldo Libre',
      value: formatCurrencyMXN(summary.freeBalance),
      subtitle: 'Efectivo + cuentas de débito',
      icon: Banknote,
      color: 'text-emerald-600',
    },
    {
      title: 'Capital en Apartados',
      value: formatCurrencyMXN(summary.pocketsBalance),
      subtitle:
        summary.pocketsInProgress === 1 ? '1 meta en progreso' : `${summary.pocketsInProgress} metas en progreso`,
      icon: Wallet,
      color: 'text-[#315B50]',
    },
    {
      title: 'Gasto del Mes',
      value: formatCurrencyMXN(summary.monthExpense),
      subtitle:
        expenseShare === null ? `Sin ingresos registrados en ${monthName}` : `${expenseShare}% de tus ingresos de ${monthName}`,
      icon: ArrowUpRight,
      color: 'text-[#202B33]',
    },
  ];
}

function toRecentItem(m: Movement): RecentTransactionItem {
  const isOutflow = m.kind === 'expense' || m.kind === 'transfer';
  const category =
    m.category?.name ??
    (m.kind === 'transfer' ? 'Traspaso' : m.kind === 'pocketDeposit' || m.kind === 'pocketWithdrawal' ? 'Apartado' : '');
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
  const navigate = useNavigate();
  const [period, setPeriod] = useState<ChartPeriod>('6m');
  const firstName = useAppSelector(selectUserFirstName);

  const { data, isLoading, error, refetch } = useGetDashboardQuery();
  const budgetState = useDashboardBudgets(data?.budgets ?? [], data?.month);

  const metrics = useMemo(() => (data ? buildMetrics(data) : []), [data]);
  const recentItems = useMemo(() => (data ? data.recentMovements.map(toRecentItem) : []), [data]);
  const chart = useMemo(
    () => buildNetWorthChart(data?.netWorthHistory ?? [], period, shortMonthLabel),
    [data, period],
  );

  return (
    <div className="space-y-4 font-sans">
      {/* 1. Cabecera con botón y píldora del mes */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#202B33] tracking-tight">Tu dinero, en perspectiva</h1>
          <p className="text-xs sm:text-sm text-[#778089] mt-0.5">Hola, {firstName}. Este es tu resumen financiero de hoy.</p>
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
            <span>Nuevo Movimiento</span>
          </button>
        </div>
      </div>

      {isLoading && <LoadingState label="Cargando tu resumen…" />}
      {!isLoading && !data && (
        <ErrorState message={apiErrorMessage(error, 'No pudimos cargar tu resumen.')} onRetry={() => void refetch()} />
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
