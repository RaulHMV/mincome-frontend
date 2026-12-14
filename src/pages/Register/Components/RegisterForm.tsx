import { Check, Circle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AuthInput from '../../../components/auth/AuthInput';
import AuthNotice from '../../../components/auth/AuthNotice';
import AuthPasswordInput from '../../../components/auth/AuthPasswordInput';
import AuthSubmitButton from '../../../components/auth/AuthSubmitButton';
import { evaluatePasswordChecklist } from '../../../schemas/auth.schema';
import type { RegisterFormProps } from '../types/register.types';

/** Formulario de creación de cuenta con validación de contraseña, checklist en vivo y términos. */
export default function RegisterForm({
  values,
  errors,
  formError,
  isSubmitting = false,
  onFieldChange,
  onFieldBlur,
  onSubmit,
}: RegisterFormProps) {
  const { t } = useTranslation('auth');
  const passwordChecklist = evaluatePasswordChecklist(values.password);
  const showPasswordChecklist = values.password.length > 0 || Boolean(errors?.password);
  const passwordsMatch =
    values.confirmPassword.length > 0 &&
    !errors?.confirmPassword &&
    values.password === values.confirmPassword;

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-3 sm:space-y-3.5">
      {formError && <AuthNotice tone="error">{formError}</AuthNotice>}

      <AuthInput
        id="register-name"
        label={t('fields.fullName')}
        type="text"
        value={values.name}
        onChange={(value) => onFieldChange('name', value)}
        onBlur={() => onFieldBlur('name')}
        placeholder={t('fields.fullNamePlaceholder')}
        autoComplete="name"
        disabled={isSubmitting}
        error={errors?.name}
      />

      <AuthInput
        id="register-email"
        label={t('fields.email')}
        type="email"
        value={values.email}
        onChange={(value) => onFieldChange('email', value)}
        onBlur={() => onFieldBlur('email')}
        placeholder={t('fields.emailPlaceholder')}
        autoComplete="email"
        noSpaces={true}
        disabled={isSubmitting}
        error={errors?.email}
      />

      <div>
        <AuthPasswordInput
          id="register-password"
          label={t('fields.password')}
          value={values.password}
          onChange={(value) => onFieldChange('password', value)}
          onBlur={() => onFieldBlur('password')}
          placeholder={t('register.passwordPlaceholder')}
          toggleAriaLabel={t('fields.togglePassword')}
          autoComplete="new-password"
          disabled={isSubmitting}
          error={errors?.password}
        />
        {showPasswordChecklist && (
          <ul
            aria-label={t('register.passwordRequirementsAria')}
            className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-slate-200/80 bg-[#FAF9F6] px-3 py-2"
          >
            {passwordChecklist.map((item) => (
              <li
                key={item.id}
                className={`flex items-center gap-1.5 text-[11px] leading-tight transition-colors ${
                  item.met
                    ? 'text-emerald-600 font-medium'
                    : errors?.password
                      ? 'text-rose-600'
                      : 'text-[#778089]'
                }`}
              >
                {item.met ? (
                  <Check className="w-3 h-3 shrink-0 stroke-[2.2]" />
                ) : (
                  <Circle className="w-2.5 h-2.5 shrink-0 stroke-[2]" />
                )}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <AuthPasswordInput
          id="register-confirm-password"
          label={t('fields.confirmPassword')}
          value={values.confirmPassword}
          onChange={(value) => onFieldChange('confirmPassword', value)}
          onBlur={() => onFieldBlur('confirmPassword')}
          placeholder={t('fields.confirmPasswordPlaceholder')}
          toggleAriaLabel={t('fields.toggleConfirmPassword')}
          autoComplete="new-password"
          disabled={isSubmitting}
          error={errors?.confirmPassword}
        />
        {passwordsMatch && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600">
            <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.2]" aria-hidden="true" />
            <span>{t('register.passwordsMatch')}</span>
          </p>
        )}
      </div>

      {/* Checkbox Términos */}
      <div>
        <div className="flex items-center gap-2 pt-0.5 text-left">
          <input
            id="terms"
            type="checkbox"
            required
            disabled={isSubmitting}
            checked={values.acceptTerms}
            onChange={(e) => onFieldChange('acceptTerms', e.target.checked)}
            onBlur={() => onFieldBlur('acceptTerms')}
            aria-invalid={errors?.acceptTerms ? true : undefined}
            className="w-4 h-4 rounded border-slate-300 text-[#202B33] focus:ring-[#202B33] cursor-pointer"
          />
          <label htmlFor="terms" className="text-xs text-[#778089] cursor-pointer select-none leading-none">
            {t('register.acceptTerms')}
          </label>
        </div>
        {errors?.acceptTerms && (
          <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
            {errors.acceptTerms}
          </p>
        )}
      </div>

      <AuthSubmitButton
        label={isSubmitting ? t('register.submitting') : t('register.submit')}
        disabled={isSubmitting}
      />
    </form>
  );
}

