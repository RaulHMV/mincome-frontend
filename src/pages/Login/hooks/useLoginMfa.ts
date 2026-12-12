import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'aws-amplify/auth';
import { confirmationCodeSchema } from '../../../schemas/auth.schema';
import { useAppDispatch } from '../../../store/hooks';
import { confirmMfaCode, finishMfaSignIn } from '../../../store/slices/authSlice';
import type { LoginMfaState, LoginMfaStep } from '../types/login.types';

interface UseLoginMfaOptions {
  /** Regresa al formulario de correo y contraseña con un mensaje de error. */
  onBackToLogin: (error?: string) => void;
}

/**
 * Segundo paso del login cuando la cuenta tiene verificación en dos pasos: primero el código
 * de la app y luego "¿Recordar este dispositivo?".
 */
export function useLoginMfa({ onBackToLogin }: UseLoginMfaOptions) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [step, setStep] = useState<LoginMfaStep>('closed');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = (next: LoginMfaStep) => {
    setStep(next);
    setCode('');
    setCodeError(undefined);
    setFormError(undefined);
    setIsSubmitting(false);
  };

  const backToLogin = (error?: string) => {
    reset('closed');
    onBackToLogin(error);
  };

  const submitCode = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const parsed = confirmationCodeSchema.safeParse(code);
    if (!parsed.success) {
      setCodeError(parsed.error.issues[0]?.message);
      return;
    }
    setIsSubmitting(true);
    setCodeError(undefined);
    setFormError(undefined);
    const result = await dispatch(confirmMfaCode(parsed.data));
    setIsSubmitting(false);
    if (confirmMfaCode.rejected.match(result)) {
      const rejection = result.payload;
      if (rejection?.expired) {
        backToLogin(rejection.message);
        return;
      }
      setCodeError(rejection?.message ?? 'No pudimos comprobar el código. Inténtalo de nuevo.');
      setCode('');
      return;
    }
    setStep('remember');
  };

  const finish = async (remember: boolean) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    const result = await dispatch(finishMfaSignIn({ remember }));
    if (finishMfaSignIn.rejected.match(result)) {
      backToLogin(result.payload ?? 'No pudimos cargar tu cuenta. Inténtalo de nuevo en un momento.');
      return;
    }
    navigate('/', { replace: true });
  };

  const mfa: LoginMfaState = {
    step,
    code,
    codeError,
    formError,
    isSubmitting,
    onCodeChange: (value: string) => {
      setCode(value.replace(/\D/g, '').slice(0, 6));
      setCodeError(undefined);
    },
    onSubmitCode: (e) => void submitCode(e),
    onRemember: () => void finish(true),
    onSkipRemember: () => void finish(false),
    onCancel: () => {
      // Descarta el reto pendiente para que el siguiente login empiece limpio.
      void signOut().catch(() => undefined);
      backToLogin();
    },
  };

  return { mfa, openMfa: () => reset('code') };
}
