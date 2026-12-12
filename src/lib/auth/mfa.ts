import {
  confirmSignIn,
  fetchDevices,
  fetchMFAPreference,
  forgetDevice,
  rememberDevice,
  setUpTOTP,
  updateMFAPreference,
  verifyTOTPSetup,
} from 'aws-amplify/auth';
import qrcode from 'qrcode-generator';

/*
 * Verificación en dos pasos (TOTP con una app como Google Authenticator) y dispositivos
 * recordados, directo contra Cognito con Amplify. El user pool tiene el MFA opcional y
 * solo recuerda un dispositivo si el usuario lo pide (terraform/cognito.tf del backend).
 */

const APP_NAME = 'Mincome';

/** Si la cuenta tiene activada la verificación con app de autenticación. */
export async function isTotpEnabled(): Promise<boolean> {
  const { enabled } = await fetchMFAPreference();
  return enabled?.includes('TOTP') ?? false;
}

export interface TotpSetup {
  /** La clave para escribirla a mano en la app, en grupos de 4. */
  secret: string;
  /** El QR del enlace otpauth:// como imagen (data URL). */
  qrDataUrl: string;
}

/** Pide a Cognito una clave nueva y arma el QR para escanearlo. */
export async function startTotpSetup(accountName: string): Promise<TotpSetup> {
  const details = await setUpTOTP();
  const uri = details.getSetupUri(APP_NAME, accountName).toString();
  const qr = qrcode(0, 'M');
  qr.addData(uri);
  qr.make();
  return {
    secret: details.sharedSecret.replace(/(.{4})/g, '$1 ').trim(),
    qrDataUrl: qr.createDataURL(6, 2),
  };
}

/** Comprueba el primer código de la app y deja el TOTP como método preferido. */
export async function confirmTotpSetup(code: string): Promise<void> {
  await verifyTOTPSetup({ code });
  await updateMFAPreference({ totp: 'PREFERRED' });
}

export async function disableTotp(): Promise<void> {
  await updateMFAPreference({ totp: 'DISABLED' });
}

/** El segundo paso del login: el código de 6 dígitos de la app. */
export async function answerTotpChallenge(code: string): Promise<'done' | 'other'> {
  const { nextStep } = await confirmSignIn({ challengeResponse: code });
  return nextStep.signInStep === 'DONE' ? 'done' : 'other';
}

/** Recuerda este dispositivo para no pedir el código aquí la próxima vez. */
export async function rememberThisDevice(): Promise<void> {
  await rememberDevice();
}

export interface RememberedDevice {
  id: string;
  name: string;
  /** Fechas ISO: se guardan en Redux (RTK Query), que solo acepta datos serializables. */
  lastUsed: string | null;
  createdAt: string | null;
  isCurrent: boolean;
}

/**
 * La llave del dispositivo actual, si está recordado. Amplify la guarda en localStorage con el
 * prefijo de sus tokens (`CognitoIdentityServiceProvider.<client>.<usuario>.deviceKey`).
 */
function currentDeviceKey(): string | null {
  const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
  try {
    const prefix = `CognitoIdentityServiceProvider.${clientId}`;
    const user = localStorage.getItem(`${prefix}.LastAuthUser`);
    return user ? localStorage.getItem(`${prefix}.${user}.deviceKey`) : null;
  } catch {
    return null;
  }
}

/** Los dispositivos recordados de la cuenta, el más reciente primero. */
export async function listRememberedDevices(): Promise<RememberedDevice[]> {
  const current = currentDeviceKey();
  const devices = await fetchDevices();
  return devices
    .map((device) => ({
      id: device.id,
      name: device.name || 'Dispositivo sin nombre',
      lastUsed: (device.lastAuthenticatedDate ?? device.lastModifiedDate)?.toISOString() ?? null,
      createdAt: device.createDate?.toISOString() ?? null,
      isCurrent: device.id === current,
    }))
    .sort((a, b) => (b.lastUsed ?? '').localeCompare(a.lastUsed ?? ''));
}

/** Olvida un dispositivo: la próxima vez que entre desde ahí, se le pide el código. */
export async function forgetRememberedDevice(id: string): Promise<void> {
  await forgetDevice({ device: { id } });
}
