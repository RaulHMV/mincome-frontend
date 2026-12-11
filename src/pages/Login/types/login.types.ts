import type { FormEvent } from 'react';
import type { AuthNoticeTone } from '../../../components/auth/AuthNotice';
import type { LoginFormInput } from '../../../schemas/auth.schema';

export type LoginFormValues = LoginFormInput;

export type LoginFormErrors = Partial<Record<keyof LoginFormValues, string>>;

/** "¿Olvidaste tu contraseña?": primero el correo, luego el código y la contraseña nueva. */
export interface LoginRecoveryState {
  isOpen: boolean;
  step: 'email' | 'code';
  email: string;
  code: string;
  newPassword: string;
  error?: string;
  codeError?: string;
  passwordError?: string;
  formError?: string;
  notice?: string;
  isSubmitting: boolean;
  resendCooldown: number;
  onOpen: () => void;
  onClose: () => void;
  onEmailChange: (value: string) => void;
  onEmailBlur: () => void;
  onCodeChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onResend: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}

export interface LoginFormProps {
  values: LoginFormValues;
  errors?: LoginFormErrors;
  formError?: string;
  notice?: string;
  noticeTone?: AuthNoticeTone;
  isSubmitting?: boolean;
  lockRemainingSeconds?: number;
  recovery: LoginRecoveryState;
  onFieldChange: <K extends keyof LoginFormValues>(
    field: K,
    value: LoginFormValues[K],
  ) => void;
  onFieldBlur: (field: keyof LoginFormValues) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}
