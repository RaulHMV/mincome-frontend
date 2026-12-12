import AuthInput from '../../../components/auth/AuthInput';
import AuthPasswordInput from '../../../components/auth/AuthPasswordInput';
import AuthNotice from '../../../components/auth/AuthNotice';
import AuthSubmitButton from '../../../components/auth/AuthSubmitButton';
import type { LoginFormProps } from '../types/login.types';
import LoginMfaStep from './LoginMfaStep';

/** Formulario de acceso con validación Zod, bloqueo temporal y panel de recuperación CU-06. */
export default function LoginForm({
  values,
  errors,
  formError,
  notice,
  noticeTone = 'success',
  isSubmitting = false,
  lockRemainingSeconds = 0,
  recovery,
  mfa,
  onFieldChange,
  onFieldBlur,
  onSubmit,
}: LoginFormProps) {
  const isLocked = lockRemainingSeconds > 0;

  if (mfa.step !== 'closed') return <LoginMfaStep mfa={mfa} />;

  if (recovery.isOpen) {
    const isCodeStep = recovery.step === 'code';
    return (
      <div className="space-y-3 sm:space-y-3.5">
        <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-3.5 sm:p-4">
          <h2 className="text-sm font-bold text-[#202B33]">Recuperar contraseña</h2>
          <p className="mt-1 text-xs text-[#778089] leading-relaxed">
            {isCodeStep
              ? 'Escribe el código que te mandamos y tu contraseña nueva.'
              : 'Ingresa tu correo electrónico registrado y te mandaremos un código para crear una contraseña nueva.'}
          </p>
        </div>

        {recovery.notice && <AuthNotice tone="success">{recovery.notice}</AuthNotice>}
        {recovery.formError && <AuthNotice tone="error">{recovery.formError}</AuthNotice>}

        <form noValidate onSubmit={recovery.onSubmit} className="space-y-3 sm:space-y-3.5">
          {isCodeStep ? (
            <>
              <AuthInput
                id="recovery-code"
                label="Código"
                value={recovery.code}
                onChange={recovery.onCodeChange}
                placeholder="123456"
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                noSpaces={true}
                disabled={recovery.isSubmitting}
                error={recovery.codeError}
              />
              <AuthPasswordInput
                id="recovery-new-password"
                label="Contraseña nueva"
                value={recovery.newPassword}
                onChange={recovery.onNewPasswordChange}
                placeholder="Mínimo 8 caracteres, con mayúscula, minúscula y número"
                toggleAriaLabel="Alternar contraseña nueva"
                autoComplete="new-password"
                disabled={recovery.isSubmitting}
                error={recovery.passwordError}
              />
              <AuthSubmitButton
                label={recovery.isSubmitting ? 'Guardando…' : 'Cambiar contraseña'}
                disabled={recovery.isSubmitting}
              />
              <button
                type="button"
                onClick={recovery.onResend}
                disabled={recovery.resendCooldown > 0 || recovery.isSubmitting}
                className="w-full text-center text-xs font-medium text-[#202B33] underline hover:text-slate-600 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
              >
                {recovery.resendCooldown > 0
                  ? `Reenviar código en ${recovery.resendCooldown}s`
                  : 'Reenviar código'}
              </button>
            </>
          ) : (
            <>
              <AuthInput
                id="recovery-email"
                label="Correo electrónico"
                type="email"
                value={recovery.email}
                onChange={recovery.onEmailChange}
                onBlur={recovery.onEmailBlur}
                placeholder="nombre@ejemplo.com"
                autoComplete="email"
                noSpaces={true}
                disabled={recovery.isSubmitting}
                error={recovery.error}
              />
              <AuthSubmitButton
                label={recovery.isSubmitting ? 'Enviando…' : 'Enviar código'}
                disabled={recovery.isSubmitting}
              />
            </>
          )}

          <div className="text-center pt-0.5">
            <button
              type="button"
              onClick={recovery.onClose}
              className="text-xs font-medium text-[#202B33] underline hover:text-slate-600 transition-colors cursor-pointer bg-transparent border-0 p-0"
            >
              Volver al inicio de sesión
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-3 sm:space-y-3.5">
      {notice && !formError && <AuthNotice tone={noticeTone}>{notice}</AuthNotice>}
      {formError && !isLocked && <AuthNotice tone="error">{formError}</AuthNotice>}

      {isLocked && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
        >
          Demasiados intentos fallidos. Por seguridad, intenta de nuevo en{' '}
          {lockRemainingSeconds}s.
        </div>
      )}

      <AuthInput
        id="login-email"
        label="Correo electrónico"
        type="email"
        value={values.email}
        onChange={(value) => onFieldChange('email', value)}
        onBlur={() => onFieldBlur('email')}
        placeholder="nombre@ejemplo.com"
        autoComplete="email"
        noSpaces={true}
        disabled={isLocked || isSubmitting}
        error={errors?.email}
      />

      <AuthPasswordInput
        id="login-password"
        label="Contraseña"
        value={values.password}
        onChange={(value) => onFieldChange('password', value)}
        onBlur={() => onFieldBlur('password')}
        placeholder="Introduce tu contraseña"
        toggleAriaLabel="Alternar contraseña"
        autoComplete="current-password"
        disabled={isLocked || isSubmitting}
        error={errors?.password}
      />

      {/* Olvidaste contraseña (CU-06) */}
      <div className="text-left pt-0.5">
        <button
          type="button"
          onClick={recovery.onOpen}
          className="text-xs font-medium text-[#202B33] underline hover:text-slate-600 transition-colors inline-block cursor-pointer bg-transparent border-0 p-0"
        >
          ¿Olvidaste tu contraseña?
        </button>
      </div>

      <AuthSubmitButton
        label={isSubmitting ? 'Entrando…' : 'Iniciar sesión'}
        disabled={isLocked || isSubmitting}
      />
    </form>
  );
}
