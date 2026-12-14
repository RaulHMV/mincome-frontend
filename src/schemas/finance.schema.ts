import { z } from 'zod';
import i18n from '../i18n';

const CARD_KINDS = ['Crédito', 'Débito'] as const;

/** Verifica máximo 2 decimales tolerando ruido de punto flotante IEEE-754 (p. ej. 19.99 * 100). */
function hasMaxTwoDecimals(val: number): boolean {
  if (!Number.isFinite(val)) return false;
  return Math.abs(val * 100 - Math.round(val * 100)) < 1e-4;
}

/** Un monto en pesos: positivo, con a lo más 2 decimales y dentro del límite de NUMERIC(12,2). */
export const positiveMoneySchema = z
  .number({ error: () => i18n.t('shared:validation.amountInvalid') })
  .finite({ error: () => i18n.t('shared:validation.amountFinite') })
  .positive({ error: () => i18n.t('shared:validation.amountPositive') })
  .max(9999999999.99, { error: () => i18n.t('shared:validation.amountMax') })
  .refine(hasMaxTwoDecimals, { error: () => i18n.t('shared:validation.maxTwoDecimals') });

export const cardSchema = z
  .object({
    alias: z
      .string({ error: () => i18n.t('shared:validation.aliasRequired') })
      .trim()
      .min(1, { error: () => i18n.t('shared:validation.aliasRequired') })
      .max(50, { error: () => i18n.t('shared:validation.maxChars', { max: 50 }) })
      .refine(
        (val) => !/(?:\d[\s-]*){13,}/.test(val),
        { error: () => i18n.t('shared:validation.aliasNoCardNumber') },
      ),
    bank: z
      .string({ error: () => i18n.t('shared:validation.bankRequired') })
      .trim()
      .min(1, { error: () => i18n.t('shared:validation.bankRequired') })
      .max(50, { error: () => i18n.t('shared:validation.maxChars', { max: 50 }) }),
    last4: z.string().regex(/^\d{4}$/, { error: () => i18n.t('shared:validation.last4Digits') }),
    kind: z.enum(CARD_KINDS),
    limit: z
      .number({ error: () => i18n.t('shared:validation.limitInvalid') })
      .finite()
      .min(0, { error: () => i18n.t('shared:validation.limitNonNegative') }),
    used: z
      .number({ error: () => i18n.t('shared:validation.amountInvalid') })
      .finite()
      .min(0, { error: () => i18n.t('shared:validation.usedNonNegative') }),
    balance: z
      .number({ error: () => i18n.t('shared:validation.balanceInvalid') })
      .finite()
      .min(0, { error: () => i18n.t('shared:validation.balanceNonNegative') })
      .optional(),
    cutDay: z
      .number({ error: () => i18n.t('shared:validation.cutDayRequired') })
      .int({ error: () => i18n.t('shared:validation.mustBeInteger') })
      .min(1)
      .max(31),
    dueDay: z
      .number({ error: () => i18n.t('shared:validation.dueDayRequired') })
      .int({ error: () => i18n.t('shared:validation.mustBeInteger') })
      .min(1)
      .max(31),
  })
  .strict();

export type CardSchemaValues = z.infer<typeof cardSchema>;
