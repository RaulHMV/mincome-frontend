import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthInput from '../../components/auth/AuthInput';
import AuthLayout from '../../components/auth/AuthLayout';
import AuthNotice from '../../components/auth/AuthNotice';
import AuthSubmitButton from '../../components/auth/AuthSubmitButton';
import { useConfirmAccount } from './hooks/useConfirmAccount';

/** El paso entre el registro y el login: el código que Cognito manda por correo. */
export default function ConfirmAccount() {
  const { t } = useTranslation('auth');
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
      title={t('confirm.title')}
      subtitle={t('confirm.subtitle', { email })}
      switchPrompt={t('confirm.switchPrompt')}
      switchLinkLabel={t('confirm.switchLink')}
      switchTo="/login"
    >
      <form noValidate onSubmit={onSubmit} className="space-y-3 sm:space-y-3.5">
        {notice && <AuthNotice tone="success">{notice}</AuthNotice>}
        {formError && <AuthNotice tone="error">{formError}</AuthNotice>}

        <AuthInput
          id="confirm-code"
          label={t('fields.code')}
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

        <AuthSubmitButton
          label={isSubmitting ? t('confirm.submitting') : t('confirm.submit')}
          disabled={isSubmitting}
        />

        <button
          type="button"
          onClick={onResend}
          disabled={resendCooldown > 0 || isSubmitting}
          className="w-full cursor-pointer text-center text-xs font-medium text-[#202B33] underline transition-colors hover:text-slate-600 disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
        >
          {resendCooldown > 0
            ? t('fields.resendCodeCooldown', { seconds: resendCooldown })
            : t('fields.resendCode')}
        </button>
      </form>
    </AuthLayout>
  );
}
