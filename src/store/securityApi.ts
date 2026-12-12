import { authErrorMessage, authErrorName } from '../lib/auth/auth-errors';
import {
  confirmTotpSetup,
  disableTotp,
  forgetRememberedDevice,
  isTotpEnabled,
  listRememberedDevices,
  type RememberedDevice,
} from '../lib/auth/mfa';
import { api, type ApiQueryError } from './api';

/** Una llamada a Cognito con la forma de resultado de RTK Query y el error en español. */
async function fromCognito<T>(call: () => Promise<T>): Promise<{ data: T } | { error: ApiQueryError }> {
  try {
    return { data: await call() };
  } catch (error) {
    return { error: { status: 0, code: authErrorName(error) ?? 'unknown', message: authErrorMessage(error), fields: null } };
  }
}

/**
 * Seguridad de la cuenta, directo contra Cognito (no pasa por nuestro API). Usa RTK Query para
 * tener carga, error y recarga igual que el resto de las pantallas. La clave del TOTP nunca
 * entra aquí: vive solo en el estado del modal de alta.
 */
export const securityApi = api.injectEndpoints({
  endpoints: (build) => ({
    getTotpEnabled: build.query<boolean, void>({
      queryFn: () => fromCognito(isTotpEnabled),
      providesTags: ['Mfa'],
    }),
    confirmTotpSetup: build.mutation<null, string>({
      queryFn: (code) => fromCognito(async () => (await confirmTotpSetup(code), null)),
      invalidatesTags: ['Mfa'],
    }),
    disableTotp: build.mutation<null, void>({
      queryFn: () => fromCognito(async () => (await disableTotp(), null)),
      invalidatesTags: ['Mfa'],
    }),
    getRememberedDevices: build.query<RememberedDevice[], void>({
      queryFn: () => fromCognito(listRememberedDevices),
      providesTags: ['Devices'],
    }),
    forgetDevice: build.mutation<null, string>({
      queryFn: (id) => fromCognito(async () => (await forgetRememberedDevice(id), null)),
      invalidatesTags: ['Devices'],
    }),
  }),
});

export const {
  useGetTotpEnabledQuery,
  useConfirmTotpSetupMutation,
  useDisableTotpMutation,
  useGetRememberedDevicesQuery,
  useForgetDeviceMutation,
} = securityApi;
