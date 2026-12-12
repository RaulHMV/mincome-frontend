import { useState } from 'react';
import { apiErrorMessage } from '../../../store/api';
import { useForgetDeviceMutation, useGetRememberedDevicesQuery } from '../../../store/securityApi';

/** Los dispositivos recordados de la cuenta (`fetchDevices`) y "Olvidar" (`forgetDevice`). */
export function useRememberedDevices() {
  const query = useGetRememberedDevicesQuery();
  const [forgetMutation] = useForgetDeviceMutation();
  const [forgettingId, setForgettingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const forget = async (id: string) => {
    setForgettingId(id);
    setActionError(null);
    const result = await forgetMutation(id);
    setForgettingId(null);
    if ('error' in result) setActionError(apiErrorMessage(result.error));
  };

  return {
    devices: query.data ?? [],
    isLoading: query.isLoading || (query.isFetching && query.isError),
    loadError: query.error && !query.isFetching ? apiErrorMessage(query.error) : null,
    forgettingId,
    actionError,
    reload: () => void query.refetch(),
    forget: (id: string) => void forget(id),
  };
}
