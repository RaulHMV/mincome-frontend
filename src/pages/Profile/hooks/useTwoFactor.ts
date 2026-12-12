import { useState } from 'react';
import { authErrorMessage } from '../../../lib/auth/auth-errors';
import { startTotpSetup, type TotpSetup } from '../../../lib/auth/mfa';
import { confirmationCodeSchema } from '../../../schemas/auth.schema';
import { apiErrorMessage } from '../../../store/api';
import {
  useConfirmTotpSetupMutation,
  useDisableTotpMutation,
  useGetTotpEnabledQuery,
} from '../../../store/securityApi';

export type TwoFactorStatus = 'loading' | 'error' | 'enabled' | 'disabled';

/** Verificación en dos pasos con app de autenticación: estado, alta con QR y baja. */
export function useTwoFactor(accountEmail: string) {
  const statusQuery = useGetTotpEnabledQuery();
  const [confirmSetupMutation, { isLoading: isVerifying }] = useConfirmTotpSetupMutation();
  const [disableMutation, { isLoading: isDisabling }] = useDisableTotpMutation();

  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isConfirmingDisable, setIsConfirmingDisable] = useState(false);
  // Alta: la clave solo vive en este estado mientras el modal está abierto.
  const [setup, setSetup] = useState<TotpSetup | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  // Al reintentar tras un error, se muestra "cargando" en vez del error viejo.
  const status: TwoFactorStatus =
    statusQuery.isLoading || (statusQuery.isFetching && statusQuery.isError)
      ? 'loading'
      : statusQuery.isError
        ? 'error'
        : statusQuery.data
          ? 'enabled'
          : 'disabled';

  const startSetup = async () => {
    setActionError(null);
    setNotice(null);
    setIsStarting(true);
    try {
      setSetup(await startTotpSetup(accountEmail));
      setCode('');
      setCodeError(null);
    } catch (error) {
      setActionError(authErrorMessage(error));
    } finally {
      setIsStarting(false);
    }
  };

  const cancelSetup = () => {
    setSetup(null);
    setCode('');
    setCodeError(null);
  };

  const confirmSetup = async () => {
    const parsed = confirmationCodeSchema.safeParse(code);
    if (!parsed.success) {
      setCodeError(parsed.error.issues[0]?.message ?? 'El código tiene 6 dígitos');
      return;
    }
    setCodeError(null);
    const result = await confirmSetupMutation(parsed.data);
    if ('error' in result) {
      setCodeError(apiErrorMessage(result.error));
      setCode('');
      return;
    }
    cancelSetup();
    setNotice('Listo: a partir de ahora te pediremos el código de tu app al iniciar sesión.');
  };

  const disable = async () => {
    setActionError(null);
    setNotice(null);
    const result = await disableMutation();
    setIsConfirmingDisable(false);
    if ('error' in result) {
      setActionError(apiErrorMessage(result.error));
      return;
    }
    setNotice('Desactivaste la verificación en dos pasos. Solo te pediremos tu contraseña.');
  };

  return {
    status,
    loadError: statusQuery.error ? apiErrorMessage(statusQuery.error) : null,
    notice,
    actionError,
    isStarting,
    isDisabling,
    isConfirmingDisable,
    setup,
    code,
    codeError,
    isVerifying,
    reload: () => void statusQuery.refetch(),
    startSetup: () => void startSetup(),
    cancelSetup,
    setCode: (value: string) => {
      setCode(value.replace(/\D/g, '').slice(0, 6));
      setCodeError(null);
    },
    confirmSetup: () => void confirmSetup(),
    askDisable: () => setIsConfirmingDisable(true),
    cancelDisable: () => setIsConfirmingDisable(false),
    disable: () => void disable(),
  };
}
