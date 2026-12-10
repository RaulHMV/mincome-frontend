import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CreditCard } from 'lucide-react';
import { cn, formatDate, formatMXN } from '../../lib/utils';
import type { PiggyBlock } from './piggyBlockTypes';

export type { PiggyBlock, PiggyBlockType } from './piggyBlockTypes';

const GREEN = '#315B50';
const GREEN_LIGHT = '#DDE8E2';
const GRAY = '#64748B';
const BORDER = '#EBE7E0';
const INK = '#202B33';

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const compact = (v: number) =>
  new Intl.NumberFormat('es-MX', { notation: 'compact', maximumFractionDigits: 1 }).format(v);

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="w-full rounded-2xl border border-[#EBE7E0] bg-white p-3.5 shadow-2xs">
      <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-[#64748B]">{title}</h3>
      {children}
    </section>
  );
}

function Bar({ pct, label, over, warn }: { pct: number; label: string; over?: boolean; warn?: boolean }) {
  const width = Math.max(0, Math.min(100, pct));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
      className="h-2 w-full overflow-hidden rounded-full bg-[#DDE8E2]"
    >
      <div
        className={cn('piggy-bar h-full rounded-full', over ? 'bg-red-500' : warn ? 'bg-amber-500' : 'bg-[#315B50]')}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

function Spending({ data }: { data: Extract<PiggyBlock, { type: 'spendingByCategory' }>['data'] }) {
  const total = data.total ?? data.categories.reduce((s, c) => s + c.amount, 0);
  return (
    <Card title="Gastos por categoría">
      <p className="mb-3 text-2xl font-bold text-[#202B33]">{formatMXN(total)}</p>
      <ul className="space-y-3">
        {data.categories.map((c) => {
          const pct = c.percent ?? (total ? (c.amount / total) * 100 : 0);
          return (
            <li key={c.name}>
              <div className="mb-1 flex justify-between gap-2 text-xs">
                <span className="font-medium text-[#202B33]">{c.name}</span>
                <span className="text-[#64748B]">
                  {formatMXN(c.amount)} · {Math.round(pct)}%
                </span>
              </div>
              <Bar pct={pct} label={`${c.name}: ${Math.round(pct)}% del gasto`} />
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Transactions({ data }: { data: Extract<PiggyBlock, { type: 'transactions' }>['data'] }) {
  const [all, setAll] = useState(false);
  const LIMIT = 5;
  const items = all ? data.items : data.items.slice(0, LIMIT);
  return (
    <Card title="Movimientos">
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">Movimientos recientes</caption>
          <thead>
            <tr className="text-[#64748B]">
              <th scope="col" className="px-1 pb-2 font-medium">Concepto</th>
              <th scope="col" className="px-1 pb-2 text-right font-medium">Monto</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t, i) => {
              const income = t.type === 'income';
              return (
                <tr key={t.id ?? i} className="border-t border-[#EBE7E0]">
                  <td className="px-1 py-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                          income ? 'bg-[#DDE8E2] text-[#315B50]' : 'bg-[#F7F6F2] text-[#64748B]',
                        )}
                        aria-hidden="true"
                      >
                        {income ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-[#202B33]">{t.concept}</span>
                        <span className="block text-[11px] text-[#64748B]">
                          {formatDate(t.date)}
                          {t.category ? ` · ${t.category}` : ''}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className={cn('whitespace-nowrap px-1 py-2 text-right font-semibold', income ? 'text-[#315B50]' : 'text-[#202B33]')}>
                    {income ? '+' : '−'}
                    {formatMXN(Math.abs(t.amount))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {data.items.length > LIMIT && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          aria-expanded={all}
          className="mt-2 w-full cursor-pointer rounded-xl bg-[#DDE8E2] py-1.5 text-xs font-semibold text-[#315B50] transition hover:bg-[#cfddd6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315B50]"
        >
          {all ? 'Ver menos' : `Ver los ${data.items.length}`}
        </button>
      )}
    </Card>
  );
}

function Budgets({ data }: { data: Extract<PiggyBlock, { type: 'budgets' }>['data'] }) {
  return (
    <Card title="Presupuestos">
      <ul className="space-y-3">
        {data.items.map((b) => {
          const pct = b.limit ? (b.spent / b.limit) * 100 : 0;
          const over = pct > 100;
          return (
            <li key={b.category}>
              <div className="mb-1 flex justify-between gap-2 text-xs">
                <span className="flex items-center gap-1 font-medium text-[#202B33]">
                  {b.category}
                  {(over || pct >= 80) && (
                    <AlertTriangle
                      className={cn('h-3 w-3', over ? 'text-red-500' : 'text-amber-500')}
                      aria-label={over ? 'Presupuesto superado' : 'Cerca del límite'}
                    />
                  )}
                </span>
                <span className="text-[#64748B]">
                  {formatMXN(b.spent)} de {formatMXN(b.limit)} · {Math.round(pct)}%
                </span>
              </div>
              <Bar pct={pct} over={over} warn={pct >= 80} label={`${b.category}: ${Math.round(pct)}% del presupuesto`} />
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Savings({ data }: { data: Extract<PiggyBlock, { type: 'savings' }>['data'] }) {
  return (
    <Card title="Apartados">
      <ul className="space-y-3">
        {data.items.map((s) => {
          const pct = s.target ? (s.saved / s.target) * 100 : 0;
          return (
            <li key={s.name}>
              <div className="mb-1 flex justify-between gap-2 text-xs">
                <span className="font-medium text-[#202B33]">{s.name}</span>
                <span className="text-[#64748B]">
                  {formatMXN(s.saved)} de {formatMXN(s.target)}
                </span>
              </div>
              <Bar pct={pct} label={`${s.name}: ${Math.round(pct)}% de la meta`} />
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Cards({ data }: { data: Extract<PiggyBlock, { type: 'cards' }>['data'] }) {
  const sorted = [...data.items].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return (
    <Card title="Tarjetas">
      <ul className="space-y-2">
        {sorted.map((c, i) => (
          <li
            key={`${c.name}${c.last4 ?? ''}`}
            className={cn('flex items-center gap-3 rounded-xl border p-2.5', i === 0 ? 'border-[#315B50] bg-[#DDE8E2]/40' : 'border-[#EBE7E0] bg-[#F7F6F2]')}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#315B50]" aria-hidden="true">
              <CreditCard className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-[#202B33]">
                {c.name}
                {c.last4 ? ` ·· ${c.last4}` : ''}
              </span>
              <span className="block text-[11px] text-[#64748B]">Vence {formatDate(c.dueDate)}</span>
            </span>
            <span className="text-right text-xs font-semibold text-[#202B33]">
              {formatMXN(c.balance)}
              {c.limit ? <span className="block text-[11px] font-normal text-[#64748B]">de {formatMXN(c.limit)}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Chart({
  title,
  label,
  points,
}: {
  title: string;
  label: string;
  points: { label: string; actual?: number | null; projected?: number | null }[];
}) {
  const hasProjection = points.some((p) => p.projected != null);
  const id = title.replace(/\s/g, '');
  return (
    <Card title={title}>
      <div role="img" aria-label={label} className="h-44 w-full text-[11px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={GREEN} stopOpacity={0.35} />
                <stop offset="100%" stopColor={GREEN_LIGHT} stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={BORDER} vertical={false} />
            <XAxis dataKey="label" tick={{ fill: GRAY, fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: GRAY, fontSize: 11 }} tickLine={false} axisLine={false} width={40} tickFormatter={compact} />
            <Tooltip
              formatter={(v) => formatMXN(Number(v))}
              contentStyle={{ borderRadius: 12, border: `1px solid ${BORDER}`, fontSize: 12, color: INK }}
            />
            <Area
              type="monotone"
              dataKey="actual"
              name="Real"
              stroke={GREEN}
              strokeWidth={2}
              fill={`url(#${id})`}
              isAnimationActive={!reducedMotion()}
              connectNulls
            />
            {hasProjection && (
              <Area
                type="monotone"
                dataKey="projected"
                name="Proyección"
                stroke={GREEN}
                strokeWidth={2}
                strokeDasharray="5 4"
                fill="none"
                isAnimationActive={!reducedMotion()}
                connectNulls
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function PiggyBlockView({ block }: { block: PiggyBlock }) {
  switch (block.type) {
    case 'spendingByCategory':
      return <Spending data={block.data} />;
    case 'transactions':
      return <Transactions data={block.data} />;
    case 'budgets':
      return <Budgets data={block.data} />;
    case 'savings':
      return <Savings data={block.data} />;
    case 'cards':
      return <Cards data={block.data} />;
    case 'netWorthEvolution':
      return (
        <Chart
          title="Evolución del patrimonio"
          label="Gráfica de la evolución de tu patrimonio"
          points={block.data.points.map((p) => ({ label: p.label, actual: p.value }))}
        />
      );
    case 'projection':
      return <Chart title="Proyección" label="Gráfica de la proyección de tu patrimonio" points={block.data.points} />;
    default:
      return null;
  }
}

export default function PiggyBlocks({ blocks }: { blocks: PiggyBlock[] }) {
  if (!blocks.length) return null;
  return (
    <div className="w-full space-y-2.5">
      {blocks.map((b, i) => (
        <PiggyBlockView key={`${b.type}${i}`} block={b} />
      ))}
    </div>
  );
}
