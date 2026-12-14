import { useState, type ReactNode } from 'react';
import { AlertCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getLocale } from '../../i18n';
import { cn, formatMXN } from '../../lib/utils';
import type { AlertLevel, PiggyBlock } from './piggyBlockTypes';

type Translate = ReturnType<typeof useTranslation<'piggy'>>['t'];

const SCREEN_PATHS: Partial<Record<PiggyBlock['type'], string>> = {
  movements: '/movimientos',
  spendingByCategory: '/historial',
  cards: '/tarjetas',
  pockets: '/apartados',
  calendarEvents: '/calendario',
  balanceProjection: '/calendario',
  budgets: '/',
};

const toDate = (iso: string) => new Date(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00`);
const day = (iso: string) => toDate(iso).toLocaleDateString(getLocale(), { day: 'numeric', month: 'short' });
const month = (iso: string) => toDate(iso).toLocaleDateString(getLocale(), { month: 'short' });

/** Pinta un bloque. Un `type` que el front todavía no conoce no muestra nada. */
export default function PiggyBlockView({ block, onNavigate }: { block: PiggyBlock; onNavigate?: () => void }) {
  const { t } = useTranslation('piggy');
  const view = renderBlock(block, t);
  if (!view) return null;
  const screenPath = SCREEN_PATHS[block.type];
  return (
    <section className="w-full rounded-2xl border border-[#EBE7E0] bg-white p-3.5 shadow-2xs">
      <header className="mb-2.5 flex items-baseline justify-between gap-3">
        <h3 className="text-xs font-bold text-[#202B33]">{view.title}</h3>
        {view.detail && <span className="text-[11px] text-[#64748B]">{view.detail}</span>}
      </header>
      {view.body}
      {screenPath && (
        <Link
          to={screenPath}
          onClick={onNavigate}
          className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#315B50] hover:underline"
        >
          {t(`blocks.screens.${block.type}`)} <ArrowRight className="h-3 w-3" />
        </Link>
      )}
    </section>
  );
}

function renderBlock(block: PiggyBlock, t: Translate): { title: string; detail?: string; body: ReactNode } | null {
  switch (block.type) {
    case 'monthSummary': {
      const { monthIncome, monthExpense } = block.data.summary;
      return {
        title: t('blocks.monthSummary.title'),
        detail: toDate(block.data.month).toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' }),
        body: (
          <div className="grid grid-cols-3 gap-2">
            <Tile label={t('blocks.monthSummary.income')} value={monthIncome} />
            <Tile label={t('blocks.monthSummary.expenses')} value={monthExpense} />
            <Tile label={t('blocks.monthSummary.remaining')} value={monthIncome - monthExpense} strong />
          </div>
        ),
      };
    }
    case 'spendingByCategory': {
      const visible = block.data.categories.length > 6 ? 5 : 6; // para no mostrar "Otras 1"
      const top = block.data.categories.slice(0, visible);
      const rest = block.data.categories.slice(visible);
      const rows = top.map((c) => ({
        label: c.category?.name ?? t('blocks.spendingByCategory.uncategorized'),
        amount: c.amount,
        hint: t('blocks.spendingByCategory.movement', { count: c.movements, percentage: c.percentage }),
      }));
      if (rest.length > 0) {
        const amount = rest.reduce((sum, c) => sum + c.amount, 0);
        rows.push({
          label: t('blocks.spendingByCategory.others', { count: rest.length }),
          amount,
          hint: rest.map((c) => c.category?.name).join(', '),
        });
      }
      const max = Math.max(...rows.map((r) => r.amount));
      return {
        title: t('blocks.spendingByCategory.title', { total: formatMXN(block.data.total) }),
        detail: `${day(block.data.from)} – ${day(block.data.to)}`,
        body: (
          <ul className="space-y-2.5">
            {rows.map((r) => (
              <li key={r.label} title={r.hint}>
                <Row label={r.label} value={formatMXN(r.amount)} />
                <div className="mt-1 h-2">
                  <div className="h-full rounded-r bg-[#315B50] piggy-bar" style={{ width: `${(r.amount / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ),
      };
    }
    case 'movements':
      return {
        title: t('blocks.movements.title'),
        detail:
          block.data.total > block.data.items.length
            ? t('blocks.movements.detail', { shown: block.data.items.length, total: block.data.total })
            : undefined,
        body: (
          <Table
            headers={[t('blocks.movements.date'), t('blocks.movements.concept'), t('blocks.movements.amount')]}
            firstColumnCompact
            rows={block.data.items.map((m) => ({
              key: m.id,
              cells: [
                day(m.date),
                <TwoLines key="concepto" top={m.title} bottom={m.category?.name ?? m.pocket?.name ?? m.account.name} />,
                <span key="monto" className={cn(m.kind === 'income' && 'font-semibold text-emerald-700')}>
                  {m.kind === 'income' ? '+' : m.kind === 'expense' ? '−' : ''}
                  {formatMXN(m.amount)}
                </span>,
              ],
            }))}
          />
        ),
      };
    case 'accounts':
      return {
        title: t('blocks.accounts.title'),
        body: (
          <Table
            headers={[t('blocks.accounts.account'), t('blocks.accounts.balance')]}
            rows={block.data.map((a) => ({ key: a.id, cells: [a.name, formatMXN(a.balance)] }))}
          />
        ),
      };
    case 'cards':
      return {
        title: t('blocks.cards.title'),
        body: (
          <Table
            headers={[t('blocks.cards.card'), t('blocks.cards.dueDate'), t('blocks.cards.amountDue')]}
            rows={block.data.map((c) => ({
              key: c.id,
              cells: [
                <TwoLines
                  key="tarjeta"
                  top={c.alias}
                  bottom={c.last4 ? `•••• ${c.last4}` : c.type === 'credit' ? t('blocks.cards.credit') : t('blocks.cards.debit')}
                />,
                c.nextDueDate ? day(c.nextDueDate) : '—',
                c.paymentToAvoidInterest === null ? '—' : formatMXN(c.paymentToAvoidInterest),
              ],
            }))}
          />
        ),
      };
    case 'calendarEvents':
      return {
        title: t('blocks.calendarEvents.title'),
        body: (
          <Table
            headers={[t('blocks.calendarEvents.date'), t('blocks.calendarEvents.concept'), t('blocks.calendarEvents.amount')]}
            firstColumnCompact
            rows={block.data.map((e, i) => ({
              key: `${e.date}-${i}`,
              cells: [
                day(e.date),
                e.type === 'cutoff'
                  ? t('blocks.calendarEvents.cutoff', { title: e.title })
                  : e.source.type === 'card'
                    ? t('blocks.calendarEvents.payment', { title: e.title })
                    : e.title,
                e.amount === null ? '—' : `${e.type === 'income' ? '+' : '−'}${formatMXN(e.amount)}`,
              ],
            }))}
          />
        ),
      };
    case 'budgets':
      return {
        title: t('blocks.budgets.title'),
        body: (
          <ul className="space-y-3">
            {block.data.map((b) => (
              <li key={b.id}>
                <Row
                  label={b.category.name}
                  value={t('blocks.budgets.of', { spent: formatMXN(b.spent), limit: formatMXN(b.limit) })}
                />
                <Progress percentage={b.percentage} level={b.alertLevel} />
                <LevelLabel level={b.alertLevel} percentage={b.percentage} />
              </li>
            ))}
          </ul>
        ),
      };
    case 'pockets':
      return {
        title: t('blocks.pockets.title'),
        body: (
          <ul className="space-y-3">
            {block.data.map((p) => (
              <li key={p.id}>
                <Row
                  label={p.name}
                  value={
                    p.targetAmount === null
                      ? formatMXN(p.balance)
                      : t('blocks.pockets.of', { balance: formatMXN(p.balance), target: formatMXN(p.targetAmount) })
                  }
                />
                {p.progress !== null && <Progress percentage={p.progress} level="none" />}
              </li>
            ))}
          </ul>
        ),
      };
    case 'alerts':
      return {
        title: t('blocks.alerts.title'),
        body: (
          <ul className="space-y-2">
            {block.data.map((a) => (
              <li key={a.id} className="flex items-start gap-2 text-xs text-[#202B33]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                {a.type === 'budget' && t('blocks.alerts.budget', { category: a.category.name, percentage: a.percentage })}
                {a.type === 'cardPayment' &&
                  t('blocks.alerts.cardPayment', { amount: formatMXN(a.amount), card: a.card.alias, date: day(a.dueDate) })}
                {a.type === 'pocketGoal' &&
                  t('blocks.alerts.pocketGoal', { pocket: a.pocket.name, progress: a.progress, date: day(a.targetDate) })}
              </li>
            ))}
          </ul>
        ),
      };
    case 'netWorthHistory': {
      const last = block.data.at(-1);
      return {
        title: t('blocks.netWorthHistory.title'),
        detail: last && formatMXN(last.netWorth),
        body: (
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={block.data} margin={{ top: 6, right: 8, bottom: 0, left: 8 }}>
                <XAxis dataKey="month" tickFormatter={month} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis hide domain={[0, 'dataMax']} />
                <Tooltip
                  cursor={{ stroke: '#CBD5E1' }}
                  formatter={(value) => [formatMXN(Number(value)), t('blocks.netWorthHistory.tooltip')]}
                  labelFormatter={(label) => month(String(label))}
                  contentStyle={{ fontSize: 11, borderRadius: 10, border: '1px solid #EBE7E0' }}
                  itemStyle={{ color: '#202B33' }}
                />
                <Area dataKey="netWorth" type="monotone" isAnimationActive={false} stroke="#315B50" strokeWidth={2} fill="#DDE8E2" activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ),
      };
    }
    case 'balanceProjection': {
      const p = block.data;
      const lines: [string, number][] = [
        [t('blocks.balanceProjection.freeBalanceToday'), p.freeBalance],
        [t('blocks.balanceProjection.scheduledIncome'), p.incomeUntilDate],
        [t('blocks.balanceProjection.scheduledPayments'), -p.paymentsUntilDate],
        [t('blocks.balanceProjection.extraIncome'), p.extraIncome],
        [t('blocks.balanceProjection.purchase'), -p.extraExpense],
        [t('blocks.balanceProjection.savings'), -p.savingsUntilDate],
      ];
      return {
        title: t('blocks.balanceProjection.title', { date: day(p.date) }),
        detail: t('blocks.balanceProjection.detail'),
        body: (
          <>
            <p className={cn('text-2xl font-bold tabular-nums', p.projectedFreeBalance < 0 ? 'text-rose-700' : 'text-[#202B33]')}>
              {formatMXN(p.projectedFreeBalance)}
            </p>
            <p className="mb-2.5 text-[11px] text-[#64748B]">{t('blocks.balanceProjection.freeToSpend')}</p>
            <div className="space-y-1 border-t border-slate-100 pt-2">
              {lines.filter(([, amount]) => amount !== 0).map(([label, amount]) => (
                <Row key={label} label={label} value={formatMXN(amount)} light />
              ))}
            </div>
          </>
        ),
      };
    }
    default:
      return null;
  }
}

function Tile({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={cn('rounded-xl px-2.5 py-2', strong ? 'bg-[#DDE8E2]' : 'bg-[#F7F6F2]')}>
      <p className="text-[10px] text-[#64748B]">{label}</p>
      <p className="text-xs font-bold tabular-nums text-[#202B33]">{formatMXN(value)}</p>
    </div>
  );
}

function Row({ label, value, light }: { label: string; value: string; light?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-xs">
      <span className={cn('truncate', light ? 'text-[#64748B]' : 'font-medium text-[#202B33]')}>{label}</span>
      <span className="shrink-0 tabular-nums text-[#535F68]">{value}</span>
    </div>
  );
}

function TwoLines({ top, bottom }: { top: string; bottom: string }) {
  return (
    <>
      <span className="block truncate font-medium text-[#202B33]">{top}</span>
      <span className="block truncate text-[10px] text-[#64748B]">{bottom}</span>
    </>
  );
}

const LEVEL_BAR: Record<AlertLevel, string> = { none: 'bg-[#315B50]', warning: 'bg-amber-500', exceeded: 'bg-rose-500' };

function Progress({ percentage, level }: { percentage: number; level: AlertLevel }) {
  return (
    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F1F5F9]">
      <div className={cn('h-full rounded-full piggy-bar', LEVEL_BAR[level])} style={{ width: `${Math.min(percentage, 100)}%` }} />
    </div>
  );
}

function LevelLabel({ level, percentage }: { level: AlertLevel; percentage: number }) {
  const { t } = useTranslation('piggy');
  if (level === 'none') return null;
  const exceeded = level === 'exceeded';
  const Icon = exceeded ? AlertCircle : AlertTriangle;
  return (
    <p className={cn('mt-1 flex items-center gap-1 text-[10px] font-medium', exceeded ? 'text-rose-700' : 'text-amber-700')}>
      <Icon className="h-3 w-3" /> {exceeded ? t('blocks.budgets.exceeded') : t('blocks.budgets.warning')} · {percentage}%
    </p>
  );
}

const VISIBLE_ROWS = 5;

function Table({
  headers,
  rows,
  firstColumnCompact = false,
}: {
  headers: string[];
  rows: { key: string; cells: ReactNode[] }[];
  firstColumnCompact?: boolean;
}) {
  const { t } = useTranslation('piggy');
  const [open, setOpen] = useState(false);
  const last = headers.length - 1;
  return (
    <>
      <table className="w-full table-fixed text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 text-[10px] text-[#64748B]">
            {headers.map((h, i) => (
              <th key={h} className={cn('pb-1.5 pr-2 font-medium', i === last && 'w-28 pr-0 text-right', firstColumnCompact && i === 0 && 'w-16')}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(open ? rows : rows.slice(0, VISIBLE_ROWS)).map((row) => (
            <tr key={row.key} className="border-b border-slate-50 last:border-0">
              {row.cells.map((cell, i) => (
                <td key={i} className={cn('py-2 pr-2 align-top text-[#535F68]', i === last && 'pr-0 text-right tabular-nums text-[#202B33]')}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > VISIBLE_ROWS && (
        <button type="button" onClick={() => setOpen(!open)} className="mt-1 block text-[11px] font-semibold text-[#778089] hover:underline cursor-pointer">
          {open ? t('blocks.seeLess') : t('blocks.seeAll', { count: rows.length })}
        </button>
      )}
    </>
  );
}

/** Los tres puntitos mientras Piggy contesta. */
export function TypingDots() {
  const { t } = useTranslation('piggy');
  return (
    <span role="status" aria-label={t('blocks.typingAriaLabel')} className="flex gap-1 py-1">
      {[0, 150, 300].map((delay) => (
        <span key={delay} className="h-1.5 w-1.5 rounded-full bg-[#94A3B8] motion-safe:animate-bounce" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </span>
  );
}
