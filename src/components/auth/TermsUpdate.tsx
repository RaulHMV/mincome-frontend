import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '../../store/hooks';
import { acceptTerms, signOutUser } from '../../store/slices/authSlice';
import AuthLayout from './AuthLayout';
import AuthNotice from './AuthNotice';
import AuthSubmitButton from './AuthSubmitButton';

/** Se muestra en lugar de la app cuando el usuario no ha aceptado la versión vigente de los términos. */
export default function TermsUpdate() {
  const { t } = useTranslation('auth');
  const dispatch = useAppDispatch();
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!accepted) {
      setError(t('termsUpdate.mustAccept'));
      return;
    }
    setIsSubmitting(true);
    setError(null);
    const result = await dispatch(acceptTerms());
    if (acceptTerms.rejected.match(result)) {
      setError(result.payload ?? t('termsUpdate.saveError'));
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout title={t('termsUpdate.title')} subtitle={t('termsUpdate.subtitle')}>
      <form noValidate onSubmit={handleSubmit} className="space-y-3.5">
        {error && <AuthNotice tone="error">{error}</AuthNotice>}
        <div className="flex items-center gap-2 text-left">
          <input
            id="terms-update"
            type="checkbox"
            checked={accepted}
            disabled={isSubmitting}
            onChange={(e) => {
              setAccepted(e.target.checked);
              setError(null);
            }}
            className="h-4 w-4 cursor-pointer rounded border-slate-300 text-[#202B33] focus:ring-[#202B33]"
          />
          <label htmlFor="terms-update" className="cursor-pointer select-none text-xs leading-none text-[#778089]">
            {t('termsUpdate.checkbox')}
          </label>
        </div>
        <AuthSubmitButton label={isSubmitting ? t('termsUpdate.submitting') : t('termsUpdate.submit')} disabled={isSubmitting} />
        <button
          type="button"
          onClick={() => void dispatch(signOutUser())}
          className="w-full cursor-pointer text-center text-xs font-medium text-[#202B33] underline hover:text-slate-600"
        >
          {t('termsUpdate.signOut')}
        </button>
      </form>
    </AuthLayout>
  );
}
