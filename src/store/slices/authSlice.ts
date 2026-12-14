import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import { autoSignIn, signIn, signOut } from 'aws-amplify/auth';
import { z } from 'zod';
import i18n from '../../i18n';
import { ApiError, apiRequest } from '../../lib/api-client';
import { authErrorMessage, authErrorName } from '../../lib/auth/auth-errors';
import { getIdToken } from '../../lib/auth/session';
import { TERMS_VERSION } from '../../lib/auth/terms';
import { api } from '../api';
import type { RootState } from '../store';

/** `GET /me` del contrato; solo se validan los campos que usa el front. */
const meSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  currency: z.string(),
  timeZone: z.string(),
  termsVersion: z.string().nullable(),
  plan: z.object({ name: z.string() }),
  aiUsage: z
    .object({ period: z.string(), queriesUsed: z.number(), tokensUsed: z.number() })
    .nullish(),
});

/** Perfil del usuario con sesión (RNF3: sin contraseñas ni tokens en Redux). */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  currency: string;
  timeZone: string;
  /** El grupo de Cognito decide el plan: solo `premium` usa a Piggy. */
  plan: 'normal' | 'premium';
  termsVersion: string | null;
  aiUsage: { period: string; queriesUsed: number; tokensUsed: number } | null;
}

/** `checking` mientras se revisa si hay sesión guardada al abrir la app. */
export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** Aviso para la pantalla de login, como "Tu sesión terminó". */
  notice: string | null;
}

function deriveInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return 'US';
}

function toAuthUser(me: z.infer<typeof meSchema>): AuthUser {
  return {
    id: me.id,
    name: me.name,
    email: me.email,
    initials: deriveInitials(me.name),
    currency: me.currency,
    timeZone: me.timeZone,
    plan: me.plan.name === 'premium' ? 'premium' : 'normal',
    termsVersion: me.termsVersion,
    aiUsage: me.aiUsage ?? null,
  };
}

const profileLoadError = () => i18n.t('errors:auth.profileLoadFailed');

const profileErrorMessage = (error: unknown) => (error instanceof ApiError ? error.message : profileLoadError());

/** Trae el usuario real de la API. */
export const loadProfile = createAsyncThunk<AuthUser, void, { rejectValue: string }>(
  'auth/loadProfile',
  async (_, { rejectWithValue }) => {
    try {
      return toAuthUser(await apiRequest('/me', meSchema));
    } catch (error) {
      return rejectWithValue(profileErrorMessage(error));
    }
  },
);

/**
 * Al abrir la app: si Cognito tiene una sesión guardada, carga al usuario. Regresa el
 * mensaje para el login si no se pudo. Si el API no respondió, la sesión de Cognito se
 * conserva: el siguiente login la reemplaza.
 */
export const restoreSession = createAsyncThunk<string | null>('auth/restoreSession', async (_, { dispatch }) => {
  if (!(await getIdToken())) return null;
  const result = await dispatch(loadProfile());
  return loadProfile.rejected.match(result) ? (result.payload ?? profileLoadError()) : null;
});

/** Qué sigue después de mandar correo y contraseña. */
export type SignInOutcome = 'done' | 'confirmSignUp' | 'resetPassword';

export const signInWithPassword = createAsyncThunk<
  SignInOutcome,
  { email: string; password: string },
  { rejectValue: string }
>('auth/signIn', async ({ email, password }, { dispatch, rejectWithValue }) => {
  try {
    let result;
    try {
      result = await signIn({ username: email, password });
    } catch (error) {
      // Quedó una sesión de Cognito de antes (por ejemplo, si GET /me falló): se descarta.
      if (authErrorName(error) !== 'UserAlreadyAuthenticatedException') throw error;
      await signOut();
      result = await signIn({ username: email, password });
    }

    switch (result.nextStep.signInStep) {
      case 'DONE':
        break;
      case 'CONFIRM_SIGN_UP':
        return 'confirmSignUp';
      case 'RESET_PASSWORD':
        return 'resetPassword';
      default:
        await signOut().catch(() => undefined);
        return rejectWithValue(i18n.t('errors:auth.unsupportedStep'));
    }
  } catch (error) {
    return rejectWithValue(authErrorMessage(error));
  }

  const profile = await dispatch(loadProfile());
  if (loadProfile.rejected.match(profile)) {
    await signOut().catch(() => undefined);
    return rejectWithValue(profile.payload ?? profileLoadError());
  }
  return 'done';
});

/** Termina el inicio de sesión automático después de confirmar el correo con el código. */
export const completeAutoSignIn = createAsyncThunk<void, void, { rejectValue: string }>(
  'auth/autoSignIn',
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const { nextStep } = await autoSignIn();
      if (nextStep.signInStep !== 'DONE') return rejectWithValue(i18n.t('errors:auth.signInToContinue'));
    } catch (error) {
      return rejectWithValue(authErrorMessage(error));
    }
    const profile = await dispatch(loadProfile());
    if (loadProfile.rejected.match(profile)) {
      await signOut().catch(() => undefined);
      return rejectWithValue(profile.payload ?? profileLoadError());
    }
  },
);

/** Al cerrar sesión se borra lo que guardó RTK Query, para que el siguiente usuario no vea datos ajenos. */
export const signOutUser = createAsyncThunk('auth/signOut', async (_, { dispatch }) => {
  await signOut().catch(() => undefined);
  dispatch(api.util.resetApiState());
});

/** La sesión ya no sirve (ni renovando el token): se cierra y se avisa en el login. */
export const endSession = createAsyncThunk('auth/endSession', async (_message: string, { dispatch }) => {
  await signOut().catch(() => undefined);
  dispatch(api.util.resetApiState());
});

/** Acepta la versión vigente de los términos. */
export const acceptTerms = createAsyncThunk<AuthUser, void, { rejectValue: string }>(
  'auth/acceptTerms',
  async (_, { rejectWithValue }) => {
    try {
      const me = await apiRequest('/me', meSchema, {
        method: 'PATCH',
        body: JSON.stringify({ termsVersion: TERMS_VERSION }),
      });
      return toAuthUser(me);
    } catch (error) {
      return rejectWithValue(profileErrorMessage(error));
    }
  },
);

const initialState: AuthState = {
  status: 'checking',
  user: null,
  notice: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthNotice: (state) => {
      state.notice = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        if (state.status === 'checking') state.status = 'unauthenticated';
        if (action.payload) state.notice = action.payload;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.status = 'unauthenticated';
      })
      .addCase(loadProfile.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.user = action.payload;
        state.notice = null;
      })
      .addCase(loadProfile.rejected, (state) => {
        state.status = 'unauthenticated';
        state.user = null;
      })
      .addCase(acceptTerms.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(signOutUser.pending, (state) => {
        state.status = 'unauthenticated';
        state.user = null;
        state.notice = null;
      })
      .addCase(endSession.pending, (state, action) => {
        const wasSignedIn = state.status === 'authenticated';
        state.status = 'unauthenticated';
        state.user = null;
        if (wasSignedIn) state.notice = action.meta.arg;
      });
  },
});

export const { clearAuthNotice } = authSlice.actions;
export default authSlice.reducer;

/* ───────── Selectores memoizados ───────── */

const selectAuthState = (state: RootState) => state.auth;

export const selectAuthStatus = (state: RootState) => state.auth.status;

export const selectAuthNotice = (state: RootState) => state.auth.notice;

export const selectCurrentUser = createSelector([selectAuthState], (auth) => auth.user);

export const selectIsAuthenticated = createSelector(
  [selectAuthState],
  (auth) => auth.status === 'authenticated',
);

export const selectUserFirstName = (state: RootState) => {
  const first = state.auth.user?.name.trim().split(/\s+/)[0];
  return first || i18n.t('common:user.fallbackName');
};
