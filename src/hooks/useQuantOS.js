import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

/**
 * V158 Quant OS Control Plane & Copilot Dispatch React Query Hooks.
 * All endpoints strictly obey Rule 19 (per-tenant sheet_id isolation),
 * Rule 26 (<= 25 bounded payloads), and Rule 27/78 (Zero-Fake-Data).
 */

export function useQuantOSOverview(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'overview', sid],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/overview', {
        params: { sheet_id: sid },
        token,
      }),
    enabled,
    staleTime: 30000,
    retry: 1,
  });
}

export function useProtections(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'protections', sid],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/protections', {
        params: { sheet_id: sid },
        token,
      }),
    enabled,
    staleTime: 20000,
    retry: 1,
  });
}

export function useUpdateProtectionConfig(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/protections/config', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'protections', sid] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'overview', sid] });
    },
  });
}

export function useToggleTickerLock(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/protections/lock', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'protections', sid] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'overview', sid] });
    },
  });
}

export function useHRPPreview(options = {}) {
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/portfolio/hrp-preview', payload, { token }),
  });
}

export function useCrossSectionalAlpha(
  macroRegime = 'RISK_ON',
  diThreshold = 2.5,
  options = {}
) {
  const regime = String(macroRegime || 'RISK_ON').trim().toUpperCase();
  const threshold = Number(diThreshold) > 0 ? Number(diThreshold) : 2.5;
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'alpha', 'cross-sectional', regime, threshold],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/alpha/cross-sectional', {
        params: {
          macro_regime: regime,
          di_threshold: threshold,
        },
        token,
      }),
    enabled,
    staleTime: 30000,
    retry: 1,
  });
}

export function useReflections(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, limit = 25, enabled = true } = options;
  const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 25);

  return useQuery({
    queryKey: ['quant-os', 'reflections', sid, safeLimit],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/memory/reflections', {
        params: { sheet_id: sid, limit: safeLimit },
        token,
      }),
    enabled,
    staleTime: 30000,
    retry: 1,
  });
}

export function useAddReflection(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/memory/reflections', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'reflections'] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'overview', sid] });
    },
  });
}

export function useParityReplay(options = {}) {
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/replay/run', payload, { token }),
  });
}

export function useExecutionOrders(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, limit = 25, enabled = true } = options;
  const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 25);

  return useQuery({
    queryKey: ['quant-os', 'execution', 'orders', sid, safeLimit],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/execution/orders', {
        params: { sheet_id: sid, limit: safeLimit },
        token,
      }),
    enabled,
    staleTime: 15000,
    retry: 1,
  });
}

export function useReconcileVenue(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/execution/reconcile', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'execution', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'overview', sid] });
    },
  });
}

export function useAdapterConfig(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'execution', 'adapter', sid],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/execution/adapter', {
        params: { sheet_id: sid },
        token,
      }),
    enabled,
    staleTime: 30000,
    retry: 1,
  });
}

export function useUpdateAdapterConfig(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/execution/adapter', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'execution', 'adapter', sid] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'overview', sid] });
    },
  });
}

export function useOppBPreview(options = {}) {
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/execution/opp-b-preview', payload, { token }),
  });
}

export function useCopilotDispatch(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/copilot/dispatch', payload, { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quant-os'] });
    },
  });
}

export function useCryptoQuotes(
  symbols = 'BTC/USDT,ETH/USDT,SOL/USDT,XRP/USDT,DOGE/USDT,ADA/USDT',
  options = {}
) {
  const cleanSymbols = String(
    symbols || 'BTC/USDT,ETH/USDT,SOL/USDT,XRP/USDT,DOGE/USDT,ADA/USDT'
  ).trim();
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'crypto', 'quotes', cleanSymbols],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/crypto/quotes', {
        params: { symbols: cleanSymbols },
        token,
      }),
    enabled,
    staleTime: 30000,
    retry: 1,
  });
}

export function usePlaceCryptoPaperOrder(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/crypto/paper-order', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os-orders'] });
      queryClient.invalidateQueries({ queryKey: ['quant-os-overview'] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'execution', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'overview', sid] });
    },
  });
}

export function useCryptoAutoStatus(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'crypto', 'auto', sid],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/crypto/auto/status', {
        params: { sheet_id: sid },
        token,
      }),
    enabled,
    staleTime: 15000,
    refetchInterval: 30000,
    retry: 1,
  });
}

export function useUpdateCryptoAutoConfig(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/crypto/auto/config', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'crypto', 'auto', sid] });
    },
  });
}

export function useRunCryptoAutoCycle(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/crypto/auto/run-cycle', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'crypto', 'auto', sid] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'execution', 'orders'] });
    },
  });
}

export function useResetCryptoAutoAccount(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/crypto/auto/reset', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'crypto', 'auto', sid] });
    },
  });
}

// ---------------------------------------------------------------------------
// IG MARKETS AUSTRALIA (ASIC) — AUD CFD PAPER DESK HOOKS (ZERO REAL MONEY)
// ---------------------------------------------------------------------------
export function useCfdQuotes(category = 'ALL', options = {}) {
  const cat = String(category || 'ALL').toUpperCase().trim() || 'ALL';
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'cfd', 'quotes', cat],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/cfd/quotes', {
        params: { category: cat },
        token,
      }),
    enabled,
    staleTime: 25000,
    refetchInterval: 30000,
    retry: 1,
  });
}

export function useCfdStatus(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'cfd', 'status', sid],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/cfd/status', {
        params: { sheet_id: sid },
        token,
      }),
    enabled,
    staleTime: 15000,
    refetchInterval: 30000,
    retry: 1,
  });
}

export function usePlaceCfdPaperOrder(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/cfd/paper-order', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'status', sid] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'quotes'] });
    },
  });
}

export function useCloseCfdPosition(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/cfd/close-position', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'status', sid] });
    },
  });
}

export function useResetCfdAccount(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/cfd/reset', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'status', sid] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'auto', sid] });
    },
  });
}

export function useCfdAutoStatus(sheetId = 'GLOBAL', options = {}) {
  const sid = String(sheetId || 'GLOBAL').trim() || 'GLOBAL';
  const { token, enabled = true } = options;

  return useQuery({
    queryKey: ['quant-os', 'cfd', 'auto', sid],
    queryFn: () =>
      apiClient.get('/api/v2/quant-os/cfd/auto/status', {
        params: { sheet_id: sid },
        token,
      }),
    enabled,
    staleTime: 15000,
    refetchInterval: 30000,
    retry: 1,
  });
}

export function useUpdateCfdAutoConfig(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/cfd/auto/config', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'auto', sid] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'status', sid] });
    },
  });
}

export function useRunCfdAutoCycle(options = {}) {
  const queryClient = useQueryClient();
  const { token } = options;

  return useMutation({
    mutationFn: (payload) =>
      apiClient.post('/api/v2/quant-os/cfd/auto/run-cycle', payload, { token }),
    onSuccess: (_data, variables) => {
      const sid = String(variables?.sheet_id || 'GLOBAL').trim() || 'GLOBAL';
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'auto', sid] });
      queryClient.invalidateQueries({ queryKey: ['quant-os', 'cfd', 'status', sid] });
    },
  });
}




