import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { confirmResetPassword, resetPassword } from 'aws-amplify/auth';
import { authErrorMessage, authErrorName } from '../../../lib/auth/auth-errors';
import { useCooldown } from '../../../lib/hooks/useCooldown';
import {
  confirmationCodeSchema,
  emailSchema,
  loginPasswordSchema,
  loginSchema,
  passwordRulesSchema,
} from '../../../schemas/auth.schema';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthNotice, selectAuthNotice, signInWithPassword } from '../../../store/slices/authSlice';
import type { LoginFormErrors, LoginFormValues, LoginRecoveryState } from '../types/login.types';
import { useLoginMfa } from './useLoginMfa';

const INITIAL_LOGIN_VALUES: LoginFormValues = {
  email: '',
  password: '',
};

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 30_000;
const STRIP_WHITESPACE_REGEX = /[\s\u00A0\u200B-\u200D\uFEFF]/g;

function stripSpaces(value: string): string {
  return value.replace(STRIP_WHITESPACE_REGEX, '');
}

/** Lo que otras pantallas le pasan al login: el correo y un aviso ("Tu cuenta está confirmada"). */
export interface LoginLocationState {
  email?: string;
  notice?: string;
}

/** Gestiona el estado, validación Zod (onBlur y submit), inicio de sesión con Cognito y recuperación CU-06. */
export function useLoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const sessionNotice = useAppSelector(selectAuthNotice);
  const incoming = (location.state as LoginLocationState | null) ?? {};

  const [values, setValues] = useState<LoginFormValues>({ ...INITIAL_LOGIN_VALUES, email: incoming.email ?? '' });
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | undefined>(incoming.notice);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockUntil, setLockUntil] = useState<number | null>(null);
  const [lockRemainingSeconds, setLockRemainingSeconds] = useState(0);

  const [isRecoveryOpen, setIsRecoveryOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | undefined>(undefined);
  const [recoveryStep, setRecoveryStep] = useState<'email' | 'code'>('email');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryCodeError, setRecoveryCodeError] = useState<string | undefined>(undefined);
  const [recoveryPasswordError, setRecoveryPasswordError] = useState<string | undefined>(undefined);
  const [recoveryFormError, setRecoveryFormError] = useState<string | undefined>(undefined);
  const [recoveryNotice, setRecoveryNotice] = useState<string | undefined>(undefined);
  const [isRecoverySubmitting, setIsRecoverySubmitting] = useState(false);
  const resendCooldown = useCooldown();
  const [submitFocusTick, setSubmitFocusTick] = useState(0);

  // Si el reto del código vence o se cancela, se regresa al formulario sin la contraseña.
  const { mfa, openMfa } = useLoginMfa({
    onBackToLogin: (error) => {
      setValues((prev) => ({ ...prev, password: '' }));
      setFormError(error);
    },
  });

  useEffect(() => {
    if (submitFocusTick === 0) return;
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [submitFocusTick]);

  useEffect(() => {
    if (lockUntil === null) return;

    const timer = window.setInterval(() => {
      const remainingMs = lockUntil - Date.now();
      if (remainingMs <= 0) {
        setLockUntil(null);
        setFailedAttempts(0);
        setLockRemainingSeconds(0);
        return;
      }
      setLockRemainingSeconds(Math.ceil(remainingMs / 1000));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [lockUntil]);

  const updateField = <K extends keyof LoginFormValues>(
    field: K,
    value: LoginFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateField = (field: keyof LoginFormValues) => {
    const cleaned = stripSpaces(values[field]);
    const result =
      field === 'email'
        ? emailSchema.safeParse(cleaned)
        : loginPasswordSchema.safeParse(cleaned);

    setErrors((prev) => {
      const next = { ...prev };
      if (!result.success) {
        next[field] = result.error.issues[0]?.message;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  /** Cuenta un intento fallido; al quinto, bloquea el formulario 30 segundos. */
  const registerFailedAttempt = () => {
    const currentAttempts = lockUntil !== null && Date.now() >= lockUntil ? 0 : failedAttempts;
    const nextAttempts = currentAttempts + 1;
    setFailedAttempts(nextAttempts);
    if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
      setLockUntil(Date.now() + LOCK_DURATION_MS);
      setLockRemainingSeconds(Math.ceil(LOCK_DURATION_MS / 1000));
      return true;
    }
    if (lockUntil !== null) {
      setLockUntil(null);
      setLockRemainingSeconds(0);
    }
    return false;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || (lockUntil !== null && Date.now() < lockUntil)) {
      return;
    }
    setFormError(undefined);
    setNotice(undefined);
    dispatch(clearAuthNotice());

    const cleanedValues: LoginFormValues = {
      email: stripSpaces(values.email),
      password: stripSpaces(values.password),
    };
    setValues(cleanedValues);

    const result = loginSchema.safeParse(cleanedValues);
    if (!result.success) {
      const nextErrors: LoginFormErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if ((field === 'email' || field === 'password') && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setErrors(nextErrors);
      if (!registerFailedAttempt()) setSubmitFocusTick((prev) => prev + 1);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    const outcome = await dispatch(signInWithPassword(result.data));
    setIsSubmitting(false);

    if (signInWithPassword.rejected.match(outcome)) {
      setFormError(outcome.payload ?? 'No pudimos iniciar sesión. Inténtalo de nuevo.');
      registerFailedAttempt();
      return;
    }

    setFailedAttempts(0);
    setLockUntil(null);
    setLockRemainingSeconds(0);
    const email = result.data.email;
    if (outcome.payload === 'confirmSignUp') {
      navigate(`/confirm-account?email=${encodeURIComponent(email)}`, { state: { fromLogin: true } });
    } else if (outcome.payload === 'mfaTotp') {
      openMfa();
    } else if (outcome.payload === 'resetPassword') {
      openRecovery(email);
      setRecoveryNotice('Necesitas crear una contraseña nueva. Te mandaremos un código a tu correo.');
    } else {
      navigate('/', { replace: true });
    }
  };

  const validateRecoveryEmail = () => {
    const cleaned = stripSpaces(recoveryEmail);
    const result = emailSchema.safeParse(cleaned);
    setRecoveryError(result.success ? undefined : result.error.issues[0]?.message);
  };

  /** Pide a Cognito que mande el código para cambiar la contraseña. */
  const sendRecoveryCode = async (email: string) => {
    setIsRecoverySubmitting(true);
    setRecoveryFormError(undefined);
    try {
      await resetPassword({ username: email });
      setRecoveryStep('code');
      setRecoveryNotice(`Si hay una cuenta con ${email}, te mandamos un código. Revisa también la carpeta de spam.`);
      resendCooldown.start();
    } catch (error) {
      setRecoveryFormError(authErrorMessage(error));
    } finally {
      setIsRecoverySubmitting(false);
    }
  };

  const handleRecoverySubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isRecoverySubmitting) return;

    if (recoveryStep === 'email') {
      const cleaned = stripSpaces(recoveryEmail);
      const result = emailSchema.safeParse(cleaned);
      if (!result.success) {
        setRecoveryError(result.error.issues[0]?.message);
        setSubmitFocusTick((prev) => prev + 1);
        return;
      }
      setRecoveryEmail(result.data);
      setRecoveryError(undefined);
      await sendRecoveryCode(result.data);
      return;
    }

    const code = confirmationCodeSchema.safeParse(recoveryCode);
    const password = passwordRulesSchema.safeParse(recoveryPassword);
    setRecoveryCodeError(code.success ? undefined : code.error.issues[0]?.message);
    setRecoveryPasswordError(password.success ? undefined : password.error.issues[0]?.message);
    if (!code.success || !password.success) {
      setSubmitFocusTick((prev) => prev + 1);
      return;
    }

    setIsRecoverySubmitting(true);
    setRecoveryFormError(undefined);
    try {
      await confirmResetPassword({
        username: recoveryEmail,
        confirmationCode: code.data,
        newPassword: password.data,
      });
      closeRecovery();
      setValues({ email: recoveryEmail, password: '' });
      setNotice('Listo, ya puedes entrar con tu contraseña nueva.');
    } catch (error) {
      const name = authErrorName(error);
      if (name === 'CodeMismatchException' || name === 'ExpiredCodeException') {
        setRecoveryCodeError(authErrorMessage(error));
      } else if (name === 'InvalidPasswordException') {
        setRecoveryPasswordError(authErrorMessage(error));
      } else {
        setRecoveryFormError(authErrorMessage(error));
      }
    } finally {
      setIsRecoverySubmitting(false);
    }
  };

  function openRecovery(email: string) {
    setRecoveryEmail(email);
    setRecoveryError(undefined);
    setRecoveryStep('email');
    setRecoveryCode('');
    setRecoveryPassword('');
    setRecoveryCodeError(undefined);
    setRecoveryPasswordError(undefined);
    setRecoveryFormError(undefined);
    setRecoveryNotice(undefined);
    setIsRecoveryOpen(true);
  }

  function closeRecovery() {
    setRecoveryError(undefined);
    setRecoveryFormError(undefined);
    setRecoveryNotice(undefined);
    setRecoveryStep('email');
    setIsRecoveryOpen(false);
  }

  const recovery: LoginRecoveryState = {
    isOpen: isRecoveryOpen,
    step: recoveryStep,
    email: recoveryEmail,
    code: recoveryCode,
    newPassword: recoveryPassword,
    error: recoveryError,
    codeError: recoveryCodeError,
    passwordError: recoveryPasswordError,
    formError: recoveryFormError,
    notice: recoveryNotice,
    isSubmitting: isRecoverySubmitting,
    resendCooldown: resendCooldown.seconds,
    onOpen: () => openRecovery(stripSpaces(values.email)),
    onClose: closeRecovery,
    onEmailChange: (value: string) => {
      setRecoveryEmail(value);
      if (recoveryError) setRecoveryError(undefined);
    },
    onEmailBlur: validateRecoveryEmail,
    onCodeChange: (value: string) => {
      setRecoveryCode(value.replace(/\D/g, '').slice(0, 6));
      setRecoveryCodeError(undefined);
    },
    onNewPasswordChange: (value: string) => {
      setRecoveryPassword(value);
      setRecoveryPasswordError(undefined);
    },
    onResend: () => {
      if (resendCooldown.seconds === 0 && !isRecoverySubmitting) void sendRecoveryCode(recoveryEmail);
    },
    onSubmit: (e) => void handleRecoverySubmit(e),
  };

  return {
    values,
    errors,
    formError,
    notice: notice ?? sessionNotice ?? undefined,
    // Los avisos de la sesión ("Tu sesión terminó") son informativos; los de esta pantalla, buenas noticias.
    noticeTone: notice ? ('success' as const) : ('info' as const),
    isSubmitting,
    lockRemainingSeconds,
    recovery,
    mfa,
    updateField,
    validateField,
    handleSubmit: (e: FormEvent<HTMLFormElement>) => void handleSubmit(e),
  };
}
