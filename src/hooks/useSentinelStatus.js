import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

const EMPTY_ARRAY = [];

/**
 * Standardized TanStack React Query Hook for Autonomous Cloud Sentinel Daemon.
 * Queries /api/v2/sentinel/status with 30s auto-refetch and exponential backoff.
 */
export function useSentinelStatus() {
  const query = useQuery({
    queryKey: ['sentinel', 'status'],
    queryFn: () => apiClient.get('/api/v2/sentinel/status'),
    refetchInterval: 30000,
    retry: 3,
    retryDelay: (idx) => Math.min(1000 * 2 ** idx, 30000),
  });

  const status = useMemo(() => {
    if (query.data?.status) return query.data.status;
    if (query.data?.is_running === true) return 'ONLINE_ACTIVE';
    if (query.data?.is_running === false) return 'OFFLINE';
    if (query.data) return 'ONLINE_ACTIVE';
    return 'OFFLINE';
  }, [query.data]);

  const events = useMemo(() => {
    return Array.isArray(query.data?.events) ? query.data.events : EMPTY_ARRAY;
  }, [query.data]);

  return {
    data: query.data,
    status,
    events,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useSentinelStatus;
