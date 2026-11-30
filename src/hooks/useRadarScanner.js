import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

/**
 * Standardized TanStack React Query Hook for Radar Market Scanner.
 * Queries /api/v2/scanner/radar?exchange=... with 15s auto-refetch and exponential backoff.
 *
 * @param {string} [exchange='ASX'] - Exchange code (ASX, NYSE, LSE, TSX)
 */
export function useRadarScanner(exchange) {
  const activeExchange = exchange || 'ASX';

  const query = useQuery({
    queryKey: ['scanner', 'radar', activeExchange],
    queryFn: () => apiClient.get(`/api/v2/scanner/radar?exchange=${encodeURIComponent(activeExchange)}`),
    refetchInterval: 15000,
    retry: 3,
    retryDelay: (idx) => Math.min(1000 * 2 ** idx, 30000),
  });

  const radarData = query.data || null;
  const counts = query.data?.counts || null;
  const tiers = query.data?.tiers || null;

  return {
    data: query.data,
    radarData,
    counts,
    tiers,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    dataUpdatedAt: query.dataUpdatedAt,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useRadarScanner;
