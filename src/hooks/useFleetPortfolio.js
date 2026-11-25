import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

const EMPTY_ARRAY = [];

/**
 * Standardized TanStack React Query Hook for Fleet Portfolio & Workbooks.
 * Queries /api/v2/portfolio/fleet with 30s auto-refetch and exponential backoff.
 *
 * @param {string} [token] - Bearer JWT token for cryptographic RBAC
 */
export function useFleetPortfolio(token) {
  const query = useQuery({
    queryKey: ['portfolio', 'fleet', token || 'anonymous'],
    queryFn: () => apiClient.get('/api/v2/portfolio/fleet', { token }),
    refetchInterval: 30000,
    retry: 3,
    retryDelay: (idx) => Math.min(1000 * 2 ** idx, 30000),
  });

  const workbooks = useMemo(() => {
    return Array.isArray(query.data?.workbooks) ? query.data.workbooks : EMPTY_ARRAY;
  }, [query.data]);

  const holdings = useMemo(() => {
    return Array.isArray(query.data?.holdings) ? query.data.holdings : EMPTY_ARRAY;
  }, [query.data]);

  const accessTier = query.data?.access_tier || query.data?.accessTier || null;

  return {
    data: query.data,
    workbooks,
    holdings,
    accessTier,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useFleetPortfolio;
