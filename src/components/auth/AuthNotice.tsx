import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const TONES = {
  error: { Icon: AlertCircle, className: 'border-rose-200 bg-rose-50 text-rose-700' },
  success: { Icon: CheckCircle2, className: 'border-emerald-200 bg-emerald-50/70 text-emerald-800' },
  info: { Icon: Info, className: 'border-slate-200 bg-[#FAF9F6] text-[#202B33]' },
} as const;

export type AuthNoticeTone = keyof typeof TONES;

/** Aviso dentro de las pantallas de autenticación: error (rojo), confirmación (verde) o informativo. */
export default function AuthNotice({ tone, children }: { tone: AuthNoticeTone; children: string }) {
  const { Icon, className } = TONES[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${className}`}
    >
      <Icon className="mt-px h-4 w-4 shrink-0 stroke-[1.75]" />
      <span>{children}</span>
    </div>
  );
}
