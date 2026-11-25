import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

/**
 * Standardized TanStack React Query Hook for World Exchange Telemetry.
 * Queries /api/v2/exchanges/status with 30s auto-refetch and exponential backoff.
 */
export function useExchangeStatus() {
  const query = useQuery({
    queryKey: ['exchanges', 'status'],
    queryFn: () => apiClient.get('/api/v2/exchanges/status'),
    refetchInterval: 30000,
    retry: 3,
    retryDelay: (idx) => Math.min(1000 * 2 ** idx, 30000),
  });

  const exchangeData = query.data?.exchanges || query.data || null;

  return {
    data: query.data,
    exchangeData,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useExchangeStatus;
