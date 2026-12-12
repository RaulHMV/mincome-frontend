import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import {
  fetchDevices,
  fetchMFAPreference,
  forgetDevice,
  setUpTOTP,
  signOut,
  updateMFAPreference,
  verifyTOTPSetup,
} from 'aws-amplify/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cognitoError, renderRoute } from '../../test/render';
import Profile from './Profile';

vi.mock('aws-amplify/auth');

const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const day = (iso: string) => new Date(`${iso}T12:00:00Z`);

describe('Perfil y seguridad', () => {
  beforeEach(() => {
    vi.mocked(fetchMFAPreference).mockResolvedValue({});
    vi.mocked(fetchDevices).mockResolvedValue([]);
  });

  it('activa la verificación en dos pasos con el QR, la clave y el primer código', async () => {
    const getSetupUri = vi.fn(
      () => new URL(`otpauth://totp/Mincome:ana%40correo.com?secret=${SECRET}&issuer=Mincome`),
    );
    vi.mocked(setUpTOTP).mockResolvedValue({ sharedSecret: SECRET, getSetupUri });
    vi.mocked(verifyTOTPSetup)
      .mockRejectedValueOnce(cognitoError('EnableSoftwareTokenMFAException'))
      .mockResolvedValueOnce(undefined);
    vi.mocked(updateMFAPreference).mockResolvedValue(undefined);
    renderRoute(<Profile />, { path: '/perfil', signedIn: true });

    expect((await screen.findByTestId('mfa-status')).textContent).toBe('Desactivada');
    fireEvent.click(screen.getByRole('button', { name: 'Activar' }));

    const dialog = await screen.findByRole('dialog', { name: 'Activar verificación en dos pasos' });
    expect(getSetupUri).toHaveBeenCalledWith('Mincome', 'ana@correo.com');
    const qr = within(dialog).getByRole('img') as HTMLImageElement;
    expect(qr.src.startsWith('data:image/')).toBe(true);
    expect(within(dialog).getByTestId('totp-secret').textContent).toBe('JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP');

    // Un código equivocado no activa nada.
    fireEvent.change(within(dialog).getByLabelText(/Escribe el código/), { target: { value: '000000' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Verificar y activar' }));
    expect(await within(dialog).findByRole('alert')).toBeTruthy();
    expect(updateMFAPreference).not.toHaveBeenCalled();

    vi.mocked(fetchMFAPreference).mockResolvedValue({ enabled: ['TOTP'], preferred: 'TOTP' });
    fireEvent.change(within(dialog).getByLabelText(/Escribe el código/), { target: { value: '123456' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Verificar y activar' }));

    await waitFor(() => expect(screen.getByTestId('mfa-status').textContent).toBe('Activada'));
    expect(verifyTOTPSetup).toHaveBeenLastCalledWith({ code: '123456' });
    expect(updateMFAPreference).toHaveBeenCalledWith({ totp: 'PREFERRED' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('desactiva la verificación en dos pasos después de confirmar', async () => {
    vi.mocked(fetchMFAPreference).mockResolvedValue({ enabled: ['TOTP'], preferred: 'TOTP' });
    vi.mocked(updateMFAPreference).mockResolvedValue(undefined);
    renderRoute(<Profile />, { path: '/perfil', signedIn: true });

    expect((await screen.findByTestId('mfa-status')).textContent).toBe('Activada');
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }));
    vi.mocked(fetchMFAPreference).mockResolvedValue({});
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Desactivar' }));

    await waitFor(() => expect(screen.getByTestId('mfa-status').textContent).toBe('Desactivada'));
    expect(updateMFAPreference).toHaveBeenCalledWith({ totp: 'DISABLED' });
  });

  it('lista los dispositivos recordados, marca el actual y olvida otro', async () => {
    localStorage.setItem('CognitoIdentityServiceProvider.test-client-id.LastAuthUser', 'sub-1');
    localStorage.setItem('CognitoIdentityServiceProvider.test-client-id.sub-1.deviceKey', 'd1');
    const laptop = { id: 'd1', name: 'Chrome en Linux', attributes: {}, lastAuthenticatedDate: day('2026-12-11'), createDate: day('2026-11-01') };
    const phone = { id: 'd2', name: 'Pixel 8', attributes: {}, lastAuthenticatedDate: day('2026-12-01'), createDate: day('2026-10-15') };
    vi.mocked(fetchDevices).mockResolvedValue([phone, laptop]);
    vi.mocked(forgetDevice).mockResolvedValue(undefined);
    renderRoute(<Profile />, { path: '/perfil', signedIn: true });

    const list = await screen.findByRole('list', { name: 'Dispositivos recordados' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows[0].textContent).toContain('Chrome en Linux');
    expect(rows[0].textContent).toContain('Este dispositivo');
    expect(rows[1].textContent).not.toContain('Este dispositivo');

    vi.mocked(fetchDevices).mockResolvedValue([laptop]);
    fireEvent.click(screen.getByRole('button', { name: 'Olvidar Pixel 8' }));

    await waitFor(() => expect(screen.queryByText('Pixel 8')).toBeNull());
    expect(forgetDevice).toHaveBeenCalledWith({ device: { id: 'd2' } });
  });

  it('cierra la sesión en todos los dispositivos y avisa del límite de 60 minutos', async () => {
    vi.mocked(signOut).mockResolvedValue(undefined);
    renderRoute(<Profile />, { path: '/perfil', signedIn: true });

    expect(screen.getByText(/Cognito no permite cerrar la sesión de un solo dispositivo/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión en todos los dispositivos' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cerrar todas' }));

    expect(await screen.findByText('Pantalla: login')).toBeTruthy();
    expect(signOut).toHaveBeenCalledWith({ global: true });
    expect(screen.getByText(/puede seguir activa hasta 60 minutos/)).toBeTruthy();
  });
});
