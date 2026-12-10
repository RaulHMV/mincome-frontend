import type { PiggyBlock } from './piggyBlockTypes';

/*
 * Respuestas de ejemplo para ver el chat sin back (VITE_PIGGY_DEMO=true).
 * Los datos son de octubre de 2026, como los de src/data/mockData.ts.
 */

export interface DemoReply {
  content: string;
  blocks: PiggyBlock[];
}

const budgets: PiggyBlock = {
  type: 'budgets',
  data: [
    { id: 'b1', category: { name: 'Transporte' }, limit: 800, spent: 820, percentage: 102, alertLevel: 'exceeded' },
    { id: 'b2', category: { name: 'Comida' }, limit: 1500, spent: 1260, percentage: 84, alertLevel: 'warning' },
    { id: 'b3', category: { name: 'Compras' }, limit: 1000, spent: 840, percentage: 84, alertLevel: 'warning' },
    { id: 'b4', category: { name: 'Servicios' }, limit: 900, spent: 675, percentage: 75, alertLevel: 'none' },
    { id: 'b5', category: { name: 'Hogar' }, limit: 1000, spent: 500, percentage: 50, alertLevel: 'none' },
  ],
};

const cards: PiggyBlock = {
  type: 'cards',
  data: [
    { id: 'c1', alias: 'BBVA Oro', last4: '4821', type: 'credit', nextDueDate: '2026-11-02', paymentToAvoidInterest: 1650 },
    { id: 'c2', alias: 'Nu Morada', last4: '3306', type: 'credit', nextDueDate: '2026-11-10', paymentToAvoidInterest: 800 },
    { id: 'c3', alias: 'Nómina Santander', last4: '7712', type: 'debit', nextDueDate: null, paymentToAvoidInterest: null },
  ],
};

/** Al 10 de noviembre: $6,450 libres + $5,000 de nómina − $5,650 de renta y tarjetas. */
const projection = (change: { extraExpense?: number; savingsUntilDate?: number } = {}): PiggyBlock => {
  const { extraExpense = 0, savingsUntilDate = 0 } = change;
  return {
    type: 'balanceProjection',
    data: {
      date: '2026-11-10', freeBalance: 6450, incomeUntilDate: 5000, paymentsUntilDate: 5650,
      extraIncome: 0, extraExpense, savingsUntilDate, projectedFreeBalance: 5800 - extraExpense - savingsUntilDate,
    },
  };
};

/** Gana la primera que coincida, así que las más específicas van arriba. */
const ANSWERS: [words: RegExp, answer: DemoReply][] = [
  [/conviene/, {
    content: 'La Nu Morada: cortó el 20 de octubre, así que lo que compres hoy lo pagas hasta el 10 de diciembre.',
    blocks: [cards],
  }],
  [/mes pasado|septiembre/, {
    content: 'En septiembre gastaste $4,715.00: $820.00 menos de lo que llevas en octubre.',
    blocks: [{
      type: 'spendingByCategory',
      data: {
        from: '2026-09-01', to: '2026-09-30', total: 4715,
        categories: [
          { category: { name: 'Comida' }, amount: 1400, percentage: 30, movements: 7 },
          { category: { name: 'Supermercado' }, amount: 1100, percentage: 23, movements: 4 },
          { category: { name: 'Compras' }, amount: 900, percentage: 19, movements: 2 },
          { category: { name: 'Servicios' }, amount: 675, percentage: 14, movements: 3 },
          { category: { name: 'Transporte' }, amount: 640, percentage: 14, movements: 5 },
        ],
      },
    }],
  }],
  [/alcanza.*pagos/, {
    content: 'Sí. Después de tu renta y tus dos tarjetas te quedarían $5,800.00 libres el 10 de noviembre.',
    blocks: [projection()],
  }],
  [/alcanza|proyec|simula/, {
    content: 'Sí. Si gastas $1,500.00, te quedarían $4,300.00 libres el 10 de noviembre, ya con tu renta y tus tarjetas pagadas. Es una estimación.',
    blocks: [projection({ extraExpense: 1500 })],
  }],
  [/apartad|\bmetas?\b/, {
    content: 'Tienes $8,500.00 en cuatro apartados. Los más avanzados son Fondo de Emergencia y Vacaciones en Oaxaca, los dos al 40%.',
    blocks: [{
      type: 'pockets',
      data: [
        { id: 'p1', name: 'Fondo de Emergencia', balance: 4000, targetAmount: 10000, progress: 40 },
        { id: 'p2', name: 'Vacaciones en Oaxaca', balance: 1800, targetAmount: 4500, progress: 40 },
        { id: 'p3', name: 'Laptop nueva', balance: 1200, targetAmount: 8000, progress: 15 },
        { id: 'p4', name: 'Enganche departamento', balance: 1500, targetAmount: 25000, progress: 6 },
      ],
    }],
  }],
  [/ahorr/, {
    content: 'Podrías apartar unos $2,000.00. Aun así te quedarían $3,800.00 libres el 10 de noviembre, ya con tu renta y tus tarjetas pagadas.',
    blocks: [projection({ savingsUntilDate: 2000 })],
  }],
  [/presupuest|limite/, {
    content: 'Ya te pasaste en Transporte por $20.00. Comida y Compras van cerca del tope; lo demás va bien.',
    blocks: [budgets],
  }],
  [/tarjeta|vence/, {
    content: 'La BBVA Oro: paga $1,650.00 antes del 2 de noviembre para no generar intereses.',
    blocks: [cards],
  }],
  [/patrimonio|crec/, {
    content: 'En un año pasaste de $8,200.00 a $14,950.00, y no has bajado ningún mes.',
    blocks: [{
      type: 'netWorthHistory',
      data: [
        { month: '2025-11', netWorth: 8200 }, { month: '2025-12', netWorth: 8900 },
        { month: '2026-01', netWorth: 9400 }, { month: '2026-02', netWorth: 9800 },
        { month: '2026-03', netWorth: 10200 }, { month: '2026-04', netWorth: 10800 },
        { month: '2026-05', netWorth: 11200 }, { month: '2026-06', netWorth: 11900 },
        { month: '2026-07', netWorth: 12600 }, { month: '2026-08', netWorth: 13400 },
        { month: '2026-09', netWorth: 14100 }, { month: '2026-10', netWorth: 14950 },
      ],
    }],
  }],
  [/\bpagos?\b|calendario/, {
    content: 'De aquí al 10 de noviembre tienes $5,650.00 en pagos: la renta y tus dos tarjetas.',
    blocks: [{
      type: 'calendarEvents',
      data: [
        { date: '2026-10-30', type: 'income', title: 'Nómina quincenal', amount: 5000, source: { type: 'recurringTransaction' } },
        { date: '2026-11-01', type: 'payment', title: 'Renta departamento', amount: 3200, source: { type: 'recurringTransaction' } },
        { date: '2026-11-02', type: 'payment', title: 'BBVA Oro', amount: 1650, source: { type: 'card' } },
        { date: '2026-11-10', type: 'payment', title: 'Nu Morada', amount: 800, source: { type: 'card' } },
        { date: '2026-11-12', type: 'cutoff', title: 'BBVA Oro', amount: null, source: { type: 'card' } },
      ],
    }],
  }],
  [/alerta|atencion|cuidado/, {
    content: 'Hay dos cosas que conviene revisar.',
    blocks: [{
      type: 'alerts',
      data: [
        { id: 'a1', type: 'budget', percentage: 102, category: { name: 'Transporte' } },
        { id: 'a2', type: 'cardPayment', dueDate: '2026-11-02', amount: 1650, card: { alias: 'BBVA Oro' } },
      ],
    }],
  }],
  [/movimiento|compr/, {
    content: 'Estos son tus últimos 8 movimientos. El gasto más grande fue La Comer, por $420.00.',
    blocks: [{
      type: 'movements',
      data: {
        total: 8,
        items: [
          { id: 'm1', kind: 'expense', title: 'La Comer', amount: 420, date: '2026-10-24', category: { name: 'Comida' }, account: { name: 'Nómina Santander' }, pocket: null },
          { id: 'm2', kind: 'expense', title: 'Uber', amount: 85, date: '2026-10-23', category: { name: 'Transporte' }, account: { name: 'BBVA Oro' }, pocket: null },
          { id: 'm3', kind: 'pocketDeposit', title: 'Fondo de Emergencia', amount: 500, date: '2026-10-22', category: null, account: { name: 'Nómina Santander' }, pocket: { name: 'Apartado' } },
          { id: 'm4', kind: 'expense', title: 'Netflix', amount: 149, date: '2026-10-21', category: { name: 'Entretenimiento' }, account: { name: 'Nu Morada' }, pocket: null },
          { id: 'm5', kind: 'expense', title: 'Farmacia del Ahorro', amount: 125, date: '2026-10-20', category: { name: 'Salud' }, account: { name: 'Efectivo' }, pocket: null },
          { id: 'm6', kind: 'expense', title: 'Internet Telmex', amount: 389, date: '2026-10-18', category: { name: 'Servicios' }, account: { name: 'Nómina Santander' }, pocket: null },
          { id: 'm7', kind: 'expense', title: 'Tacos El Güero', amount: 95, date: '2026-10-17', category: { name: 'Comida' }, account: { name: 'Efectivo' }, pocket: null },
          { id: 'm8', kind: 'income', title: 'Nómina quincenal', amount: 5000, date: '2026-10-15', category: { name: 'Nómina' }, account: { name: 'Nómina Santander' }, pocket: null },
        ],
      },
    }],
  }],
  [/gast|categoria/, {
    content: 'En octubre llevas $5,535.00 en gastos. Lo que más pesa es Comida, seguida de Supermercado.',
    blocks: [{
      type: 'spendingByCategory',
      data: {
        from: '2026-10-01', to: '2026-10-24', total: 5535,
        categories: [
          { category: { name: 'Comida' }, amount: 1260, percentage: 23, movements: 6 },
          { category: { name: 'Supermercado' }, amount: 960, percentage: 17, movements: 4 },
          { category: { name: 'Compras' }, amount: 840, percentage: 15, movements: 1 },
          { category: { name: 'Transporte' }, amount: 820, percentage: 15, movements: 5 },
          { category: { name: 'Servicios' }, amount: 675, percentage: 12, movements: 2 },
          { category: { name: 'Hogar' }, amount: 500, percentage: 9, movements: 1 },
          { category: { name: 'Educación' }, amount: 480, percentage: 9, movements: 1 },
        ],
      },
    }],
  }],
  [/\bcuentas?\b|saldo|dinero/, {
    content: 'Tienes $6,450.00 libres entre tus dos cuentas.',
    blocks: [{
      type: 'accounts',
      data: [
        { id: 'k1', name: 'Nómina Santander', balance: 5200 },
        { id: 'k2', name: 'Efectivo', balance: 1250 },
      ],
    }],
  }],
  [/\bmes\b|como voy/, {
    content: 'Te quedan $4,465.00 de lo que ganaste en octubre. Solo cuida Transporte, que ya se pasó.',
    blocks: [
      { type: 'monthSummary', data: { month: '2026-10', summary: { monthIncome: 10000, monthExpense: 5535 } } },
      budgets,
    ],
  }],
];

const FALLBACK: DemoReply = {
  content: 'Todavía no sé contestar eso. Prueba con tus gastos, movimientos, presupuestos, apartados, tarjetas o patrimonio.',
  blocks: [],
};

/** Contesta como el back, pero con datos de ejemplo según las palabras del mensaje. */
export function getDemoReply(content: string): DemoReply {
  const question = content.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return ANSWERS.find(([words]) => words.test(question))?.[1] ?? FALLBACK;
}
