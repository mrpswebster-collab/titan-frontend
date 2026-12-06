import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../../src/context/AuthContext';
import { apiClient } from '../../src/lib/apiClient';
import AICopilotView from '../../src/components/AICopilotView';
import PortfolioHoldingsView from '../../src/components/PortfolioHoldingsView';
import ProCockpitView from '../../src/components/ProCockpitView';
import SignalInceptionView from '../../src/components/SignalInceptionView';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });
  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
  return { wrapper, queryClient };
}

const LIVE_FLEET_RESPONSE = {
  access_tier: 'SUPERADMIN_FLEET',
  workbooks: [
    {
      id: 'ALL',
      name: 'All Fleet Workbooks (Consolidated)',
      exchange: 'GLOBAL',
      currency: 'AUD',
      starting_capital: 60000.0,
      equity: 64250.5,
      cash: 42150.25,
      openValuation: 22100.25,
      totalCostBasis: 19500.0,
      openPositions: 3,
      dayPl: 420.5,
      dayPlPct: 1.94,
      unrealizedPl: 2600.25,
      unrealizedPlPct: 13.33,
      realizedPnl: 1650.25,
      wins: 10,
      losses: 6,
      totalClosedTrades: 16,
      winRatePct: 62.5,
      openWinners: 2,
      openLosers: 1,
      openWinRatePct: 66.7,
    },
    {
      id: 'ai-trader-workbook',
      name: 'AI_trader_ ASX QUANT V125 (Moonshots)',
      exchange: 'ASX',
      currency: 'AUD',
      starting_capital: 20000.0,
      equity: 22500.0,
      cash: 14000.0,
      openValuation: 8500.0,
      totalCostBasis: 7500.0,
      openPositions: 2,
      dayPl: 220.0,
      dayPlPct: 2.66,
      unrealizedPl: 1000.0,
      unrealizedPlPct: 13.33,
      realizedPnl: 1500.0,
      wins: 6,
      losses: 2,
      totalClosedTrades: 8,
      winRatePct: 75.0,
      openWinners: 1,
      openLosers: 1,
      openWinRatePct: 50.0,
    },
  ],
  holdings: [
    {
      ticker: 'FAU',
      company: 'First Au Limited',
      workbookId: 'ai-trader-workbook',
      exchange: 'ASX',
      units: 100000,
      avgCost: 0.05,
      livePrice: 0.075,
      costBasis: 5000.0,
      marketValue: 7500.0,
      plDollar: 2500.0,
      plPct: 50.0,
      dayPl: 300.0,
      dayPlPct: 4.17,
      status: 'ACTIVE',
    },
    {
      ticker: 'ALK',
      company: 'Alkane Resources',
      workbookId: 'ai-trader-workbook',
      exchange: 'ASX',
      units: 2000,
      avgCost: 1.25,
      livePrice: 0.5,
      costBasis: 2500.0,
      marketValue: 1000.0,
      plDollar: -1500.0,
      plPct: -60.0,
      dayPl: -80.0,
      dayPlPct: -7.41,
      status: 'ACTIVE',
    },
    {
      ticker: 'MHK',
      company: 'Metal Hawk',
      workbookId: 'pennymines-workbook',
      exchange: 'ASX',
      units: 20000,
      avgCost: 0.6,
      livePrice: 0.68,
      costBasis: 12000.0,
      marketValue: 13600.0,
      plDollar: 1600.0,
      plPct: 13.33,
      dayPl: 200.5,
      dayPlPct: 1.5,
      status: 'ACTIVE',
    },
  ],
};

const LIVE_LEARNING_SUMMARY = {
  status: 'success',
  generated_at: '2026-05-01T06:00:00+00:00',
  inception: {
    total_tracked: 42,
    winners_25_pct: 14,
    multi_baggers_100_pct: 3,
    failed_breakouts: 8,
    verified_vol_win_rate_pct: 68.5,
    unverified_vol_win_rate_pct: 24.0,
    cohorts: {
      TAKEN: { count: 18, win_rate_25_pct: 61.1, multi_baggers_100_pct: 2, failed_breakouts: 2 },
      BLOCKED_ALL: { count: 24, win_rate_25_pct: 29.2, multi_baggers_100_pct: 1, failed_breakouts: 6 },
    },
    winner_centroids: {
      winners_25_pct: {
        sample_size: 14,
        vol_mult: { mean: 3.4 },
        cmf: { mean: 0.185 },
        roc_5d: { mean: 12.4 },
        slope_3bar: { mean: 0.042 },
      },
      multi_baggers_100_pct: {
        sample_size: 3,
        vol_mult: { mean: 5.2 },
        cmf: { mean: 0.25 },
        roc_5d: { mean: 21.8 },
        slope_3bar: { mean: 0.088 },
      },
    },
  },
  calibrator: {
    current_params: {
      vol_mult_min: 1.8,
      chandelier_atr_mult: 5.0,
      kelly_fraction: 0.45,
      max_ema20_stretch_pct: 10.0,
    },
    param_bounds: {
      vol_mult_min: [1.5, 3.0],
      chandelier_atr_mult: [3.5, 6.0],
      kelly_fraction: [0.25, 0.5],
      max_ema20_stretch_pct: [8.0, 15.0],
    },
    min_sample_overall: 30,
    min_sample_chandelier: 50,
    resolved_signals_count: 22,
    ready_overall: false,
    ready_chandelier: false,
  },
  fleet_closed: {
    wins: 10,
    losses: 6,
    total_closed_trades: 16,
    win_rate_pct: 62.5,
  },
  lessons: [
    {
      id: 'verified_volume_edge',
      title: 'Verified Volume Breakouts Outperform Unverified Signals',
      category: 'VOLUME_CONFIRMATION',
      evidence: 'Verified >=1.5x volume signals achieved a 68.5% (+25% gain) hit rate vs 24.0% on unverified volume (+44.5 pts edge).',
      status: 'PROVEN',
    },
    {
      id: 'walk_forward_sample_gate',
      title: 'Walk-Forward Calibration Building Sample Gate',
      category: 'AUTO_CALIBRATION',
      evidence: '22/30 resolved signals for core calibration (8 more needed) and 22/50 for Chandelier ATR tuning.',
      status: 'COLLECTING_DATA',
    },
  ],
};

describe('Unified ASX Ledger, Win/Loss Ratio KPIs & Titan Learning Intelligence UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(apiClient, 'get').mockImplementation((path) => {
      if (path.includes('/api/v2/portfolio/fleet')) {
        return Promise.resolve(LIVE_FLEET_RESPONSE);
      }
      if (path.includes('/api/v2/intelligence/learning-summary')) {
        return Promise.resolve(LIVE_LEARNING_SUMMARY);
      }
      if (path.includes('/api/v2/inception/ledger')) {
        return Promise.resolve({ records: [], summary: {} });
      }
      return Promise.resolve({});
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. AICopilotView renders LIVE consolidated ASX metrics (ZERO hardcoded $100,000.00 / 38.4% / 4 / 10 Max) and answers "What has Titan learnt"', async () => {
    const { wrapper } = createWrapper();
    render(
      <AICopilotView
        userSession={{ name: 'ASX Desk', idToken: 'jwt-live', isAdmin: true }}
      />,
      { wrapper }
    );

    // Wait for live fleet cash, equity, exposure & win/loss to render on welcome card
    await waitFor(() => {
      expect(screen.getByText(/42,150\.25/)).toBeTruthy();
      expect(screen.getByText(/64,250\.50/)).toBeTruthy();
      expect(screen.getByText(/62\.5% \(10W \/ 6L\)/)).toBeTruthy();
      expect(screen.getByText(/2W \/ 1L \(66\.7% Open\)/)).toBeTruthy();
    });

    // Zero-Fake-Data Gate: NEVER render legacy hardcoded fake numbers
    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toContain('$100,000.00');
    expect(bodyText).not.toContain('38.4%');
    expect(bodyText).not.toContain('4 / 10 Max');

    // Submit "What has Titan learnt" query via Copilot input
    const input = screen.getByPlaceholderText(/Ask Copilot:/i);
    fireEvent.change(input, { target: { value: 'What has Titan learnt about trading?' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(screen.getByText(/Verified Volume Breakouts Outperform Unverified Signals/i)).toBeTruthy();
      expect(screen.getAllByText(/68\.5%/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/22\/30/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('2. PortfolioHoldingsView renders Card 6 Win / Loss Ratio KPI (Closed W/L % + Open Hit Rate + ASX 4-Workbook label)', async () => {
    const { wrapper } = createWrapper();
    render(
      <PortfolioHoldingsView
        userSession={{ name: 'ASX Desk', currency: 'AUD', idToken: 'jwt-live', isAdmin: true }}
        onSelectTicker={vi.fn()}
      />,
      { wrapper }
    );

    await waitFor(() => {
      expect(screen.getByText(/Win \/ Loss Ratio/i)).toBeTruthy();
      expect(screen.getByText('62.5%')).toBeTruthy();
      expect(screen.getByText('10W / 6L')).toBeTruthy();
      expect(screen.getByText(/2W \/ 1L • 66\.7% Open/i)).toBeTruthy();
      expect(screen.getByText(/ASX 4-Workbook Consolidated \(US excl\.\)/i)).toBeTruthy();
    });
  });

  it('3. ProCockpitView renders matching Win / Loss Ratio metric tile in banking ribbon', async () => {
    const { wrapper } = createWrapper();
    render(
      <ProCockpitView
        userSession={{ name: 'ASX Desk', currency: 'AUD', idToken: 'jwt-live', isAdmin: true }}
        activeExchange="ASX"
        activeTier="TIER_1"
        activePersona="MOONSHOT_COILED_HUNTER"
        tickerList={[]}
        exchangeData={{ ASX: { label: 'ASX', currency: 'AUD', status: 'OPEN' } }}
        onSelectTicker={vi.fn()}
      />,
      { wrapper }
    );

    await waitFor(() => {
      expect(screen.getByText(/Win \/ Loss Ratio/i)).toBeTruthy();
      expect(screen.getByText(/62\.5%/)).toBeTruthy();
      expect(screen.getByText(/\(10W \/ 6L\)/)).toBeTruthy();
      expect(screen.getByText(/2W \/ 1L • 66\.7% Open/i)).toBeTruthy();
    });
  });

  it('4. SignalInceptionView renders "What Titan Has Learnt About Trading" panel with lessons, Verified vs Unverified Volume win rate, and Calibrator N/30 & N/50 progress', async () => {
    const { wrapper } = createWrapper();
    render(
      <SignalInceptionView
        userSession={{ name: 'ASX Desk', idToken: 'jwt-live', isAdmin: true }}
        selectedWorkbook="ALL"
        holdings={LIVE_FLEET_RESPONSE.holdings}
        onSelectTicker={vi.fn()}
      />,
      { wrapper }
    );

    await waitFor(() => {
      expect(screen.getByText(/What Titan Has Learnt About Trading/i)).toBeTruthy();
      expect(screen.getByText(/Verified Volume Breakouts Outperform Unverified Signals/i)).toBeTruthy();
      expect(screen.getByText('68.5%')).toBeTruthy();
      expect(screen.getByText('24.0%')).toBeTruthy();
      expect(screen.getByText('22 / 30')).toBeTruthy();
      expect(screen.getByText('22 / 50')).toBeTruthy();
      expect(screen.getByText('1.80x')).toBeTruthy();
      expect(screen.getByText('5.0x')).toBeTruthy();
      expect(screen.getByText('0.45x')).toBeTruthy();
      expect(screen.getByText('10.0%')).toBeTruthy();
      expect(screen.getByText(/42 Signals Tracked/i)).toBeTruthy();
      expect(screen.getByText(/Closed W\/L: 62\.5% \(10W\/6L\)/i)).toBeTruthy();
    });
  });
});
