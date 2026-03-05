import { useState } from 'react';
import { identifyContact } from '../services/api';
import { IdentifyRequest, ConsolidatedContact } from '../types';

interface UseIdentifyState {
  loading: boolean;
  error: string | null;
  result: ConsolidatedContact | null;
}

export function useIdentify() {
  const [state, setState] = useState<UseIdentifyState>({
    loading: false,
    error: null,
    result: null,
  });

  const identify = async (data: IdentifyRequest) => {
    setState({ loading: true, error: null, result: null });
    try {
      const response = await identifyContact(data);
      setState({ loading: false, error: null, result: response.contact });
      return response.contact;
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to connect to the server. Make sure the backend is running.';
      setState({ loading: false, error: message, result: null });
      return null;
    }
  };

  const reset = () => setState({ loading: false, error: null, result: null });

  return { ...state, identify, reset };
}
