import type { PiggyBlock } from './piggyBlockTypes';

export interface DemoReply {
  content: string;
  blocks: PiggyBlock[];
}

const movimientos = [
  ['2026-12-08', 'Supermercado Soriana', 'Comida', 842.5, 'expense'],
  ['2026-12-07', 'Nómina quincenal', 'Ingresos', 18500, 'income'],
  ['2026-12-06', 'Uber', 'Transporte', 126, 'expense'],
  ['2026-12-05', 'Netflix', 'Entretenimiento', 219, 'expense'],
  ['2026-12-04', 'CFE', 'Servicios', 530.2, 'expense'],
  ['2026-12-03', 'Farmacia del Ahorro', 'Salud', 312.8, 'expense'],
  ['2026-12-02', 'Cena con amigos', 'Comida', 680, 'expense'],
  ['2026-12-01', 'Renta', 'Vivienda', 8200, 'expense'],
] as const;

const replies: Record<string, DemoReply> = {
  gastos: {
    content: 'Este mes llevas $14,820 en gastos. Vivienda y comida concentran más de la mitad.',
    blocks: [
      {
        type: 'spendingByCategory',
        data: {
          total: 14820,
          categories: [
            { name: 'Vivienda', amount: 8200, percent: 55 },
            { name: 'Comida', amount: 3100, percent: 21 },
            { name: 'Transporte', amount: 1350, percent: 9 },
            { name: 'Servicios', amount: 1100, percent: 7 },
            { name: 'Entretenimiento', amount: 1070, percent: 8 },
          ],
        },
      },
    ],
  },
  movimientos: {
    content: 'Estos son tus movimientos más recientes.',
    blocks: [
      {
        type: 'transactions',
        data: {
          items: movimientos.map(([date, concept, category, amount, type], i) => ({
            id: i + 1,
            date,
            concept,
            category,
            amount,
            type,
          })),
        },
      },
    ],
  },
  presupuestos: {
    content: 'Comida va en 84% de su presupuesto y Entretenimiento ya lo superó. Conviene moderar ambos.',
    blocks: [
      {
        type: 'budgets',
        data: {
          items: [
            { category: 'Comida', spent: 1260, limit: 1500 },
            { category: 'Transporte', spent: 640, limit: 1200 },
            { category: 'Entretenimiento', spent: 1070, limit: 900 },
            { category: 'Servicios', spent: 530, limit: 1500 },
          ],
        },
      },
    ],
  },
  apartados: {
    content: 'Así van tus apartados.',
    blocks: [
      {
        type: 'savings',
        data: {
          items: [
            { name: 'Fondo de emergencia', saved: 24000, target: 40000 },
            { name: 'Viaje a Oaxaca', saved: 6500, target: 12000 },
            { name: 'Laptop nueva', saved: 3000, target: 25000 },
          ],
        },
      },
    ],
  },
  tarjetas: {
    content: 'Tu tarjeta BBVA Oro es la que vence primero, el 12 de diciembre.',
    blocks: [
      {
        type: 'cards',
        data: {
          items: [
            { name: 'BBVA Oro', last4: '4821', dueDate: '2026-12-12', balance: 6240, limit: 30000 },
            { name: 'Nu', last4: '1093', dueDate: '2026-12-18', balance: 2150, limit: 15000 },
            { name: 'Liverpool', last4: '7710', dueDate: '2026-12-27', balance: 980, limit: 10000 },
          ],
        },
      },
    ],
  },
  patrimonio: {
    content: 'Tu patrimonio creció 24% en los últimos seis meses. ¡Buen ritmo!',
    blocks: [
      {
        type: 'netWorthEvolution',
        data: {
          points: [
            { label: 'Jul', value: 82000 },
            { label: 'Ago', value: 88500 },
            { label: 'Sep', value: 91200 },
            { label: 'Oct', value: 97800 },
            { label: 'Nov', value: 104300 },
            { label: 'Dic', value: 101700 },
          ],
        },
      },
    ],
  },
  proyeccion: {
    content: 'Si mantienes tu ritmo de ahorro, cerrarías junio con cerca de $150,000.',
    blocks: [
      {
        type: 'projection',
        data: {
          points: [
            { label: 'Oct', actual: 97800 },
            { label: 'Nov', actual: 104300 },
            { label: 'Dic', actual: 101700, projected: 101700 },
            { label: 'Ene', projected: 111000 },
            { label: 'Feb', projected: 120500 },
            { label: 'Mar', projected: 129000 },
            { label: 'Abr', projected: 137500 },
            { label: 'May', projected: 143500 },
            { label: 'Jun', projected: 150000 },
          ],
        },
      },
    ],
  },
  ahorro: {
    content:
      'Con tus ingresos y gastos actuales podrías ahorrar unos $3,680 este mes. Aquí ves cómo van tus apartados.',
    blocks: [],
  },
};
replies.ahorro.blocks = replies.apartados.blocks;

const fallback: DemoReply = {
  content:
    'Esto es el modo demo. Prueba con “gastos por categoría”, “movimientos”, “presupuestos”, “tarjetas”, “patrimonio” o “proyección”.',
  blocks: [],
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function getDemoReply(message: string): DemoReply {
  const t = norm(message);
  if (/proyec|futuro|pronostic/.test(t)) return replies.proyeccion;
  if (/patrimonio|crecid|crecer/.test(t)) return replies.patrimonio;
  if (/tarjeta|vence|credito/.test(t)) return replies.tarjetas;
  if (/presupuesto/.test(t)) return replies.presupuestos;
  if (/movimiento|transac|ultimos/.test(t)) return replies.movimientos;
  if (/gasto|categor|resum/.test(t)) return replies.gastos;
  if (/apartado|meta/.test(t)) return replies.apartados;
  if (/ahorr/.test(t)) return replies.ahorro;
  return fallback;
}
