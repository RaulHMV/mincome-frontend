import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { loadProfile, type AuthUser } from '../store/slices/authSlice';
import { makeStore } from '../store/store';
import Landing from './Landing';

export const TEST_USER: AuthUser = {
  id: 'u1',
  name: 'Ana Ruiz',
  email: 'ana@correo.com',
  initials: 'AR',
  currency: 'MXN',
  timeZone: 'America/Mexico_City',
  plan: 'premium',
  termsVersion: '2026-11',
  aiUsage: null,
};

interface RenderOptions {
  path: string;
  /** Si hay usuario con sesión desde el inicio. */
  signedIn?: boolean;
}

/** Monta `ui` en `path` con Redux y el router; "/" y "/login" muestran a dónde se navegó. */
export function renderRoute(ui: ReactElement, { path, signedIn = false }: RenderOptions) {
  const store = makeStore();
  if (signedIn) store.dispatch(loadProfile.fulfilled(TEST_USER, 'test'));
  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={path} element={ui} />
          {path !== '/' && <Route path="/" element={<Landing name="inicio" />} />}
          {path !== '/login' && <Route path="/login" element={<Landing name="login" />} />}
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...view };
}

/** Un error como los que lanza Amplify: `name` es el tipo de excepción de Cognito. */
export function cognitoError(name: string, message = name): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}
