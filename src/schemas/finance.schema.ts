import { z } from 'zod';

const CARD_KINDS = ['Crédito', 'Débito'] as const;

/** Verifica máximo 2 decimales tolerando ruido de punto flotante IEEE-754 (p. ej. 19.99 * 100). */
function hasMaxTwoDecimals(val: number): boolean {
  if (!Number.isFinite(val)) return false;
  return Math.abs(val * 100 - Math.round(val * 100)) < 1e-4;
}

/** Un monto en pesos: positivo, con a lo más 2 decimales y dentro del límite de NUMERIC(12,2). */
export const positiveMoneySchema = z
  .number({ message: 'Ingresa un monto numérico válido' })
  .finite('El monto debe ser un número finito')
  .positive('El monto debe ser mayor a cero')
  .max(9999999999.99, 'El monto excede el límite permitido')
  .refine(hasMaxTwoDecimals, 'Máximo 2 decimales permitidos');

export const cardSchema = z
  .object({
    alias: z
      .string({ message: 'El alias es obligatorio' })
      .trim()
      .min(1, 'El alias es obligatorio')
      .max(50, 'Máximo 50 caracteres')
      .refine(
        (val) => !/(?:\d[\s-]*){13,}/.test(val),
        'Seguridad RNF3: No ingreses el número completo de tarjeta en el alias',
      ),
    bank: z
      .string({ message: 'El banco es obligatorio' })
      .trim()
      .min(1, 'El banco es obligatorio')
      .max(50, 'Máximo 50 caracteres'),
    last4: z.string().regex(/^\d{4}$/, 'Solo los últimos 4 dígitos'),
    kind: z.enum(CARD_KINDS),
    limit: z.number({ message: 'Ingresa un límite numérico válido' }).finite().min(0, 'El límite no puede ser negativo'),
    used: z.number({ message: 'Ingresa un monto numérico válido' }).finite().min(0, 'El saldo utilizado no puede ser negativo'),
    balance: z.number({ message: 'Ingresa un saldo numérico válido' }).finite().min(0, 'El saldo no puede ser negativo').optional(),
    cutDay: z.number({ message: 'El día de corte es obligatorio' }).int('Debe ser entero').min(1).max(31),
    dueDay: z.number({ message: 'El día límite es obligatorio' }).int('Debe ser entero').min(1).max(31),
  })
  .strict();

export type CardSchemaValues = z.infer<typeof cardSchema>;
