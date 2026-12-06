import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '../../src/lib/apiClient';
import QuantOSControlDock from '../../src/components/copilot/QuantOSControlDock';
import ProtectionsControlPanel from '../../src/components/copilot/ProtectionsControlPanel';
import DebateAndMemoryPanel from '../../src/components/copilot/DebateAndMemoryPanel';
import ExecutionAndAdapterPanel from '../../src/components/copilot/ExecutionAndAdapterPanel';
import AICopilotView from '../../src/components/AICopilotView';

vi.mock('../../src/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderWithQuery(ui) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('V158 Quant OS Control Plane & Copilot Dispatch', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    apiClient.get.mockImplementation((path) => {
      if (path.includes('/api/v2/quant-os/overview')) {
        return Promise.resolve({
          status: 'ok',
          sheet_id: 'GLOBAL',
          memory_mb: 142.6,
          portfolio_mode: 'hrp',
          protections: {
            enabled: true,
            active_lock_count: 1,
            active_locks: [{ ticker: 'BHP', reason: 'MANUAL_LOCK', unlock_at: '2026-12-10T00:00:00Z' }],
          },
          alpha: {
            macro_regime: 'RISK_ON',
            universe_size: 12,
            top_leaders: [],
            ood_summary: { threshold: 2.5, mean_di: 1.4, ood_count: 2, ood_tickers: [] },
          },
          execution: {
            adapter: { adapter_name: 'PAPER', exchange_id: 'binance', dry_run: true },
            recent_orders: [],
          },
        });
      }
      if (path.includes('/api/v2/quant-os/protections')) {
        return Promise.resolve({
          status: 'ok',
          sheet_id: 'GLOBAL',
          enabled: true,
          config: {
            enabled: true,
            cooldown_days: 3,
            stoploss_guard_max_stops: 3,
            low_profit_lock_days: 7,
          },
          active_lock_count: 1,
          active_locks: [
            { ticker: 'PLS', reason: 'COOLDOWN', guard: 'TickerCooldownProtection', unlock_at: '2026-12-09T12:00:00Z' },
          ],
          stoploss_guard: { paused: false, recent_stops_count: 1, max_stops: 3, lookback_days: 5 },
          recent_exit_stats: { total_exits: 4, winning_exits: 3, losing_exits: 1, avg_pnl_pct: 6.25 },
        });
      }
      if (path.includes('/api/v2/quant-os/alpha/cross-sectional')) {
        return Promise.resolve({
          status: 'ok',
          macro_regime: 'RISK_ON',
          universe_size: 2,
          top_leaders: [
            {
              rank: 1,
              ticker: 'BHP',
              sector: 'Materials',
              cs_mom_pct: 91.5,
              cs_vol_pct: 84.0,
              sector_rs_pct: 88.0,
              cs_composite_score: 89.2,
            },
          ],
          ood: { threshold: 2.5, mean_di: 1.25, ood_count: 0, ood_tickers: [] },
        });
      }
      if (path.includes('/api/v2/quant-os/memory/reflections')) {
        return Promise.resolve({
          status: 'ok',
          sheet_id: 'GLOBAL',
          count: 1,
          reflections: [
            {
              id: 'ref-1',
              ticker: 'WDS',
              sector: 'Energy',
              trend_regime: 'RISK_ON',
              pnl_pct: 12.4,
              lesson_text: 'Wait for closing-window confirmation on commodity breakouts.',
              pinned: true,
              source: 'HUMAN',
            },
          ],
        });
      }
      if (path.includes('/api/v2/quant-os/execution/orders')) {
        return Promise.resolve({ status: 'ok', sheet_id: 'GLOBAL', count: 0, orders: [] });
      }
      if (path.includes('/api/v2/quant-os/execution/adapter')) {
        return Promise.resolve({
          status: 'ok',
          sheet_id: 'GLOBAL',
          config: { adapter_name: 'PAPER', exchange_id: 'binance', dry_run: true },
        });
      }
      if (path.includes('/api/v2/quant-os/crypto/quotes')) {
        return Promise.resolve({
          status: 'ok',
          count: 2,
          timestamp_utc: '2026-12-06T19:15:00Z',
          quotes: [
            {
              symbol: 'BTC/USDT',
              price: 96450.25,
              change_24h_pct: 2.84,
              volume_24h: 1850000000,
              vendor: 'binance',
              funding_rate_8h: 0.0001,
              funding_gate: { allowed: true, reason: 'Funding nominal' },
              obi: 0.24,
              spread_bps: 1.2,
            },
            {
              symbol: 'ETH/USDT',
              price: 3420.5,
              change_24h_pct: -1.15,
              volume_24h: 920000000,
              vendor: 'kraken',
              funding_rate_8h: 0.0012,
              funding_gate: { allowed: false, reason: 'Overheated 8h perp funding' },
              obi: -0.18,
              spread_bps: 2.1,
            },
          ],
        });
      }
      if (path.includes('/api/v2/portfolio/fleet')) {
        return Promise.resolve({
          workbooks: [{ id: 'ALL', name: 'Consolidated ASX', equity: 60000, cash: 25000, openPositions: 2, wins: 3, losses: 1 }],
          holdings: [],
        });
      }
      if (path.includes('/api/v2/intelligence/learning-summary')) {
        return Promise.resolve({
          status: 'ok',
          inception: { total_tracked: 5 },
          calibrator: { resolved_samples: 5, min_sample_overall: 30, min_sample_chandelier: 50 },
          fleet_closed: { wins: 3, losses: 1, total_closed_trades: 4, win_rate_pct: 75.0 },
          lessons: [],
        });
      }
      return Promise.resolve({});
    });

    apiClient.post.mockImplementation((path, body) => {
      if (path.includes('/api/v2/quant-os/protections/lock')) {
        return Promise.resolve({
          status: 'ok',
          sheet_id: body?.sheet_id || 'GLOBAL',
          action: body?.action || 'lock',
          result: { ticker: body?.ticker, locked: body?.action !== 'unlock' },
        });
      }
      if (path.includes('/api/v2/quant-os/memory/reflections')) {
        return Promise.resolve({
          status: 'ok',
          reflection: { id: 'ref-new', ...body },
        });
      }
      if (path.includes('/api/v2/quant-os/crypto/paper-order')) {
        return Promise.resolve({
          status: 'ok',
          order: {
            client_order_id: 'paper-btc-001',
            ticker: body?.symbol || 'BTC/USDT',
            side: body?.side || 'BUY',
            state: 'FILLED',
            filled_qty: 0.005184,
            qty: 0.005184,
          },
          funding_gate: { allowed: true, reason: 'Funding nominal' },
          protection: { allowed: true, reason: 'Clear' },
          message: `Paper ${body?.side || 'BUY'} $${body?.notional_usd || 500} ${body?.symbol || 'BTC/USDT'} filled in dry-run mode.`,
        });
      }
      if (path.includes('/api/v2/copilot/dispatch')) {
        return Promise.resolve({
          status: 'ok',
          action_executed: 'lock_ticker',
          summary: 'Locked BHP for 5 day(s) on GLOBAL (COPILOT_LOCK).',
          data: { ticker: 'BHP', active_lock_count: 2 },
        });
      }
      return Promise.resolve({ status: 'ok' });
    });
  });

  it('1. QuantOSControlDock renders live health header and switches across all 6 engine tabs', async () => {
    renderWithQuery(<QuantOSControlDock sheetId="GLOBAL" token="jwt-test" isLight={false} />);

    // Live health header values from /api/v2/quant-os/overview
    expect(await screen.findByText(/142\.6 MB/i)).toBeInTheDocument();
    expect(screen.getByText(/PAPER \(DRY\)/i)).toBeInTheDocument();

    // Default tab is Protections
    expect(screen.getByText(/Entry-Side Portfolio Protections/i)).toBeInTheDocument();

    // Switch to HRP Sizing
    fireEvent.click(screen.getByRole('tab', { name: /HRP Sizing/i }));
    expect(screen.getByText(/HRP Portfolio Sizing & Correlation Cluster Cap/i)).toBeInTheDocument();

    // Switch to Alpha & OOD
    fireEvent.click(screen.getByRole('tab', { name: /Alpha & OOD/i }));
    expect(screen.getByText(/Cross-Sectional Alpha & OOD Dissimilarity Index/i)).toBeInTheDocument();
    expect(await screen.findByText('BHP')).toBeInTheDocument();

    // Switch to Debate & Memory
    fireEvent.click(screen.getByRole('tab', { name: /Debate & Memory/i }));
    expect(screen.getByText(/Bull\/Bear Debate & Reflective Post-Mortem Memory/i)).toBeInTheDocument();

    // Switch to Parity Replay
    fireEvent.click(screen.getByRole('tab', { name: /Parity Replay/i }));
    expect(screen.getByText(/Live-Parity Event-Driven Replay & Deflated Sharpe/i)).toBeInTheDocument();

    // Switch to Execution & Adapters
    fireEvent.click(screen.getByRole('tab', { name: /Execution & Adapters/i }));
    expect(screen.getByText(/Order State Machine, Venue Adapters & Opp-B Skew/i)).toBeInTheDocument();
  });

  it('2. ProtectionsControlPanel submits 1-click ticker lock form to POST /api/v2/quant-os/protections/lock', async () => {
    renderWithQuery(<ProtectionsControlPanel sheetId="GLOBAL" token="jwt-test" isLight={false} />);

    // Existing lock rendered
    expect(await screen.findByText('PLS')).toBeInTheDocument();

    const tickerInput = screen.getByLabelText(/Lock Ticker Symbol/i);
    const daysInput = screen.getByLabelText(/Lock Duration Days/i);
    const reasonInput = screen.getByLabelText(/Lock Reason/i);

    fireEvent.change(tickerInput, { target: { value: 'FMG' } });
    fireEvent.change(daysInput, { target: { value: '5' } });
    fireEvent.change(reasonInput, { target: { value: 'EARNINGS_GAP' } });

    fireEvent.click(screen.getByRole('button', { name: /Lock Ticker/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v2/quant-os/protections/lock',
        expect.objectContaining({
          sheet_id: 'GLOBAL',
          ticker: 'FMG',
          action: 'lock',
          days: 5,
          reason: 'EARNINGS_GAP',
          source: 'HUMAN',
        }),
        expect.any(Object)
      );
    });

    expect(await screen.findByText(/Locked FMG for 5 day\(s\)/i)).toBeInTheDocument();
  });

  it('3. DebateAndMemoryPanel lists stored reflections and submits a new pinned post-mortem lesson', async () => {
    renderWithQuery(<DebateAndMemoryPanel sheetId="GLOBAL" token="jwt-test" isLight={true} />);

    expect(
      await screen.findByText(/Wait for closing-window confirmation on commodity breakouts/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Reflection Ticker/i), { target: { value: 'PLS' } });
    fireEvent.change(screen.getByLabelText(/Reflection Lesson Text/i), {
      target: { value: 'Never chase unverified opening auction spikes.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Reflection/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v2/quant-os/memory/reflections',
        expect.objectContaining({
          sheet_id: 'GLOBAL',
          ticker: 'PLS',
          lesson_text: 'Never chase unverified opening auction spikes.',
          pinned: true,
          source: 'HUMAN',
        }),
        expect.any(Object)
      );
    });

    expect(
      await screen.findByText(/Reflection recorded and injected into Stage 2 Bull\/Bear memory/i)
    ).toBeInTheDocument();
  });

  it('4. AICopilotView dispatches V158 Quant OS commands to POST /api/v2/copilot/dispatch and renders inline response', async () => {
    renderWithQuery(
      <AICopilotView theme="dark" userSession={{ idToken: 'jwt-test', name: 'Paul' }} />
    );

    // Control plane dock is mounted inside Copilot OS
    expect(screen.getByLabelText(/Quant OS Control Plane/i)).toBeInTheDocument();

    // Type a Quant OS command into the Copilot input bar and submit
    const input = screen.getByPlaceholderText(/Ask Copilot/i);
    fireEvent.change(input, { target: { value: 'lock BHP for 5 days' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v2/copilot/dispatch',
        expect.objectContaining({
          query: 'lock BHP for 5 days',
          sheet_id: 'GLOBAL',
        }),
        expect.any(Object)
      );
    });

    expect(await screen.findByText(/Quant OS Dispatch: LOCK_TICKER/i)).toBeInTheDocument();
    expect(screen.getByText(/Locked BHP for 5 day\(s\) on GLOBAL/i)).toBeInTheDocument();
  });

  it('5. ExecutionAndAdapterPanel displays live 24/7 crypto quotes and submits a Paper Buy order', async () => {
    renderWithQuery(<ExecutionAndAdapterPanel sheetId="GLOBAL" token="jwt-test" isLight={false} />);

    // Live 24/7 Crypto Watchlist renders quotes, funding gate badges, and PAPER safety pill
    expect(screen.getByText(/24\/7 Crypto Paper Trading Desk/i)).toBeInTheDocument();
    expect(screen.getByText(/PAPER \/ DRY-RUN ONLY/i)).toBeInTheDocument();
    expect(await screen.findByText('BTC/USDT')).toBeInTheDocument();
    expect(screen.getByText('ETH/USDT')).toBeInTheDocument();
    expect(screen.getByText('PASS')).toBeInTheDocument();
    expect(screen.getByText('BLOCKED')).toBeInTheDocument();

    // Selecting BTC/USDT populates the ticket symbol and live spot limit price
    fireEvent.click(screen.getByRole('button', { name: /Select BTC\/USDT/i }));
    expect(screen.getByLabelText(/Crypto Paper Symbol/i)).toHaveValue('BTC/USDT');
    expect(screen.getByLabelText(/Crypto Paper Limit Price/i)).toHaveValue(96450.25);

    // Submit $500 Paper Buy order
    fireEvent.click(screen.getByRole('button', { name: /Submit Paper Order/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v2/quant-os/crypto/paper-order',
        expect.objectContaining({
          symbol: 'BTC/USDT',
          side: 'BUY',
          notional_usd: 500,
          limit_price: 96450.25,
          sheet_id: 'GLOBAL',
          exchange_id: 'binance',
        }),
        expect.any(Object)
      );
    });

    expect(await screen.findByText(/Order State:\s*FILLED/i)).toBeInTheDocument();
    expect(screen.getByText(/Paper BUY \$500 BTC\/USDT filled in dry-run mode/i)).toBeInTheDocument();
  });
});

