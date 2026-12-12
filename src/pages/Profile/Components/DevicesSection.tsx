import { Laptop } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../../components/common/PageState';
import type { useRememberedDevices } from '../hooks/useRememberedDevices';
import ProfileSection from './ProfileSection';

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Sin registro';

/** Los dispositivos recordados (no piden el código de la app) con su botón "Olvidar". */
export default function DevicesSection({ devices }: { devices: ReturnType<typeof useRememberedDevices> }) {
  return (
    <ProfileSection
      icon={Laptop}
      title="Dispositivos recordados"
      description="En estos dispositivos no te pedimos el código de la app al entrar. Si olvidas uno, la próxima vez que entres desde ahí te lo volveremos a pedir."
    >
      {devices.isLoading && <LoadingState label="Cargando tus dispositivos…" className="py-4" />}
      {!devices.isLoading && devices.loadError && <ErrorState message={devices.loadError} onRetry={devices.reload} />}
      {!devices.isLoading && !devices.loadError && devices.devices.length === 0 && (
        <EmptyState
          title="No tienes dispositivos recordados"
          hint="Con la verificación en dos pasos activada, al entrar te preguntamos si quieres recordar el dispositivo."
          className="py-4"
        />
      )}

      {devices.devices.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200" aria-label="Dispositivos recordados">
          {devices.devices.map((device) => (
            <li key={device.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#202B33] truncate">
                  {device.name}
                  {device.isCurrent && (
                    <span className="ml-2 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/70">
                      Este dispositivo
                    </span>
                  )}
                </p>
                <p className="text-xs text-[#778089]">
                  Último uso: {formatDate(device.lastUsed)} · Recordado el {formatDate(device.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => devices.forget(device.id)}
                disabled={devices.forgettingId !== null}
                aria-label={`Olvidar ${device.name}`}
                className="h-9 px-3 shrink-0 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#202B33] hover:bg-slate-50 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {devices.forgettingId === device.id ? 'Olvidando…' : 'Olvidar'}
              </button>
            </li>
          ))}
        </ul>
      )}

      {devices.actionError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {devices.actionError}
        </p>
      )}
    </ProfileSection>
  );
}
