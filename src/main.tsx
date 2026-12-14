import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { Hub } from 'aws-amplify/utils';
import { configureAmplify } from './lib/auth/amplify';
import { onSessionEnded } from './lib/api-client';
import { store } from './store/store';
import { endSession, restoreSession } from './store/slices/authSlice';
import './index.css';
import { loadSavedLanguage } from './i18n';
import App from './App.tsx';

configureAmplify();

// Si el API rechaza el token aun renovado, o Amplify ya no puede renovarlo, se cierra la sesión.
onSessionEnded((message) => void store.dispatch(endSession(message)));
Hub.listen('auth', ({ payload }) => {
  if (payload.event === 'tokenRefresh_failure') {
    void store.dispatch(endSession('Tu sesión terminó. Vuelve a iniciar sesión.'));
  }
});

void store.dispatch(restoreSession());

// En Android se recupera el idioma elegido antes de pintar; en la web siempre es español.
void loadSavedLanguage().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </StrictMode>,
  );
});
