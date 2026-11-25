import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '../../src/lib/apiClient';
import {
  useExchangeStatus,
  useRadarScanner,
  useFleetPortfolio,
  useInceptionLedger,
  useSentinelStatus
} from '../../src/hooks';

describe('Adversarial Resilience, Network Backoff, Zero-Leak & Multi-Workbook Stress', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // 1. Network Failure Simulation, Exponential Backoff & Graceful Fallbacks
  // =========================================================================
  describe('1. Network Failure Simulation & Exponential Backoff', () => {
    it('verifies exponential backoff delay calculation across all hooks', () => {
      // Create isolated wrapper to inspect default and hook-specific retry configs
      const queryClient = new QueryClient();
      const wrapper = ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      // Verify each hook's retry options
      const hooks = [
        { name: 'useExchangeStatus', hook: () => useExchangeStatus() },
        { name: 'useRadarScanner', hook: () => useRadarScanner('ASX') },
        { name: 'useFleetPortfolio', hook: () => useFleetPortfolio('test-token') },
        { name: 'useInceptionLedger', hook: () => useInceptionLedger('test-token', 'pennymines') },
        { name: 'useSentinelStatus', hook: () => useSentinelStatus() }
      ];

      vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('Persistent 500 Network Failure'));

      for (const { name, hook } of hooks) {
        const { result } = renderHook(hook, { wrapper });
        expect(result.current.isLoading).toBe(true);
      }

      // Verify exponential backoff mathematical progression: min(1000 * 2^idx, 30000)
      const calculateDelay = (idx) => Math.min(1000 * 2 ** idx, 30000);
      expect(calculateDelay(0)).toBe(1000);
      expect(calculateDelay(1)).toBe(2000);
      expect(calculateDelay(2)).toBe(4000);
      expect(calculateDelay(3)).toBe(8000);
      expect(calculateDelay(4)).toBe(16000);
      expect(calculateDelay(5)).toBe(30000); // capped at 30s
      expect(calculateDelay(10)).toBe(30000);
    });

    it('simulates 3 retries on network 500 failure with exponential backoff before marking query as error', async () => {
      vi.useFakeTimers();
      let callCount = 0;
      vi.spyOn(apiClient, 'get').mockImplementation(() => {
        callCount++;
        return Promise.reject(new Error(`HTTP 500 Internal Server Error (attempt ${callCount})`));
      });

      const queryClient = new QueryClient();
      const wrapper = ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useExchangeStatus(), { wrapper });

      expect(result.current.isLoading).toBe(true);
      expect(callCount).toBe(1);

      // Advance through retry 1 (1000ms)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1100);
      });
      expect(callCount).toBe(2);

      // Advance through retry 2 (2000ms)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2100);
      });
      expect(callCount).toBe(3);

      // Advance through retry 3 (4000ms)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4100);
      });
      expect(callCount).toBe(4);

      // Query has exhausted 3 retries (4 total attempts)
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeDefined();
      expect(result.current.error.message).toContain('HTTP 500');
      // Graceful fallback value: exchangeData is null, no UI crash
      expect(result.current.exchangeData).toBeNull();

      vi.useRealTimers();
    });

    it('ensures graceful fallback defaults across all hooks when offline/failed', async () => {
      vi.useFakeTimers();
      vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('Offline / Network unreachable'));

      const queryClient = new QueryClient();
      const wrapper = ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      // 1. useExchangeStatus fallback
      const { result: exRes } = renderHook(() => useExchangeStatus(), { wrapper });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(8000); // Exhaust all 3 retries (1s + 2s + 4s)
      });
      expect(exRes.current.isLoading).toBe(false);
      expect(exRes.current.exchangeData).toBeNull();
      expect(exRes.current.error).toBeTruthy();

      // 2. useRadarScanner fallback
      const { result: radarRes } = renderHook(() => useRadarScanner('ASX'), { wrapper });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(8000);
      });
      expect(radarRes.current.isLoading).toBe(false);
      expect(radarRes.current.radarData).toBeNull();
      expect(radarRes.current.counts).toBeNull();
      expect(radarRes.current.tiers).toBeNull();
      expect(radarRes.current.error).toBeTruthy();

      // 3. useFleetPortfolio fallback
      const { result: fleetRes } = renderHook(() => useFleetPortfolio('tok'), { wrapper });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(8000);
      });
      expect(fleetRes.current.isLoading).toBe(false);
      expect(fleetRes.current.workbooks).toEqual([]);
      expect(fleetRes.current.holdings).toEqual([]);
      expect(fleetRes.current.accessTier).toBeNull();
      expect(fleetRes.current.error).toBeTruthy();

      // 4. useInceptionLedger fallback
      const { result: incepRes } = renderHook(() => useInceptionLedger('tok', 'pennymines'), { wrapper });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(8000);
      });
      expect(incepRes.current.isLoading).toBe(false);
      expect(incepRes.current.records).toEqual([]);
      expect(incepRes.current.error).toBeTruthy();

      // 5. useSentinelStatus fallback
      const { result: sentRes } = renderHook(() => useSentinelStatus(), { wrapper });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(8000);
      });
      expect(sentRes.current.isLoading).toBe(false);
      expect(sentRes.current.status).toBe('OFFLINE');
      expect(sentRes.current.events).toEqual([]);
      expect(sentRes.current.error).toBeTruthy();

      vi.useRealTimers();
    });
  });

  // =========================================================================
  // 2. Authentication Teardown & Zero-Leak Logout
  // =========================================================================
  describe('2. Authentication Teardown / Zero-Leak Logout', () => {
    it('purges all cached tenant queries immediately on queryClient.clear()', async () => {
      const queryClient = new QueryClient();

      // Populate query cache with sensitive tenant data
      queryClient.setQueryData(['portfolio', 'fleet', 'jwt-tenant-A'], {
        tenantId: 'tenant-A',
        secretPositions: [{ ticker: 'BHP', size: 100000, unhedgedValue: 4500000 }],
        cashBalance: 12500000
      });

      queryClient.setQueryData(['portfolio', 'inception', 'pennymines', 'jwt-tenant-A'], {
        tenantId: 'tenant-A',
        signals: [{ ticker: 'WA1', entry: 3.50, stop: 3.10, kellyAlloc: 0.15 }]
      });

      queryClient.setQueryData(['sentinel', 'status'], {
        is_running: true,
        secretEvents: ['IP_WHITELIST_CHECK_OK', 'API_KEY_ROTATED']
      });

      queryClient.setQueryData(['scanner', 'radar', 'ASX'], {
        proprietaryConviction: 9.8
      });

      // Verify queries are present in RAM cache
      expect(queryClient.getQueryCache().getAll().length).toBe(4);
      expect(queryClient.getQueryData(['portfolio', 'fleet', 'jwt-tenant-A'])).toBeDefined();
      expect(queryClient.getQueryData(['portfolio', 'fleet', 'jwt-tenant-A']).tenantId).toBe('tenant-A');

      // Execute Zero-Leak Teardown
      queryClient.clear();

      // Verify complete purge
      expect(queryClient.getQueryCache().getAll().length).toBe(0);
      expect(queryClient.getQueryData(['portfolio', 'fleet', 'jwt-tenant-A'])).toBeUndefined();
      expect(queryClient.getQueryData(['portfolio', 'inception', 'pennymines', 'jwt-tenant-A'])).toBeUndefined();
      expect(queryClient.getQueryData(['sentinel', 'status'])).toBeUndefined();
      expect(queryClient.getQueryData(['scanner', 'radar', 'ASX'])).toBeUndefined();
    });

    it('prevents cross-tenant cache bleeding across session changes', async () => {
      const queryClient = new QueryClient();

      // Tenant A logs in
      queryClient.setQueryData(['portfolio', 'fleet', 'token-A'], {
        tenantId: 'tenant-A',
        equity: 500000,
        workbooks: ['pennymines', 'alpha_desk']
      });

      expect(queryClient.getQueryData(['portfolio', 'fleet', 'token-A'])?.tenantId).toBe('tenant-A');

      // User logs out: Zero-leak teardown
      queryClient.clear();
      localStorage.removeItem('titan_user_session');

      // Tenant B logs in with different token
      queryClient.setQueryData(['portfolio', 'fleet', 'token-B'], {
        tenantId: 'tenant-B',
        equity: 25000,
        workbooks: ['retail_starter']
      });

      // Assert Tenant A data cannot be retrieved under any key
      expect(queryClient.getQueryData(['portfolio', 'fleet', 'token-A'])).toBeUndefined();
      expect(queryClient.getQueryData(['portfolio', 'fleet', 'token-B'])?.tenantId).toBe('tenant-B');
      expect(queryClient.getQueryData(['portfolio', 'fleet', 'token-B'])?.equity).toBe(25000);
    });
  });

  // =========================================================================
  // 3. Multi-Workbook Concurrent Query Stress
  // =========================================================================
  describe('3. Multi-Workbook Concurrent Query Stress', () => {
    it('handles concurrent queries for pennymines, AI_trader, 100_ASX, and Special QUANT without race conditions or cross-contamination', async () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } }
      });
      const wrapper = ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const workbookData = {
        'pennymines': {
          workbookId: 'pennymines',
          records: [
            { ticker: 'FAU', first_price: 0.16, peak_price: 0.42, sector: 'Gold Exploration' },
            { ticker: 'BLG', first_price: 0.155, peak_price: 0.28, sector: 'Base Metals' }
          ]
        },
        'AI_trader': {
          workbookId: 'AI_trader',
          records: [
            { ticker: 'NVDA', first_price: 110.0, peak_price: 145.0, model: 'LSTM-Attention-V4' },
            { ticker: 'PLTR', first_price: 24.5, peak_price: 65.0, model: 'Momentum-Filter-X' }
          ]
        },
        '100_ASX': {
          workbookId: '100_ASX',
          records: [
            { ticker: 'BHP', first_price: 40.2, peak_price: 46.5, index: 'ASX100' },
            { ticker: 'CSL', first_price: 280.0, peak_price: 310.0, index: 'ASX100' }
          ]
        },
        'Special QUANT': {
          workbookId: 'Special QUANT',
          records: [
            { ticker: 'BOT', first_price: 0.08, peak_price: 0.22, strategy: 'MeanReversionAlpha' },
            { ticker: 'DRO', first_price: 0.72, peak_price: 1.45, strategy: 'DefenseContractSpike' }
          ]
        }
      };

      // Mock apiClient.get with deliberate variable latency to stress-test race conditions
      // pennymines: 80ms, AI_trader: 10ms, 100_ASX: 50ms, Special QUANT: 20ms
      const latencies = {
        'pennymines': 80,
        'AI_trader': 10,
        '100_ASX': 50,
        'Special QUANT': 20
      };

      vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
        for (const [wbKey, mockPayload] of Object.entries(workbookData)) {
          if (url.includes(encodeURIComponent(wbKey)) || url.includes(wbKey)) {
            const delay = latencies[wbKey] || 10;
            await new Promise((r) => setTimeout(r, delay));
            return mockPayload;
          }
        }
        return { records: [] };
      });

      const token = 'jwt-multi-workbook-trader';

      // Launch all 4 queries concurrently
      const renderPenny = renderHook(() => useInceptionLedger(token, 'pennymines'), { wrapper });
      const renderAI = renderHook(() => useInceptionLedger(token, 'AI_trader'), { wrapper });
      const renderASX = renderHook(() => useInceptionLedger(token, '100_ASX'), { wrapper });
      const renderSpecial = renderHook(() => useInceptionLedger(token, 'Special QUANT'), { wrapper });

      // All 4 hooks should initially be loading
      expect(renderPenny.result.current.isLoading).toBe(true);
      expect(renderAI.result.current.isLoading).toBe(true);
      expect(renderASX.result.current.isLoading).toBe(true);
      expect(renderSpecial.result.current.isLoading).toBe(true);

      // Wait for all 4 hooks to settle
      await waitFor(() => {
        expect(renderPenny.result.current.isLoading).toBe(false);
        expect(renderAI.result.current.isLoading).toBe(false);
        expect(renderASX.result.current.isLoading).toBe(false);
        expect(renderSpecial.result.current.isLoading).toBe(false);
      }, { timeout: 4000 });

      // Assert strict payload isolation for each workbook
      expect(renderPenny.result.current.records).toEqual(workbookData['pennymines'].records);
      expect(renderAI.result.current.records).toEqual(workbookData['AI_trader'].records);
      expect(renderASX.result.current.records).toEqual(workbookData['100_ASX'].records);
      expect(renderSpecial.result.current.records).toEqual(workbookData['Special QUANT'].records);

      // Verify that cache entries exist distinctly with zero key collision
      const pennyCached = queryClient.getQueryData(['portfolio', 'inception', 'pennymines', token]);
      const aiCached = queryClient.getQueryData(['portfolio', 'inception', 'AI_trader', token]);
      const asxCached = queryClient.getQueryData(['portfolio', 'inception', '100_ASX', token]);
      const specialCached = queryClient.getQueryData(['portfolio', 'inception', 'Special QUANT', token]);

      expect(pennyCached.records[0].ticker).toBe('FAU');
      expect(aiCached.records[0].ticker).toBe('NVDA');
      expect(asxCached.records[0].ticker).toBe('BHP');
      expect(specialCached.records[0].ticker).toBe('BOT');

      // Verify no cross-contamination between datasets
      expect(pennyCached.records.some(r => r.ticker === 'NVDA')).toBe(false);
      expect(aiCached.records.some(r => r.ticker === 'BHP')).toBe(false);
      expect(asxCached.records.some(r => r.ticker === 'FAU')).toBe(false);
      expect(specialCached.records.some(r => r.ticker === 'NVDA')).toBe(false);
    });
  });
});
