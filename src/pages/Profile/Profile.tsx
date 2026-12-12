import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRound } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCurrentUser, signOutUser } from '../../store/slices/authSlice';
import type { LoginLocationState } from '../Login/hooks/useLoginForm';
import DevicesSection from './Components/DevicesSection';
import ProfileSection from './Components/ProfileSection';
import SessionsSection from './Components/SessionsSection';
import TwoFactorSection from './Components/TwoFactorSection';
import { useRememberedDevices } from './hooks/useRememberedDevices';
import { useTwoFactor } from './hooks/useTwoFactor';

/** Perfil y seguridad: datos de la cuenta, verificación en dos pasos, dispositivos y sesiones. */
export default function Profile() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const twoFactor = useTwoFactor(user?.email ?? '');
  const devices = useRememberedDevices();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const signOutEverywhere = async () => {
    setIsSigningOut(true);
    await dispatch(signOutUser({ global: true }));
    const state: LoginLocationState = {
      email: user?.email,
      notice: 'Cerramos tu sesión en todos tus dispositivos. En los demás puede seguir activa hasta 60 minutos.',
    };
    navigate('/login', { replace: true, state });
  };

  return (
    <div className="space-y-4 font-sans max-w-3xl">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-[#202B33] tracking-tight">Perfil y seguridad</h1>
        <p className="text-xs sm:text-sm text-[#778089] mt-0.5">Tu cuenta, cómo entras y desde dónde.</p>
      </div>

      <ProfileSection icon={UserRound} title="Tu cuenta" description="Los datos con los que inicias sesión.">
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="text-xs text-[#778089]">Nombre</dt>
            <dd className="font-semibold text-[#202B33] truncate">{user?.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#778089]">Correo</dt>
            <dd className="font-semibold text-[#202B33] truncate">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#778089]">Plan</dt>
            <dd className="font-semibold text-[#202B33]">{user?.plan === 'premium' ? 'Premium (con Piggy)' : 'Normal'}</dd>
          </div>
        </dl>
      </ProfileSection>

      <TwoFactorSection twoFactor={twoFactor} />
      <DevicesSection devices={devices} />
      <SessionsSection isSigningOut={isSigningOut} onSignOutEverywhere={() => void signOutEverywhere()} />
    </div>
  );
}
