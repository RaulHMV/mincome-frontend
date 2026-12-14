import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import SessionLoader from './components/auth/SessionLoader';
import TermsUpdate from './components/auth/TermsUpdate';
import NativeBackButton from './components/common/NativeBackButton';
import MainLayout from './components/layout/MainLayout';
import Apartados from './pages/Apartados/Apartados';
import Calendario from './pages/Calendario/Calendario';
import ConfirmAccount from './pages/ConfirmAccount/ConfirmAccount';
import Configuracion from './pages/Configuracion/Configuracion';
import Dashboard from './pages/Dashboard/Dashboard';
import Historial from './pages/Historial/Historial';
import Login from './pages/Login/Login';
import Movimientos from './pages/Movimientos/Movimientos';
import NuevaOperacion from './pages/Movimientos/NuevaOperacion';
import Register from './pages/Register/Register';
import Tarjetas from './pages/Tarjetas/Tarjetas';
import { isAndroidApp } from './lib/platform';
import { TERMS_VERSION } from './lib/auth/terms';
import { useAppSelector } from './store/hooks';
import { selectAuthStatus, selectCurrentUser } from './store/slices/authSlice';

function ProtectedRoute() {
  const status = useAppSelector(selectAuthStatus);
  const user = useAppSelector(selectCurrentUser);
  if (status === 'checking') return <SessionLoader />;
  if (status !== 'authenticated' || !user) return <Navigate to="/login" replace />;
  if (user.termsVersion !== TERMS_VERSION) return <TermsUpdate />;
  return <MainLayout />;
}

function PublicAuthRoute({ children }: { children: ReactNode }) {
  const status = useAppSelector(selectAuthStatus);
  if (status === 'checking') return <SessionLoader />;
  return status === 'authenticated' ? <Navigate to="/" replace /> : <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <NativeBackButton />
      <Routes>
        <Route
          path="/login"
          element={
            <PublicAuthRoute>
              <Login />
            </PublicAuthRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicAuthRoute>
              <Register />
            </PublicAuthRoute>
          }
        />
        <Route
          path="/confirm-account"
          element={
            <PublicAuthRoute>
              <ConfirmAccount />
            </PublicAuthRoute>
          }
        />
        <Route element={<ProtectedRoute />}>
          <Route index element={<Dashboard />} />
          <Route path="movimientos" element={<Movimientos />} />
          <Route path="movimientos/nuevo" element={<NuevaOperacion />} />
          <Route path="movimientos/nueva-operacion" element={<NuevaOperacion />} />
          <Route path="apartados" element={<Apartados />} />
          <Route path="tarjetas" element={<Tarjetas />} />
          <Route path="calendario" element={<Calendario />} />
          <Route path="historial" element={<Historial />} />
          {isAndroidApp() && <Route path="configuracion" element={<Configuracion />} />}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
