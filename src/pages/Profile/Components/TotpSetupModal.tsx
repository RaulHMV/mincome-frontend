import { useEffect, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { TotpSetup } from '../../../lib/auth/mfa';

interface TotpSetupModalProps {
  setup: TotpSetup;
  code: string;
  codeError: string | null;
  isVerifying: boolean;
  onCodeChange: (value: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

/** Alta del TOTP: escanear el QR (o escribir la clave) y confirmar con el primer código de la app. */
export default function TotpSetupModal({
  setup,
  code,
  codeError,
  isVerifying,
  onCodeChange,
  onConfirm,
  onClose,
}: TotpSetupModalProps) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onConfirm();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-[#202B33]/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="totp-setup-title"
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-100 bg-white p-6 sm:p-7 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 id="totp-setup-title" className="text-lg font-bold text-[#202B33] tracking-tight">
              Activar verificación en dos pasos
            </h2>
            <p className="text-xs sm:text-sm text-[#778089] mt-0.5">
              Necesitas una app de autenticación: Google Authenticator, Microsoft Authenticator, 1Password…
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ol className="space-y-5 text-sm text-[#535F68]">
          <li className="space-y-3">
            <p>
              <strong className="text-[#202B33]">1.</strong> Escanea este código con la app.
            </p>
            <img
              src={setup.qrDataUrl}
              alt="Código QR para agregar Mincome a tu app de autenticación"
              width={196}
              height={196}
              className="mx-auto rounded-xl border border-slate-200 bg-white p-1 [image-rendering:pixelated]"
            />
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] text-[#778089]">¿No puedes escanear? Escribe esta clave en la app:</p>
              <p className="mt-1 font-mono text-sm font-semibold tracking-wider text-[#202B33] break-all select-all" data-testid="totp-secret">
                {setup.secret}
              </p>
            </div>
          </li>
          <li>
            <form noValidate onSubmit={handleSubmit} className="space-y-2">
              <label htmlFor="totp-code" className="block">
                <strong className="text-[#202B33]">2.</strong> Escribe el código de 6 dígitos que muestra la app.
              </label>
              <input
                id="totp-code"
                value={code}
                onChange={(e) => onCodeChange(e.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                aria-invalid={Boolean(codeError)}
                aria-describedby={codeError ? 'totp-code-error' : undefined}
                className={`w-full h-11 rounded-xl border px-3.5 text-center font-mono text-lg tracking-[0.4em] text-[#202B33] outline-none focus:ring-1 ${
                  codeError ? 'border-rose-400 focus:ring-rose-400' : 'border-slate-200 focus:border-[#202B33] focus:ring-[#202B33]'
                }`}
              />
              {codeError && (
                <p id="totp-code-error" role="alert" className="text-xs font-medium text-rose-600">
                  {codeError}
                </p>
              )}
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#778089] hover:text-[#202B33] transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isVerifying}
                  className="h-10 px-5 rounded-xl bg-[#202B33] hover:bg-[#141A29] text-white text-xs sm:text-sm font-semibold shadow-2xs transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isVerifying ? 'Verificando…' : 'Verificar y activar'}
                </button>
              </div>
            </form>
          </li>
        </ol>
      </div>
    </div>,
    document.body,
  );
}
