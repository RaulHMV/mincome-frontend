import AuthLayout from '../../components/auth/AuthLayout';
import LoginForm from './Components/LoginForm';
import { useLoginForm } from './hooks/useLoginForm';

export default function Login() {
  const {
    values,
    errors,
    formError,
    notice,
    noticeTone,
    isSubmitting,
    lockRemainingSeconds,
    recovery,
    mfa,
    updateField,
    validateField,
    handleSubmit,
  } = useLoginForm();

  const inMfa = mfa.step !== 'closed';

  return (
    <AuthLayout
      title={inMfa ? 'Verificación en dos pasos' : 'Bienvenido de nuevo'}
      subtitle={inMfa ? 'Un paso más para proteger tu cuenta' : 'Inicia sesión para gestionar tus finanzas'}
      switchPrompt={inMfa ? undefined : '¿No tienes una cuenta?'}
      switchLinkLabel={inMfa ? undefined : 'Regístrate'}
      switchTo={inMfa ? undefined : '/register'}
    >
      <LoginForm
        values={values}
        errors={errors}
        formError={formError}
        notice={notice}
        noticeTone={noticeTone}
        isSubmitting={isSubmitting}
        lockRemainingSeconds={lockRemainingSeconds}
        recovery={recovery}
        mfa={mfa}
        onFieldChange={updateField}
        onFieldBlur={validateField}
        onSubmit={handleSubmit}
      />
    </AuthLayout>
  );
}

