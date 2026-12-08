import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

/**
 * V159 AU / US Capital Gains Tax (CGT) & Tax-Lot Engine Hooks.
 * Strictly obeys Rule 15/19 (per-tenant sheet_id isolation), Rule 26 (<= 25 lots),
 * and Rule 27/78 (Zero-Fake-Data).
 */

export function useTaxReport(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, enabled = true, asOfDate } = options;

  return useQuery({
    queryKey: ['tax-cgt', 'report', sid, asOfDate || 'today'],
    queryFn: () =>
      apiClient.get('/api/v2/tax/report', {
        params: {
          sheet_id: sid,
          ...(asOfDate ? { as_of_date: asOfDate } : {}),
        },
        token,
      }),
    enabled,
    staleTime: 20000,
    retry: 1,
  });
}

export function useSaveTaxProfile(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) => apiClient.post('/api/v2/tax/profile', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['tax-cgt', 'report', sid] });
      queryClient.invalidateQueries({ queryKey: ['tax-cgt', 'profile', sid] });
    },
  });
}

export function useAddTaxLot(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) => apiClient.post('/api/v2/tax/lots', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['tax-cgt', 'report', sid] });
    },
  });
}

export function useSyncTaxLots(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) => apiClient.post('/api/v2/tax/sync-lots', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['tax-cgt', 'report', sid] });
    },
  });
}

export function useSimulateCgtDisposal(options = {}) {
  const { token } = options;

  return useMutation({
    mutationFn: (payload) => apiClient.post('/api/v2/tax/simulate', payload, { token }),
  });
}
