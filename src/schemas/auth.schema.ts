import { z } from 'zod';
import i18n from '../i18n';

/* ───────── Helpers y constantes de validación estricta ───────── */

const WHITESPACE_REGEX = /[\s\u00A0\u200B-\u200D\uFEFF]/;
const ASCII_PRINTABLE_REGEX = /^[\x21-\x7E]+$/;
const REPEATED_CHARS_REGEX = /(.)\1{2,}/i;
const SEQUENTIAL_PATTERNS = [
  '0123456789',
  '9876543210',
  'abcdefghijklmnopqrstuvwxyz',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
] as const;

export const COMMON_WEAK_PASSWORDS = [
  'password',
  '123456',
  'qwerty',
  'admin',
  'mincome',
  'welcome',
  'usuario',
  'cliente',
  'temporal',
  'prueba',
] as const;

export function hasNoWhitespace(val: string): boolean {
  return !WHITESPACE_REGEX.test(val);
}

export function hasNoRepeatedChars(val: string): boolean {
  return !REPEATED_CHARS_REGEX.test(val);
}

/** Detecta secuencias de 4 caracteres consecutivos en teclado, alfabeto o números. */
export function hasSequentialPattern(val: string): boolean {
  const lower = val.toLowerCase();
  return SEQUENTIAL_PATTERNS.some((pattern) => {
    for (let i = 0; i <= pattern.length - 4; i += 1) {
      if (lower.includes(pattern.slice(i, i + 4))) {
        return true;
      }
    }
    return false;
  });
}

/** Verifica que la contraseña no contenga el prefijo del correo ni palabras del nombre. */
export function getPasswordIdentityError(
  password: string,
  email: string,
  name: string,
): string | undefined {
  const lowerPassword = password.toLowerCase();
  const emailPrefix = email.trim().split('@')[0]?.toLowerCase() ?? '';
  if (emailPrefix.length >= 3 && lowerPassword.includes(emailPrefix)) {
    return i18n.t('auth:validation.passwordContainsEmail');
  }

  const nameTokens = name
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length >= 3);
  if (nameTokens.some((token) => lowerPassword.includes(token))) {
    return i18n.t('auth:validation.passwordContainsName');
  }

  return undefined;
}

/* ───────── Esquemas de autenticación (PostgreSQL mincome-start / Amazon Cognito) ───────── */

export const nameSchema = z
  .string({ error: () => i18n.t('auth:validation.nameRequired') })
  .trim()
  .transform((val) => val.replace(/\s+/g, ' '))
  .pipe(
    z
      .string()
      .min(5, { error: () => i18n.t('auth:validation.nameMin') })
      .max(100, { error: () => i18n.t('auth:validation.nameMax') })
      .regex(
        /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]{2,}(?:\s+[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]{2,})+$/,
        { error: () => i18n.t('auth:validation.nameFormat') },
      )
      .refine(hasNoRepeatedChars, { error: () => i18n.t('auth:validation.nameRepeatedChars') }),
  );

export const emailSchema = z
  .string({ error: () => i18n.t('auth:validation.emailRequired') })
  .trim()
  .min(1, { error: () => i18n.t('auth:validation.emailRequired') })
  .max(254, { error: () => i18n.t('auth:validation.emailMax') })
  .refine(hasNoWhitespace, { error: () => i18n.t('auth:validation.emailNoSpaces') })
  .refine(
    (val) => !val.startsWith('.') && !val.includes('.@') && !val.includes('..'),
    { error: () => i18n.t('auth:validation.emailInvalidDots') },
  )
  .regex(
    /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]{0,62}[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/,
    { error: () => i18n.t('auth:validation.emailInvalid') },
  )
  .transform((val) => val.toLowerCase());

/** Las reglas de Cognito (8 caracteres, mayúscula, minúscula y número) más algunas del equipo. */
export const passwordRulesSchema = z
  .string({ error: () => i18n.t('auth:validation.passwordRequired') })
  .min(8, { error: () => i18n.t('auth:validation.passwordMin') })
  .max(128, { error: () => i18n.t('auth:validation.passwordMax') })
  .refine(hasNoWhitespace, { error: () => i18n.t('auth:validation.noSpaces') })
  .refine(
    (val) => ASCII_PRINTABLE_REGEX.test(val),
    { error: () => i18n.t('auth:validation.passwordAsciiOnly') },
  )
  .regex(/[A-Z]/, { error: () => i18n.t('auth:validation.passwordUppercase') })
  .regex(/[a-z]/, { error: () => i18n.t('auth:validation.passwordLowercase') })
  .regex(/[0-9]/, { error: () => i18n.t('auth:validation.passwordNumber') })
  .refine(hasNoRepeatedChars, { error: () => i18n.t('auth:validation.passwordNoRepeated') })
  .refine((val) => !hasSequentialPattern(val), { error: () => i18n.t('auth:validation.passwordNoSequences') })
  .refine(
    (val) => !COMMON_WEAK_PASSWORDS.some((weak) => val.toLowerCase().includes(weak)),
    { error: () => i18n.t('auth:validation.passwordTooCommon') },
  );

/** Al iniciar sesión solo se pide que no esté vacía: Cognito decide si es correcta. */
export const loginPasswordSchema = z
  .string({ error: () => i18n.t('auth:validation.loginPasswordRequired') })
  .min(1, { error: () => i18n.t('auth:validation.loginPasswordRequired') });

export const loginSchema = z
  .object({
    email: emailSchema,
    password: loginPasswordSchema,
  })
  .strict();

/** El código de 6 dígitos que manda Cognito por correo. */
export const confirmationCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, { error: () => i18n.t('auth:validation.codeFormat') });

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordRulesSchema,
    confirmPassword: z
      .string({ error: () => i18n.t('auth:validation.confirmPasswordRequired') })
      .min(1, { error: () => i18n.t('auth:validation.confirmPasswordRequired') })
      .refine(hasNoWhitespace, { error: () => i18n.t('auth:validation.noSpaces') }),
    acceptTerms: z.literal(true, {
      error: () => i18n.t('auth:validation.acceptTermsRequired'),
    }),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: i18n.t('auth:validation.passwordsMismatch'),
      });
    }
    const identityError = getPasswordIdentityError(data.password, data.email, data.name);
    if (identityError) {
      ctx.addIssue({
        code: 'custom',
        path: ['password'],
        message: identityError,
      });
    }
  });

export interface PasswordChecklistItem {
  id: string;
  label: string;
  met: boolean;
}

/** Evalúa en tiempo real cada requisito de fortaleza de contraseña para el checklist visual. */
export function evaluatePasswordChecklist(password: string): PasswordChecklistItem[] {
  return [
    {
      id: 'min-length',
      label: i18n.t('auth:passwordChecklist.minLength'),
      met: password.length >= 8,
    },
    {
      id: 'allowed-chars',
      label: i18n.t('auth:passwordChecklist.allowedChars'),
      met: password.length > 0 && hasNoWhitespace(password) && ASCII_PRINTABLE_REGEX.test(password),
    },
    {
      id: 'upper-lower',
      label: i18n.t('auth:passwordChecklist.upperLower'),
      met: /[A-Z]/.test(password) && /[a-z]/.test(password),
    },
    {
      id: 'number',
      label: i18n.t('auth:passwordChecklist.number'),
      met: /[0-9]/.test(password),
    },
    {
      id: 'no-patterns',
      label: i18n.t('auth:passwordChecklist.noPatterns'),
      met: password.length > 0 && hasNoRepeatedChars(password) && !hasSequentialPattern(password),
    },
  ];
}

/* ───────── Tipos inferidos (entrada y salida validada) ───────── */

export type LoginFormInput = z.input<typeof loginSchema>;
export type RegisterFormInput = z.input<typeof registerSchema>;
export type LoginSchemaValues = z.infer<typeof loginSchema>;
export type RegisterSchemaValues = z.infer<typeof registerSchema>;
