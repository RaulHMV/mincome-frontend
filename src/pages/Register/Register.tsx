import { useTranslation } from 'react-i18next';
import AuthLayout from '../../components/auth/AuthLayout';
import RegisterForm from './Components/RegisterForm';
import { useRegisterForm } from './hooks/useRegisterForm';

export default function Register() {
  const { t } = useTranslation('auth');
  const { values, errors, formError, isSubmitting, updateField, validateField, handleSubmit } =
    useRegisterForm();

  return (
    <AuthLayout
      title={t('register.title')}
      subtitle={t('register.subtitle')}
      switchPrompt={t('register.switchPrompt')}
      switchLinkLabel={t('register.switchLink')}
      switchTo="/login"
    >
      <RegisterForm
        values={values}
        errors={errors}
        formError={formError}
        isSubmitting={isSubmitting}
        onFieldChange={updateField}
        onFieldBlur={validateField}
        onSubmit={handleSubmit}
      />
    </AuthLayout>
  );
}

