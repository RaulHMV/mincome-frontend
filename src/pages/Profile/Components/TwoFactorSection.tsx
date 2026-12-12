import { CheckCircle2, ShieldCheck, ShieldOff } from 'lucide-react';
import { ErrorState, LoadingState } from '../../../components/common/PageState';
import type { useTwoFactor } from '../hooks/useTwoFactor';
import ConfirmDialog from './ConfirmDialog';
import ProfileSection from './ProfileSection';
import TotpSetupModal from './TotpSetupModal';

/** Estado de la verificación en dos pasos y los botones para activarla o desactivarla. */
export default function TwoFactorSection({ twoFactor }: { twoFactor: ReturnType<typeof useTwoFactor> }) {
  const { status } = twoFactor;

  return (
    <ProfileSection
      icon={ShieldCheck}
      title="Verificación en dos pasos"
      description="Además de tu contraseña, te pedimos un código de 6 dígitos de una app de autenticación. Así nadie entra a tu cuenta aunque sepa tu contraseña."
    >
      {status === 'loading' && <LoadingState label="Revisando tu configuración…" className="py-4" />}
      {status === 'error' && (
        <ErrorState message={twoFactor.loadError ?? 'No pudimos revisar tu configuración.'} onRetry={twoFactor.reload} />
      )}

      {(status === 'enabled' || status === 'disabled') && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
          <div className="flex items-center gap-2.5">
            {status === 'enabled' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            ) : (
              <ShieldOff className="h-5 w-5 text-slate-400" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-semibold text-[#202B33]" data-testid="mfa-status">
                {status === 'enabled' ? 'Activada' : 'Desactivada'}
              </p>
              <p className="text-xs text-[#778089]">
                {status === 'enabled' ? 'Con app de autenticación' : 'Solo te pedimos tu contraseña'}
              </p>
            </div>
          </div>
          {status === 'enabled' ? (
            <button
              type="button"
              onClick={twoFactor.askDisable}
              className="h-10 px-4 rounded-xl border border-rose-200 bg-white text-xs font-semibold text-rose-700 hover:bg-rose-50 transition cursor-pointer"
            >
              Desactivar
            </button>
          ) : (
            <button
              type="button"
              onClick={twoFactor.startSetup}
              disabled={twoFactor.isStarting}
              className="h-10 px-4 rounded-xl bg-[#202B33] hover:bg-[#141A29] text-xs font-semibold text-white shadow-2xs transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {twoFactor.isStarting ? 'Preparando…' : 'Activar'}
            </button>
          )}
        </div>
      )}

      {twoFactor.notice && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          {twoFactor.notice}
        </p>
      )}
      {twoFactor.actionError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {twoFactor.actionError}
        </p>
      )}

      {twoFactor.setup && (
        <TotpSetupModal
          setup={twoFactor.setup}
          code={twoFactor.code}
          codeError={twoFactor.codeError}
          isVerifying={twoFactor.isVerifying}
          onCodeChange={twoFactor.setCode}
          onConfirm={twoFactor.confirmSetup}
          onClose={twoFactor.cancelSetup}
        />
      )}

      {twoFactor.isConfirmingDisable && (
        <ConfirmDialog
          title="¿Desactivar la verificación en dos pasos?"
          confirmLabel="Desactivar"
          busyLabel="Desactivando…"
          tone="danger"
          isBusy={twoFactor.isDisabling}
          onConfirm={twoFactor.disable}
          onCancel={twoFactor.cancelDisable}
        >
          <p>Tu cuenta quedará protegida solo con tu contraseña. Puedes volver a activarla cuando quieras.</p>
        </ConfirmDialog>
      )}
    </ProfileSection>
  );
}
