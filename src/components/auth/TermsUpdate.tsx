import { useState, type FormEvent } from 'react';
import { useAppDispatch } from '../../store/hooks';
import { acceptTerms, signOutUser } from '../../store/slices/authSlice';
import AuthLayout from './AuthLayout';
import AuthNotice from './AuthNotice';
import AuthSubmitButton from './AuthSubmitButton';

/** Se muestra en lugar de la app cuando el usuario no ha aceptado la versión vigente de los términos. */
export default function TermsUpdate() {
  const dispatch = useAppDispatch();
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!accepted) {
      setError('Para continuar, acepta los Términos y la Política de privacidad.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    const result = await dispatch(acceptTerms());
    if (acceptTerms.rejected.match(result)) {
      setError(result.payload ?? 'No pudimos guardar tu respuesta. Inténtalo de nuevo.');
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Actualizamos los términos" subtitle="Antes de seguir, revisa y acepta la versión vigente">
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
            Acepto los Términos y la Política de privacidad
          </label>
        </div>
        <AuthSubmitButton label={isSubmitting ? 'Guardando…' : 'Aceptar y continuar'} disabled={isSubmitting} />
        <button
          type="button"
          onClick={() => void dispatch(signOutUser())}
          className="w-full cursor-pointer text-center text-xs font-medium text-[#202B33] underline hover:text-slate-600"
        >
          Cerrar sesión
        </button>
      </form>
    </AuthLayout>
  );
}
