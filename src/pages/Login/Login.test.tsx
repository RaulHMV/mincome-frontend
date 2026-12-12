import { fireEvent, screen } from '@testing-library/react';
import { confirmSignIn, fetchAuthSession, rememberDevice, signIn } from 'aws-amplify/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cognitoError, renderRoute, TEST_USER } from '../../test/render';
import Login from './Login';

vi.mock('aws-amplify/auth');

const ME = {
  id: TEST_USER.id,
  name: TEST_USER.name,
  email: TEST_USER.email,
  currency: 'MXN',
  timeZone: 'America/Mexico_City',
  termsVersion: '2026-11',
  plan: { name: 'premium' },
  aiUsage: null,
};

function submitCredentials() {
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'ana@correo.com' } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Rojo4Verde' } });
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
}

function submitCode(code: string) {
  fireEvent.change(screen.getByLabelText('Código de verificación'), { target: { value: code } });
  fireEvent.click(screen.getByRole('button', { name: 'Verificar' }));
}

describe('Login', () => {
  beforeEach(() => {
    vi.mocked(fetchAuthSession).mockResolvedValue({
      tokens: { idToken: { toString: () => 'id-token', payload: {} }, accessToken: { toString: () => 'a', payload: {} } },
    } as never);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(ME), { status: 200 })));
  });

  it('entra directo cuando la cuenta no tiene verificación en dos pasos', async () => {
    vi.mocked(signIn).mockResolvedValue({ isSignedIn: true, nextStep: { signInStep: 'DONE' } });
    renderRoute(<Login />, { path: '/login' });

    submitCredentials();

    expect(await screen.findByText('Pantalla: inicio')).toBeTruthy();
    expect(signIn).toHaveBeenCalledWith({ username: 'ana@correo.com', password: 'Rojo4Verde' });
    expect(confirmSignIn).not.toHaveBeenCalled();
    expect(rememberDevice).not.toHaveBeenCalled();
  });

  it('pide el código de la app, marca el código incorrecto y recuerda el dispositivo si el usuario acepta', async () => {
    vi.mocked(signIn).mockResolvedValue({
      isSignedIn: false,
      nextStep: { signInStep: 'CONFIRM_SIGN_IN_WITH_TOTP_CODE' },
    });
    vi.mocked(confirmSignIn)
      .mockRejectedValueOnce(cognitoError('CodeMismatchException'))
      .mockResolvedValueOnce({ isSignedIn: true, nextStep: { signInStep: 'DONE' } });
    vi.mocked(rememberDevice).mockResolvedValue(undefined);
    renderRoute(<Login />, { path: '/login' });

    submitCredentials();
    expect(await screen.findByText('Verificación en dos pasos')).toBeTruthy();

    submitCode('111111');
    expect(await screen.findByText('El código no es correcto. Revísalo e inténtalo de nuevo.')).toBeTruthy();

    submitCode('123456');
    expect(await screen.findByText('¿Recordar este dispositivo?')).toBeTruthy();
    expect(confirmSignIn).toHaveBeenLastCalledWith({ challengeResponse: '123456' });
    // El perfil todavía no se pidió: primero se contesta la pregunta.
    expect(fetch).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Sí, recordar este dispositivo' }));
    expect(await screen.findByText('Pantalla: inicio')).toBeTruthy();
    expect(rememberDevice).toHaveBeenCalledTimes(1);
  });

  it('no recuerda el dispositivo si el usuario elige "solo esta vez"', async () => {
    vi.mocked(signIn).mockResolvedValue({
      isSignedIn: false,
      nextStep: { signInStep: 'CONFIRM_SIGN_IN_WITH_TOTP_CODE' },
    });
    vi.mocked(confirmSignIn).mockResolvedValue({ isSignedIn: true, nextStep: { signInStep: 'DONE' } });
    renderRoute(<Login />, { path: '/login' });

    submitCredentials();
    await screen.findByLabelText('Código de verificación');
    submitCode('123456');
    fireEvent.click(await screen.findByRole('button', { name: 'No, solo esta vez' }));

    expect(await screen.findByText('Pantalla: inicio')).toBeTruthy();
    expect(rememberDevice).not.toHaveBeenCalled();
  });

  it('regresa al correo y contraseña si el reto del código ya venció', async () => {
    vi.mocked(signIn).mockResolvedValue({
      isSignedIn: false,
      nextStep: { signInStep: 'CONFIRM_SIGN_IN_WITH_TOTP_CODE' },
    });
    vi.mocked(confirmSignIn).mockRejectedValue(
      cognitoError('NotAuthorizedException', 'Invalid session for the user, session is expired.'),
    );
    renderRoute(<Login />, { path: '/login' });

    submitCredentials();
    await screen.findByLabelText('Código de verificación');
    submitCode('123456');

    expect(await screen.findByText('Pasó mucho tiempo. Vuelve a escribir tu correo y contraseña.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeTruthy();
    expect((screen.getByLabelText('Contraseña') as HTMLInputElement).value).toBe('');
  });
});
