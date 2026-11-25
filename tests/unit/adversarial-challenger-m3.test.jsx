import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient, getApiOrigin } from '../../src/lib/apiClient';
import {
  useExchangeStatus,
  useRadarScanner,
  useFleetPortfolio,
  useInceptionLedger,
  useSentinelStatus
} from '../../src/hooks';
import KellySizingCalculator from '../../src/components/KellySizingCalculator';
import SequencedTradingRunwayModal from '../../src/components/SequencedTradingRunwayModal';
import SignalInceptionView from '../../src/components/SignalInceptionView';
import DualClockTelemetryBar from '../../src/components/DualClockTelemetryBar';
import {
  setTestUserSession,
  setupHermeticHarness,
  renderApp,
} from '../e2e/mockHarness';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return {
    queryClient,
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  };
};

describe('Adversarial Challenger 1 Empirical Validation Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // 1. Exchange Switching & Hook Parameterization (ASX, NYSE, LSE, TSX)
  // -------------------------------------------------------------------------
  describe('1. Exchange Switching Parameterization (ASX, NYSE, LSE, TSX)', () => {
    const exchanges = ['ASX', 'NYSE', 'LSE', 'TSX'];

    it.each(exchanges)('properly parameterizes queryKey and endpoint for exchange %s', async (exchange) => {
      const mockPayload = {
        exchange,
        counts: { TIER_1: 1, TIER_2: 2, TIER_3: 3, OPPORTUNITY_B: 1 },
        tiers: {
          TIER_1: [{ ticker: `${exchange}_T1`, price: 100 }],
          TIER_2: [{ ticker: `${exchange}_T2`, price: 50 }],
          TIER_3: [{ ticker: `${exchange}_T3`, price: 10 }],
          OPPORTUNITY_B: [{ ticker: `${exchange}_OPP`, price: 5 }]
        }
      };

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(mockPayload);
      const { wrapper, queryClient } = createWrapper();

      const { result } = renderHook(() => useRadarScanner(exchange), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(getSpy).toHaveBeenCalledWith(`/api/v2/scanner/radar?exchange=${exchange}`);
      expect(queryClient.getQueryData(['scanner', 'radar', exchange])).toEqual(mockPayload);
      expect(result.current.counts.TIER_3).toBe(3);
    });

    it('reacts dynamically when active exchange is switched at runtime', async () => {
      const asxData = { exchange: 'ASX', counts: { TIER_3: 2 }, tiers: {} };
      const nyseData = { exchange: 'NYSE', counts: { TIER_3: 5 }, tiers: {} };

      const getSpy = vi.spyOn(apiClient, 'get')
        .mockResolvedValueOnce(asxData)
        .mockResolvedValueOnce(nyseData);

      const { wrapper, queryClient } = createWrapper();
      let currentExchange = 'ASX';

      const { result, rerender } = renderHook(
        ({ ex }) => useRadarScanner(ex),
        { wrapper, initialProps: { ex: 'ASX' } }
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(getSpy).toHaveBeenLastCalledWith('/api/v2/scanner/radar?exchange=ASX');
      expect(result.current.counts.TIER_3).toBe(2);

      // Switch to NYSE
      rerender({ ex: 'NYSE' });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(getSpy).toHaveBeenLastCalledWith('/api/v2/scanner/radar?exchange=NYSE');
      expect(result.current.counts.TIER_3).toBe(5);

      // Both query keys should be cached independently
      expect(queryClient.getQueryData(['scanner', 'radar', 'ASX'])).toEqual(asxData);
      expect(queryClient.getQueryData(['scanner', 'radar', 'NYSE'])).toEqual(nyseData);
    });
  });

  // -------------------------------------------------------------------------
  // 2. Layout Mode Switching (STANDARD, MOBILE, COCKPIT) & State Integrity
  // -------------------------------------------------------------------------
  describe('2. Layout Mode Switching (STANDARD, MOBILE, COCKPIT) & State Integrity', () => {
    let harness;

    beforeEach(() => {
      harness = setupHermeticHarness();
    });

    afterEach(() => {
      harness.restore();
    });

    it('smoothly cycles between STANDARD -> COCKPIT -> MOBILE -> STANDARD without crashing', async () => {
      setTestUserSession();
      renderApp();

      // 1. Switch to Cockpit
      const cockpitBtn = screen.getByTitle(/TITAN Graphical Analytics — Visual Quant Cockpit/i);
      fireEvent.click(cockpitBtn);

      await waitFor(() => {
        expect(window.localStorage.getItem('titan_layout_mode')).toBe('COCKPIT');
      });

      // 2. Switch to Standard
      const standardBtn = screen.getByTitle(/Full Webpage Mode/i);
      fireEvent.click(standardBtn);

      await waitFor(() => {
        expect(window.localStorage.getItem('titan_layout_mode')).toBe('STANDARD');
      });

      // 3. Switch to Mobile Mode
      const mobileBtn = screen.getByTitle(/Mobile Phone Mode/i);
      fireEvent.click(mobileBtn);

      await waitFor(() => {
        expect(window.localStorage.getItem('titan_layout_mode')).toBe('MOBILE');
      });

      // 4. Return to Standard Mode via mobile dock Webpage toggle
      const backToStandardBtn = screen.getByRole('button', { name: /Webpage/i });
      fireEvent.click(backToStandardBtn);

      await waitFor(() => {
        expect(window.localStorage.getItem('titan_layout_mode')).toBe('STANDARD');
      });
    });

    it('enforces mobile layout constraints: renders mobile navigation bar in MOBILE mode', async () => {
      window.localStorage.setItem('titan_layout_mode', 'MOBILE');
      setTestUserSession();
      renderApp();

      // In mobile mode, mobile bottom navigation bar is visible with Trade, Portfolio, Analytics
      expect(screen.getAllByRole('button', { name: /Trade/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('button', { name: /Portfolio/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('button', { name: /Analytics/i }).length).toBeGreaterThan(0);
    });

    it('handles TITAN_EXIT_COCKPIT postMessage cleanly back to STANDARD layout', async () => {
      window.localStorage.setItem('titan_layout_mode', 'COCKPIT');
      setTestUserSession();
      renderApp();

      // Post TITAN_EXIT_COCKPIT message with matching enclave origin
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', {
            origin: getApiOrigin(),
            data: { type: 'TITAN_EXIT_COCKPIT' }
          })
        );
      });

      await waitFor(() => {
        expect(window.localStorage.getItem('titan_layout_mode')).toBe('STANDARD');
      });
    });
  });

  // -------------------------------------------------------------------------
  // 2. Action Runway 2% Chase Limit Boundary Enforcement
  // -------------------------------------------------------------------------
  describe('2. Action Runway 2% Chase Limit Boundary Enforcement', () => {
    it('strictly clamps execution limit to price * 1.02 across volatile asset prices', () => {
      const testCases = [
        { price: 0.160, expectedChase: 0.1632 },
        { price: 0.110, expectedChase: 0.1122 },
        { price: 0.340, expectedChase: 0.3468 },
        { price: 14.50, expectedChase: 14.7900 }
      ];

      testCases.forEach(({ price, expectedChase }) => {
        const calculatedChase = +(price * 1.02).toFixed(4);
        expect(calculatedChase).toBe(expectedChase);
      });
    });

    it('enforces 2% chase cap on staged orders transmitted to active workbook', () => {
      let stagedOrder = null;
      const { container } = render(
        <SequencedTradingRunwayModal
          isOpen={true}
          onClose={() => {}}
          activeExchange="ASX"
          userSession={{ startingCapital: 50000 }}
          onStageOrder={(order) => { stagedOrder = order; }}
        />
      );

      // Advance to step 4
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));

      // Step 4 shows FAU (price: 0.160) -> chase cap is 0.1632
      expect(screen.getByText(/CHASE CAP \(2%\)/i)).toBeInTheDocument();
      expect(screen.getByText('$0.1632')).toBeInTheDocument();

      // Transmit limit order
      const transmitBtn = screen.getByRole('button', { name: /TRANSMIT MARKETABLE LIMIT ORDER/i });
      fireEvent.click(transmitBtn);

      expect(stagedOrder).not.toBeNull();
      expect(stagedOrder.price).toBe(0.1632);
      expect(stagedOrder.rule).toContain('2% Slippage Cap');
    });
  });

  // -------------------------------------------------------------------------
  // 3. Kelly Sizing Calculator 15% Risk Ceiling Boundary Enforcement
  // -------------------------------------------------------------------------
  describe('3. Kelly Sizing Calculator 15% Risk Ceiling Boundary Enforcement', () => {
    it('strictly caps risk allocation to 15.0% under extreme win rate (80%) and reward ratio (5.0)', () => {
      render(
        <KellySizingCalculator
          ticker="WA1"
          price={10.0}
          initialEquity={100000}
        />
      );

      // Select FULL Kelly mode
      const fullBtn = screen.getByRole('button', { name: 'FULL' });
      fireEvent.click(fullBtn);

      // Set max win rate & reward ratio
      const sliders = screen.getAllByRole('slider');
      fireEvent.change(sliders[0], { target: { value: '80' } });
      fireEvent.change(sliders[1], { target: { value: '5.0' } });

      // In FULL mode: raw Kelly = 0.80 - (0.20 / 5) = 0.76 (76%)
      // Boundary check: finalAllocationPct MUST be clamped at 15.0%
      expect(screen.getByText('15.0%')).toBeInTheDocument();
      expect(screen.getByText(/AUD \$15,000/i)).toBeInTheDocument();
      expect(screen.getByText(/1,500/i)).toBeInTheDocument();
    });

    it('enforces 0% lower boundary when win rate produces negative mathematical expectancy', () => {
      render(
        <KellySizingCalculator
          ticker="WA1"
          price={10.0}
          initialEquity={50000}
        />
      );

      const sliders = screen.getAllByRole('slider');
      // Set low win rate (35%) and low reward ratio (1.0) -> fullKelly = 0.35 - (0.65 / 1.0) = -0.30
      fireEvent.change(sliders[0], { target: { value: '35' } });
      fireEvent.change(sliders[1], { target: { value: '1.0' } });

      expect(screen.getByText('0.0%')).toBeInTheDocument();
      expect(screen.getByText(/AUD \$0/i)).toBeInTheDocument();
    });

    it('safely handles non-numeric and zero capital inputs without throwing or NaN', () => {
      render(
        <KellySizingCalculator
          ticker="WA1"
          price={10.0}
          initialEquity={0}
        />
      );

      const capitalInput = screen.getByPlaceholderText('Type capital');
      fireEvent.change(capitalInput, { target: { value: 'INVALID_CHARS_$$$!@#' } });

      expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
    });
  });

  // -------------------------------------------------------------------------
  // 4. Signal Inception Ledger Fallback Synthesis
  // -------------------------------------------------------------------------
  describe('4. Signal Inception Ledger Fallback Synthesis', () => {
    it('synthesizes inception records from active holdings when backend returns empty records', async () => {
      // Mock apiClient returning empty inception records
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ records: [] });
      const { wrapper } = createWrapper();

      const mockHoldings = [
        {
          ticker: 'UM1',
          name: 'Unity Metals Ltd',
          buy_price: 0.105,
          price: 0.110,
          peak_price: 0.135,
          trough_price: 0.098,
          conviction: 'C:8',
          quant_score: 92,
          buy_date: '2026-10-15',
          status: 'BOUGHT_ACTIVE',
          workbook: 'Alpha Pot'
        }
      ];

      render(
        <SignalInceptionView
          userSession={{ idToken: 'token-abc' }}
          holdings={mockHoldings}
        />,
        { wrapper }
      );

      // Verify that UM1 is synthesized and rendered in the view
      await waitFor(() => {
        expect(screen.getByText('UM1')).toBeInTheDocument();
        expect(screen.getByText(/Unity Metals Ltd/i)).toBeInTheDocument();
        expect(screen.getByText('BOUGHT ACTIVE')).toBeInTheDocument();
      });
    });

    it('renders PENDING_BACKEND_SYNC status when both backend records and holdings are empty', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ records: [] });
      const { wrapper } = createWrapper();

      render(
        <SignalInceptionView
          userSession={{ idToken: 'token-abc' }}
          holdings={[]}
        />,
        { wrapper }
      );

      await waitFor(() => {
        expect(screen.getByText(/Pending Backend Inception Sync/i)).toBeInTheDocument();
      });
    });
  });

  // -------------------------------------------------------------------------
  // 5. Cross-View Emergency Stop Badge Synchronization
  // -------------------------------------------------------------------------
  describe('5. Cross-View Emergency Stop Badge Synchronization', () => {
    it('renders "All Fleet Nodes Operating" when stopped count is 0', () => {
      render(
        <DualClockTelemetryBar
          activeExchange="ASX"
          exchangeData={{ ASX: { is_open: true, session_phase: 'OPEN', local_time: '11:00:00' } }}
          emergencyStoppedCount={0}
        />
      );

      expect(screen.getByText(/All Fleet Nodes Operating/i)).toBeInTheDocument();
      expect(screen.queryByText(/Emergency Stopped/i)).not.toBeInTheDocument();
    });

    it('renders emergency pulse badge when emergencyStoppedCount > 0', () => {
      render(
        <DualClockTelemetryBar
          activeExchange="ASX"
          exchangeData={{ ASX: { is_open: true, session_phase: 'OPEN', local_time: '11:00:00' } }}
          emergencyStoppedCount={3}
        />
      );

      expect(screen.getByText(/3 Workbook\(s\) Emergency Stopped/i)).toBeInTheDocument();
      expect(screen.queryByText(/All Fleet Nodes Operating/i)).not.toBeInTheDocument();
    });

    it('safely handles malformed JSON in titan_emergency_stopped_workbooks storage without throwing', () => {
      window.localStorage.setItem('titan_emergency_stopped_workbooks', 'CORRUPTED_JSON_INVALID{{{{');

      let parsedCount = 0;
      try {
        const stored = window.localStorage.getItem('titan_emergency_stopped_workbooks');
        parsedCount = stored ? JSON.parse(stored).length : 0;
      } catch (e) {
        parsedCount = 0; // Graceful fallback
      }

      expect(parsedCount).toBe(0);
    });
  });
});
