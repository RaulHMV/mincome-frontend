import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busyLabel: string;
  isBusy: boolean;
  tone?: 'danger' | 'default';
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmación antes de una acción de seguridad (desactivar el MFA, cerrar todas las sesiones). */
export default function ConfirmDialog({
  title,
  children,
  confirmLabel,
  busyLabel,
  isBusy,
  tone = 'default',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-[#202B33]/60">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl space-y-4"
      >
        <h2 id="confirm-dialog-title" className="text-lg font-bold text-[#202B33] tracking-tight">
          {title}
        </h2>
        <div className="text-sm text-[#535F68] leading-relaxed space-y-2">{children}</div>
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#778089] hover:text-[#202B33] transition cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isBusy}
            className={`h-10 px-5 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-2xs transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              tone === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#202B33] hover:bg-[#141A29]'
            }`}
          >
            {isBusy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
