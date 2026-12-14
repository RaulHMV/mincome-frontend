import { useTranslation } from 'react-i18next';
import AuthLayout from '../../components/auth/AuthLayout';
import LoginForm from './Components/LoginForm';
import { useLoginForm } from './hooks/useLoginForm';

export default function Login() {
  const { t } = useTranslation('auth');
  const {
    values,
    errors,
    formError,
    notice,
    noticeTone,
    isSubmitting,
    lockRemainingSeconds,
    recovery,
    updateField,
    validateField,
    handleSubmit,
  } = useLoginForm();

  return (
    <AuthLayout
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      switchPrompt={t('login.switchPrompt')}
      switchLinkLabel={t('login.switchLink')}
      switchTo="/register"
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
        onFieldChange={updateField}
        onFieldBlur={validateField}
        onSubmit={handleSubmit}
      />
    </AuthLayout>
  );
}

