import { ShieldCheck, Smartphone } from 'lucide-react';
import AuthInput from '../../../components/auth/AuthInput';
import AuthNotice from '../../../components/auth/AuthNotice';
import AuthSubmitButton from '../../../components/auth/AuthSubmitButton';
import type { LoginMfaState } from '../types/login.types';

const LINK_CLS =
  'text-xs font-medium text-[#202B33] underline hover:text-slate-600 transition-colors cursor-pointer bg-transparent border-0 p-0 disabled:cursor-not-allowed disabled:text-slate-400';

/** El código de la app de autenticación y, después, "¿Recordar este dispositivo?". */
export default function LoginMfaStep({ mfa }: { mfa: LoginMfaState }) {
  if (mfa.step === 'remember') {
    return (
      <div className="space-y-3 sm:space-y-3.5">
        <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-3.5 sm:p-4 flex gap-3">
          <Smartphone className="h-5 w-5 shrink-0 text-[#535F68] stroke-[1.75]" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-bold text-[#202B33]">¿Recordar este dispositivo?</h2>
            <p className="mt-1 text-xs text-[#778089] leading-relaxed">
              No te pediremos el código de la app cuando entres desde aquí. Hazlo solo en un dispositivo
              tuyo; puedes olvidarlo cuando quieras desde tu perfil.
            </p>
          </div>
        </div>
        {mfa.formError && <AuthNotice tone="error">{mfa.formError}</AuthNotice>}
        <button
          type="button"
          onClick={mfa.onRemember}
          disabled={mfa.isSubmitting}
          className="w-full h-11 rounded-xl bg-[#202B33] hover:bg-[#141A29] text-white text-sm font-semibold shadow-2xs transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {mfa.isSubmitting ? 'Entrando…' : 'Sí, recordar este dispositivo'}
        </button>
        <button
          type="button"
          onClick={mfa.onSkipRemember}
          disabled={mfa.isSubmitting}
          className="w-full h-11 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-[#202B33] hover:bg-slate-50 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          No, solo esta vez
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-3.5">
      <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-3.5 sm:p-4 flex gap-3">
        <ShieldCheck className="h-5 w-5 shrink-0 text-[#535F68] stroke-[1.75]" aria-hidden="true" />
        <p className="text-xs text-[#778089] leading-relaxed">
          Abre tu app de autenticación (Google Authenticator, Microsoft Authenticator, 1Password…) y
          escribe el código de 6 dígitos de <strong className="text-[#202B33]">Mincome</strong>.
        </p>
      </div>

      {mfa.formError && <AuthNotice tone="error">{mfa.formError}</AuthNotice>}

      <form noValidate onSubmit={mfa.onSubmitCode} className="space-y-3 sm:space-y-3.5">
        <AuthInput
          id="mfa-code"
          label="Código de verificación"
          value={mfa.code}
          onChange={mfa.onCodeChange}
          placeholder="123456"
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={6}
          noSpaces={true}
          disabled={mfa.isSubmitting}
          error={mfa.codeError}
        />
        <AuthSubmitButton label={mfa.isSubmitting ? 'Verificando…' : 'Verificar'} disabled={mfa.isSubmitting} />
        <div className="text-center pt-0.5">
          <button type="button" onClick={mfa.onCancel} disabled={mfa.isSubmitting} className={LINK_CLS}>
            Volver al inicio de sesión
          </button>
        </div>
      </form>
    </div>
  );
}
