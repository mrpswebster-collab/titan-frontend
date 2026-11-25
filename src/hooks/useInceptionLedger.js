import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

const EMPTY_ARRAY = [];

/**
 * Standardized TanStack React Query Hook for Immutable Signal Inception Ledger.
 * Queries /api/v2/portfolio/inception?workbook=... with 30s auto-refetch and exponential backoff.
 *
 * @param {string} [token] - Bearer JWT token for cryptographic RBAC
 * @param {string} [workbook='all'] - Filter by specific workbook ID or 'all'
 */
export function useInceptionLedger(token, workbook) {
  const wb = workbook || 'all';

  const query = useQuery({
    queryKey: ['portfolio', 'inception', wb, token || 'anonymous'],
    queryFn: () => apiClient.get(`/api/v2/portfolio/inception?workbook=${encodeURIComponent(wb)}`, { token }),
    refetchInterval: 30000,
    retry: 3,
    retryDelay: (idx) => Math.min(1000 * 2 ** idx, 30000),
  });

  const records = useMemo(() => {
    if (!query.data) return EMPTY_ARRAY;
    if (Array.isArray(query.data)) return query.data;
    if (Array.isArray(query.data.signals)) return query.data.signals;
    if (Array.isArray(query.data.inception)) return query.data.inception;
    if (Array.isArray(query.data.records)) return query.data.records;
    return EMPTY_ARRAY;
  }, [query.data]);

  return {
    data: query.data,
    records,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useInceptionLedger;
