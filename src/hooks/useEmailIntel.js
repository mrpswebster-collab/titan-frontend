import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

const EMPTY_ARRAY = [];

/**
 * Standardized TanStack React Query Hook for V157.13 Autonomous Email Intelligence.
 * Reads RAM-only /api/v2/intel/recent and /api/v2/intel/final-reports (Rule 42/71 & Rule 27/78).
 * Manual refresh friendly with 60s staleTime and zero fake fallback records.
 *
 * @param {string} [token] - Bearer JWT token for cryptographic RBAC
 * @param {number} [limit=20] - Maximum items to return (bounded <= 50)
 */
export function useEmailIntel(token, limit = 20) {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);

  const recentQuery = useQuery({
    queryKey: ['intel', 'recent', token || 'anonymous', safeLimit],
    queryFn: () => apiClient.get(`/api/v2/intel/recent?limit=${safeLimit}`, { token }),
    enabled: Boolean(token),
    staleTime: 60000,
    retry: 1,
  });

  const reportsQuery = useQuery({
    queryKey: ['intel', 'final-reports', token || 'anonymous', safeLimit],
    queryFn: () => apiClient.get(`/api/v2/intel/final-reports?limit=${safeLimit}`, { token }),
    enabled: Boolean(token),
    staleTime: 60000,
    retry: 1,
  });

  const events = useMemo(() => {
    return Array.isArray(recentQuery.data?.events) ? recentQuery.data.events : EMPTY_ARRAY;
  }, [recentQuery.data]);

  const finalReports = useMemo(() => {
    return Array.isArray(reportsQuery.data?.final_reports) ? reportsQuery.data.final_reports : EMPTY_ARRAY;
  }, [reportsQuery.data]);

  const isLive = Boolean(
    recentQuery.data?.status === 'ok' || reportsQuery.data?.status === 'ok'
  );

  const refetchAll = async () => {
    await Promise.all([recentQuery.refetch(), reportsQuery.refetch()]);
  };

  return {
    events,
    finalReports,
    eventsCount: events.length,
    finalReportsCount: finalReports.length,
    isLive,
    source: recentQuery.data?.source || reportsQuery.data?.source || (isLive ? 'LIVE_RENDER_RAM' : 'STANDBY'),
    isLoading: recentQuery.isLoading || reportsQuery.isLoading,
    isFetching: recentQuery.isFetching || reportsQuery.isFetching,
    error: recentQuery.error || reportsQuery.error || null,
    refetch: refetchAll,
  };
}

export default useEmailIntel;
