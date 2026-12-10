import type { PiggyBlockType } from './piggyBlockTypes';

const byBlock: Record<PiggyBlockType, string[]> = {
  spendingByCategory: ['¿Cómo voy con mis presupuestos?', 'Muéstrame mis últimos movimientos'],
  transactions: ['Resume mis gastos por categoría', '¿Cuánto puedo ahorrar este mes?'],
  budgets: ['Resume mis gastos por categoría', 'Muéstrame mis apartados'],
  savings: ['¿Cuánto puedo ahorrar este mes?', '¿Cómo ha crecido mi patrimonio?'],
  cards: ['¿Cómo voy con mis presupuestos?', 'Muéstrame mis últimos movimientos'],
  netWorthEvolution: ['Proyecta mi patrimonio', '¿Qué tarjeta vence primero?'],
  projection: ['¿Cómo ha crecido mi patrimonio?', 'Resume mis gastos por categoría'],
};

const defaults = [
  '¿Cuánto puedo ahorrar este mes?',
  'Resume mis gastos por categoría',
  '¿Qué tarjeta vence primero?',
];

/** Preguntas sugeridas según los bloques de la última respuesta de Piggy. */
export function getFollowUps(lastBlocks: { type: PiggyBlockType }[] | undefined): string[] {
  if (!lastBlocks?.length) return defaults;
  const set = new Set<string>();
  for (const b of lastBlocks) byBlock[b.type].forEach((q) => set.add(q));
  return [...set].slice(0, 3);
}
