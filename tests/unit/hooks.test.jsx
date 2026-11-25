import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '../../src/lib/apiClient';
import {
  useExchangeStatus,
  useRadarScanner,
  useFleetPortfolio,
  useInceptionLedger,
  useSentinelStatus
} from '../../src/hooks';

// Helper to create an isolated QueryClient for each test
const createTestWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return {
    queryClient,
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    )
  };
};

describe('TanStack React Query Institutional Hooks (Unit)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // 1. useExchangeStatus Hook
  // =========================================================================
  describe('useExchangeStatus', () => {
    it('fetches exchange telemetry with queryKey ["exchanges", "status"] and maps exchangeData', async () => {
      const mockPayload = {
        exchanges: {
          ASX: { name: 'Australian Securities Exchange', is_open: true, session_phase: 'OPEN' },
          NYSE: { name: 'New York Stock Exchange', is_open: false, session_phase: 'CLOSED' }
        }
      };

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockPayload);
      const { wrapper, queryClient } = createTestWrapper();

      const { result } = renderHook(() => useExchangeStatus(), { wrapper });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(getSpy).toHaveBeenCalledWith('/api/v2/exchanges/status');
      expect(result.current.data).toEqual(mockPayload);
      expect(result.current.exchangeData).toEqual(mockPayload.exchanges);
      expect(result.current.exchangeData.ASX.is_open).toBe(true);

      // Verify Query Cache Key
      const cached = queryClient.getQueryData(['exchanges', 'status']);
      expect(cached).toEqual(mockPayload);
    });

    it('gracefully handles raw data if exchanges key is not wrapped', async () => {
      const mockRawPayload = {
        ASX: { name: 'ASX Direct', is_open: true }
      };

      vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockRawPayload);
      const { wrapper } = createTestWrapper();

      const { result } = renderHook(() => useExchangeStatus(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.exchangeData).toEqual(mockRawPayload);
    });
  });

  // =========================================================================
  // 2. useRadarScanner Hook
  // =========================================================================
  describe('useRadarScanner', () => {
    it('defaults to exchange "ASX" and queryKey ["scanner", "radar", "ASX"]', async () => {
      const mockRadar = {
        counts: { TIER_3: 2, OPPORTUNITY_B: 1 },
        tiers: {
          TIER_3: [{ ticker: 'FAU', price: 0.16 }],
          OPPORTUNITY_B: [{ ticker: 'BLG', price: 0.155 }]
        }
      };

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockRadar);
      const { wrapper, queryClient } = createTestWrapper();

      const { result } = renderHook(() => useRadarScanner(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(getSpy).toHaveBeenCalledWith('/api/v2/scanner/radar?exchange=ASX');
      expect(result.current.radarData).toEqual(mockRadar);
      expect(result.current.counts).toEqual(mockRadar.counts);
      expect(result.current.tiers).toEqual(mockRadar.tiers);

      // Verify Query Cache Key
      const cached = queryClient.getQueryData(['scanner', 'radar', 'ASX']);
      expect(cached).toEqual(mockRadar);
    });

    it('queries custom exchange when specified (e.g. NYSE)', async () => {
      const mockRadarNYSE = {
        counts: { TIER_1: 3 },
        tiers: { TIER_1: [{ ticker: 'NVDA', price: 138.25 }] }
      };

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockRadarNYSE);
      const { wrapper, queryClient } = createTestWrapper();

      const { result } = renderHook(() => useRadarScanner('NYSE'), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(getSpy).toHaveBeenCalledWith('/api/v2/scanner/radar?exchange=NYSE');
      expect(queryClient.getQueryData(['scanner', 'radar', 'NYSE'])).toEqual(mockRadarNYSE);
    });
  });

  // =========================================================================
  // 3. useFleetPortfolio Hook
  // =========================================================================
  describe('useFleetPortfolio', () => {
    it('queries /api/v2/portfolio/fleet with bearer token and maps workbooks/holdings', async () => {
      const mockFleet = {
        workbooks: [
          { id: 'wb-1', name: 'Alpha Workbook', equity: 25000 }
        ],
        holdings: [
          { ticker: 'FAU', units: 50000, marketValue: 8000 }
        ],
        access_tier: 'SUPERADMIN_FLEET'
      };

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockFleet);
      const { wrapper, queryClient } = createTestWrapper();

      const testToken = 'jwt-token-alpha';
      const { result } = renderHook(() => useFleetPortfolio(testToken), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(getSpy).toHaveBeenCalledWith('/api/v2/portfolio/fleet', { token: testToken });
      expect(result.current.workbooks).toEqual(mockFleet.workbooks);
      expect(result.current.holdings).toEqual(mockFleet.holdings);
      expect(result.current.accessTier).toBe('SUPERADMIN_FLEET');

      const cached = queryClient.getQueryData(['portfolio', 'fleet', testToken]);
      expect(cached).toEqual(mockFleet);
    });

    it('uses "anonymous" in queryKey when token is omitted', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ workbooks: [], holdings: [] });
      const { wrapper, queryClient } = createTestWrapper();

      const { result } = renderHook(() => useFleetPortfolio(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(queryClient.getQueryData(['portfolio', 'fleet', 'anonymous'])).toBeDefined();
    });
  });

  // =========================================================================
  // 4. useInceptionLedger Hook
  // =========================================================================
  describe('useInceptionLedger', () => {
    it('queries /api/v2/portfolio/inception with workbook param and parses records from data.records', async () => {
      const mockInception = {
        records: [
          { ticker: 'WA1', first_price: 3.50, peak_price_since_inception: 18.20 }
        ]
      };

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockInception);
      const { wrapper, queryClient } = createTestWrapper();

      const { result } = renderHook(() => useInceptionLedger('jwt-token-beta', 'pennymines-workbook'), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(getSpy).toHaveBeenCalledWith(
        '/api/v2/portfolio/inception?workbook=pennymines-workbook',
        { token: 'jwt-token-beta' }
      );
      expect(result.current.records).toEqual(mockInception.records);

      const cached = queryClient.getQueryData(['portfolio', 'inception', 'pennymines-workbook', 'jwt-token-beta']);
      expect(cached).toEqual(mockInception);
    });

    it('parses records correctly when payload is a raw array or data.signals', async () => {
      const mockRawArray = [{ ticker: 'NST', first_price: 10.75 }];
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockRawArray);
      const { wrapper } = createTestWrapper();

      const { result } = renderHook(() => useInceptionLedger(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.records).toEqual(mockRawArray);
    });
  });

  // =========================================================================
  // 5. useSentinelStatus Hook
  // =========================================================================
  describe('useSentinelStatus', () => {
    it('queries /api/v2/sentinel/status with queryKey ["sentinel", "status"] and computes ONLINE_ACTIVE', async () => {
      const mockSentinel = {
        is_running: true,
        daemon_version: 'v2.4.1',
        last_heartbeat: '2026-11-25T01:00:00Z',
        events: [
          { id: 'evt-1', event: 'HEARTBEAT' }
        ]
      };

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockSentinel);
      const { wrapper, queryClient } = createTestWrapper();

      const { result } = renderHook(() => useSentinelStatus(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(getSpy).toHaveBeenCalledWith('/api/v2/sentinel/status');
      expect(result.current.data).toEqual(mockSentinel);
      expect(result.current.status).toBe('ONLINE_ACTIVE');
      expect(result.current.events).toEqual(mockSentinel.events);

      const cached = queryClient.getQueryData(['sentinel', 'status']);
      expect(cached).toEqual(mockSentinel);
    });

    it('falls back to OFFLINE when data is empty or daemon is not running', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ is_running: false });
      const { wrapper } = createTestWrapper();

      const { result } = renderHook(() => useSentinelStatus(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.status).toBe('OFFLINE');
    });
  });
});
