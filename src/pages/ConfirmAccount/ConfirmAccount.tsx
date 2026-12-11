import { Navigate } from 'react-router-dom';
import AuthInput from '../../components/auth/AuthInput';
import AuthLayout from '../../components/auth/AuthLayout';
import AuthNotice from '../../components/auth/AuthNotice';
import AuthSubmitButton from '../../components/auth/AuthSubmitButton';
import { useConfirmAccount } from './hooks/useConfirmAccount';

/** El paso entre el registro y el login: el código que Cognito manda por correo. */
export default function ConfirmAccount() {
  const {
    email,
    code,
    codeError,
    formError,
    notice,
    isSubmitting,
    resendCooldown,
    onCodeChange,
    onResend,
    onSubmit,
  } = useConfirmAccount();

  if (!email) return <Navigate to="/register" replace />;

  return (
    <AuthLayout
      title="Confirma tu correo"
      subtitle={`Te mandamos un código de 6 dígitos a ${email}`}
      switchPrompt="¿Ya la confirmaste?"
      switchLinkLabel="Inicia sesión"
      switchTo="/login"
    >
      <form noValidate onSubmit={onSubmit} className="space-y-3 sm:space-y-3.5">
        {notice && <AuthNotice tone="success">{notice}</AuthNotice>}
        {formError && <AuthNotice tone="error">{formError}</AuthNotice>}

        <AuthInput
          id="confirm-code"
          label="Código"
          value={code}
          onChange={onCodeChange}
          placeholder="123456"
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={6}
          noSpaces={true}
          disabled={isSubmitting}
          error={codeError}
        />

        <AuthSubmitButton label={isSubmitting ? 'Confirmando…' : 'Confirmar'} disabled={isSubmitting} />

        <button
          type="button"
          onClick={onResend}
          disabled={resendCooldown > 0 || isSubmitting}
          className="w-full cursor-pointer text-center text-xs font-medium text-[#202B33] underline transition-colors hover:text-slate-600 disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
        >
          {resendCooldown > 0 ? `Reenviar código en ${resendCooldown}s` : 'Reenviar código'}
        </button>
      </form>
    </AuthLayout>
  );
}
