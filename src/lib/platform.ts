import { Capacitor } from '@capacitor/core';

/** true solo dentro de la app de Android (el APK); false en la web y en navegadores móviles. */
export function isAndroidApp(): boolean {
  return Capacitor.getPlatform() === 'android';
}
