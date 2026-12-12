import { useState } from 'react';
import { LogOut } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';
import ProfileSection from './ProfileSection';

interface SessionsSectionProps {
  isSigningOut: boolean;
  onSignOutEverywhere: () => void;
}

/** "Cerrar sesión en todos los dispositivos" (`signOut({ global: true })`) y sus límites. */
export default function SessionsSection({ isSigningOut, onSignOutEverywhere }: SessionsSectionProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <ProfileSection
      icon={LogOut}
      title="Sesiones abiertas"
      description="Si perdiste un teléfono o entraste desde una computadora ajena, cierra tu sesión en todos lados."
    >
      <ul className="list-disc space-y-1 pl-5 text-xs text-[#535F68] leading-relaxed">
        <li>Se cierra la sesión en todos tus dispositivos, también en este.</li>
        <li>
          Los accesos que ya estaban abiertos pueden seguir funcionando <strong>hasta 60 minutos</strong>, hasta que
          vence su token; después ya no se renuevan.
        </li>
        <li>Cognito no permite cerrar la sesión de un solo dispositivo: es todo o nada.</li>
      </ul>
      <button
        type="button"
        onClick={() => setIsConfirming(true)}
        className="h-10 px-4 rounded-xl border border-rose-200 bg-white text-xs font-semibold text-rose-700 hover:bg-rose-50 transition cursor-pointer"
      >
        Cerrar sesión en todos los dispositivos
      </button>

      {isConfirming && (
        <ConfirmDialog
          title="¿Cerrar sesión en todos los dispositivos?"
          confirmLabel="Cerrar todas"
          busyLabel="Cerrando…"
          tone="danger"
          isBusy={isSigningOut}
          onConfirm={onSignOutEverywhere}
          onCancel={() => setIsConfirming(false)}
        >
          <p>Tendrás que volver a iniciar sesión aquí y en tus otros dispositivos.</p>
          <p>En los otros dispositivos la sesión puede seguir activa hasta 60 minutos.</p>
        </ConfirmDialog>
      )}
    </ProfileSection>
  );
}
