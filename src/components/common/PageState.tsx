import { useTranslation } from 'react-i18next';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';

/** Mientras carga una pantalla o una sección. */
export function LoadingState({ label, className = '' }: { label?: string; className?: string }) {
  const { t } = useTranslation('shared');
  return (
    <div role="status" className={`flex items-center justify-center gap-2 py-10 text-sm text-[#778089] ${className}`}>
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      <span>{label ?? t('state.loading')}</span>
    </div>
  );
}

/** Cuando falló una llamada a la API: el mensaje del back y un botón para reintentar. */
export function ErrorState({ message, onRetry, className = '' }: { message: string; onRetry?: () => void; className?: string }) {
  const { t } = useTranslation('shared');
  return (
    <div role="alert" className={`flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 px-4 py-6 text-center ${className}`}>
      <AlertCircle className="h-5 w-5 text-rose-600" aria-hidden="true" />
      <p className="text-sm text-rose-800">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t('state.retry')}
        </button>
      )}
    </div>
  );
}

/** Cuando no hay datos todavía. */
export function EmptyState({ title, hint, className = '' }: { title: string; hint?: string; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-1 px-4 py-8 text-center ${className}`}>
      <p className="text-sm font-semibold text-[#202B33]">{title}</p>
      {hint && <p className="text-xs text-[#778089]">{hint}</p>}
    </div>
  );
}
