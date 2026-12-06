import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

const EMPTY_OBJECT = {};
const EMPTY_ARRAY = [];

/**
 * Standardized TanStack React Query Hook for Titan Learning & Calibration Intelligence.
 * Queries /api/v2/intelligence/learning-summary with 60s staleTime and graceful fallback.
 *
 * @param {string} [token] - Bearer JWT token for cryptographic RBAC
 */
export function useLearningSummary(token) {
  const query = useQuery({
    queryKey: ['intelligence', 'learning-summary', token || 'anonymous'],
    queryFn: () => apiClient.get('/api/v2/intelligence/learning-summary', { token }),
    staleTime: 60000,
    refetchInterval: 60000,
    retry: 2,
    retryDelay: (idx) => Math.min(1000 * 2 ** idx, 30000),
  });

  const inception = useMemo(() => {
    return query.data?.inception && typeof query.data.inception === 'object'
      ? query.data.inception
      : EMPTY_OBJECT;
  }, [query.data]);

  const calibrator = useMemo(() => {
    return query.data?.calibrator && typeof query.data.calibrator === 'object'
      ? query.data.calibrator
      : EMPTY_OBJECT;
  }, [query.data]);

  const fleetClosed = useMemo(() => {
    return query.data?.fleet_closed && typeof query.data.fleet_closed === 'object'
      ? query.data.fleet_closed
      : EMPTY_OBJECT;
  }, [query.data]);

  const lessons = useMemo(() => {
    return Array.isArray(query.data?.lessons) ? query.data.lessons : EMPTY_ARRAY;
  }, [query.data]);

  return {
    data: query.data || null,
    status: query.data?.status || null,
    generatedAt: query.data?.generated_at || null,
    inception,
    calibrator,
    fleetClosed,
    lessons,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useLearningSummary;
