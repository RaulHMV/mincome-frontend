import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

/**
 * Botón/gesto "atrás" de Android: navega hacia atrás en el historial del router
 * y solo cierra la app cuando ya no hay a dónde regresar. No hace nada en web.
 */
export default function NativeBackButton() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    // 'default' es la key de la primera ubicación: no hay historial previo.
    const canGoBack = location.key !== 'default';
    const handle = CapacitorApp.addListener('backButton', () => {
      if (canGoBack) navigate(-1);
      else void CapacitorApp.exitApp();
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, [navigate, location.key]);

  return null;
}
