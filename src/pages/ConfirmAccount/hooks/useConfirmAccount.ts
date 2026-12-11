import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { confirmSignUp, resendSignUpCode } from 'aws-amplify/auth';
import { authErrorMessage, authErrorName } from '../../../lib/auth/auth-errors';
import { useCooldown } from '../../../lib/hooks/useCooldown';
import { confirmationCodeSchema } from '../../../schemas/auth.schema';
import { useAppDispatch } from '../../../store/hooks';
import { completeAutoSignIn } from '../../../store/slices/authSlice';

/** Confirma el correo con el código que manda Cognito; luego entra solo o regresa al login. */
export function useConfirmAccount() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [params] = useSearchParams();
  const email = params.get('email') ?? '';
  const fromLogin = Boolean((useLocation().state as { fromLogin?: boolean } | null)?.fromLogin);

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | undefined>(
    fromLogin
      ? 'Tu cuenta todavía no está confirmada. Escribe el código que te mandamos al registrarte; si ya no lo tienes, pide otro.'
      : undefined,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const resendCooldown = useCooldown();

  const goToLogin = (message: string) => navigate('/login', { replace: true, state: { email, notice: message } });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const parsed = confirmationCodeSchema.safeParse(code);
    if (!parsed.success) {
      setCodeError(parsed.error.issues[0]?.message);
      return;
    }

    setIsSubmitting(true);
    setFormError(undefined);
    try {
      const { nextStep } = await confirmSignUp({ username: email, confirmationCode: parsed.data });
      if (nextStep.signUpStep === 'COMPLETE_AUTO_SIGN_IN') {
        const result = await dispatch(completeAutoSignIn());
        if (completeAutoSignIn.fulfilled.match(result)) {
          navigate('/', { replace: true });
          return;
        }
      }
      goToLogin('¡Listo! Tu correo está confirmado. Inicia sesión.');
    } catch (error) {
      const name = authErrorName(error);
      if (name === 'NotAuthorizedException' && error instanceof Error && /CONFIRMED/i.test(error.message)) {
        goToLogin('Tu cuenta ya estaba confirmada. Inicia sesión.');
        return;
      }
      if (name === 'CodeMismatchException' || name === 'ExpiredCodeException') {
        setCodeError(authErrorMessage(error));
      } else {
        setFormError(authErrorMessage(error));
      }
      setIsSubmitting(false);
    }
  };

  const resend = async () => {
    if (resendCooldown.seconds > 0 || isSubmitting) return;
    setFormError(undefined);
    try {
      await resendSignUpCode({ username: email });
      setNotice(`Te mandamos un código nuevo a ${email}. Revisa también la carpeta de spam.`);
      setCode('');
      setCodeError(undefined);
      resendCooldown.start();
    } catch (error) {
      setFormError(authErrorMessage(error));
    }
  };

  return {
    email,
    code,
    codeError,
    formError,
    notice,
    isSubmitting,
    resendCooldown: resendCooldown.seconds,
    onCodeChange: (value: string) => {
      setCode(value.replace(/\D/g, '').slice(0, 6));
      setCodeError(undefined);
    },
    onResend: () => void resend(),
    onSubmit: (e: FormEvent<HTMLFormElement>) => void handleSubmit(e),
  };
}
