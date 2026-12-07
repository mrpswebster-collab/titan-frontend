import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '../../src/lib/apiClient';
import CryptoDeskView from '../../src/components/CryptoDeskView';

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

describe('Dedicated 24/7 CryptoDeskView (Separated from Stock Market Tickers)', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    apiClient.get.mockImplementation((path) => {
      if (path.includes('/api/v2/quant-os/crypto/quotes')) {
        return Promise.resolve({
          status: 'ok',
          count: 3,
          timestamp_utc: '2026-12-06T20:00:00Z',
          quotes: [
            {
              symbol: 'BTC/USDT',
              price: 97250.5,
              change_24h_pct: 3.12,
              volume_24h: 2100000000,
              vendor: 'binance',
              funding_rate_8h: 0.0001,
              funding_gate: { allowed: true, reason: 'Funding nominal' },
              obi: 0.32,
              spread_bps: 1.1,
            },
            {
              symbol: 'ETH/USDT',
              price: 3480.25,
              change_24h_pct: -1.45,
              volume_24h: 980000000,
              vendor: 'kraken',
              funding_rate_8h: 0.0014,
              funding_gate: { allowed: false, reason: 'Overheated 8h perp funding' },
              obi: -0.22,
              spread_bps: 2.3,
            },
            {
              symbol: 'SOL/USDT',
              price: 218.4,
              change_24h_pct: 5.6,
              volume_24h: 640000000,
              vendor: 'binance',
              funding_rate_8h: 0.0002,
              funding_gate: { allowed: true, reason: 'Funding nominal' },
              obi: 0.41,
              spread_bps: 1.8,
            },
          ],
        });
      }

      if (path.includes('/api/v2/quant-os/crypto/auto/status')) {
        return Promise.resolve({
          status: 'ok',
          sheet_id: 'GLOBAL',
          mode: 'PAPER',
          dry_run: true,
          cycle_count: 14,
          last_run_utc: '2026-12-06T19:55:00Z',
          config: {
            enabled: false,
            exchange_id: 'binance',
            symbols: ['BTC/USDT', 'ETH/USDT', 'SOL/USDT'],
            order_notional_usd: 1000,
            max_positions: 4,
            min_entry_score: 65,
            take_profit_pct: 12,
            poll_interval_seconds: 300,
          },
          portfolio: {
            starting_cash_usd: 10000,
            cash_usd: 9000,
            positions_value_usd: 1085,
            total_equity_usd: 10085,
            unrealized_pnl_usd: 85,
            realized_pnl_usd: 140,
            total_return_pct: 0.85,
            open_positions_count: 1,
            closed_trades_count: 2,
            win_rate_pct: 100,
          },
          positions: [
            {
              symbol: 'BTC/USDT',
              qty: 0.011157,
              entry_price: 90000,
              last_price: 97250.5,
              market_value_usd: 1085,
              unrealized_pnl_usd: 85,
              unrealized_pnl_pct: 8.06,
              last_decision: 'HOLD',
            },
          ],
          recent_trades: [
            {
              client_order_id: 'auto-1',
              timestamp_utc: '2026-12-06T18:00:00Z',
              side: 'BUY',
              symbol: 'BTC/USDT',
              price: 90000,
              notional_usd: 1000,
              decision: 'V4_AUTO_ENTRY',
            },
          ],
          last_signals: [
            { symbol: 'BTC/USDT', price: 97250.5, quant_score: 74, rsi: 58, action: 'HOLD', reason: 'Position already open' },
            { symbol: 'SOL/USDT', price: 218.4, quant_score: 71, rsi: 61, action: 'BUY', reason: 'V4 breakout confirmed' },
          ],
        });
      }

      return Promise.resolve({});
    });

    apiClient.post.mockImplementation((path, body) => {
      if (path.includes('/api/v2/quant-os/crypto/paper-order')) {
        return Promise.resolve({
          status: 'ok',
          order: {
            client_order_id: 'paper-sol-001',
            ticker: body?.symbol || 'SOL/USDT',
            side: body?.side || 'BUY',
            state: 'FILLED',
          },
          message: `Paper ${body?.side || 'BUY'} $${body?.notional_usd || 500} ${body?.symbol || 'SOL/USDT'} filled.`,
        });
      }
      if (path.includes('/api/v2/quant-os/crypto/auto/config')) {
        return Promise.resolve({ status: 'ok', config: { enabled: body?.enabled ?? false } });
      }
      if (path.includes('/api/v2/quant-os/crypto/auto/run-cycle')) {
        return Promise.resolve({ status: 'ok', executed_trades_count: 1, signals_evaluated: 3 });
      }
      return Promise.resolve({ status: 'ok' });
    });
  });

  it('1. renders dedicated 24/7 Crypto visual cards, SVG allocation donut, and V4 radar without stock market tickers', async () => {
    renderWithQuery(<CryptoDeskView userSession={{ idToken: 'jwt-test' }} theme="dark" />);

    expect(screen.getByLabelText(/Dedicated 24\/7 Crypto Command Desk/i)).toBeInTheDocument();
    expect(screen.getByText(/ALWAYS OPEN · 24\/7/i)).toBeInTheDocument();
    expect(screen.getByText(/PAPER \/ DRY-RUN ONLY/i)).toBeInTheDocument();

    // Live crypto assets rendered
    expect(await screen.findByRole('button', { name: /Select BTC\/USDT/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Select ETH\/USDT/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Select SOL\/USDT/i })).toBeInTheDocument();

    // SVG Allocation Chart present
    expect(screen.getByLabelText(/Crypto Portfolio Allocation Chart/i)).toBeInTheDocument();

    // No stock market exchange switcher tabs mixed in
    expect(screen.queryByText(/Australian Securities Exchange/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tier 1 Fortress/i)).not.toBeInTheDocument();
  });

  it('2. selects a crypto card, switches to table/card view, and submits a 1-click paper order', async () => {
    renderWithQuery(<CryptoDeskView userSession={{ idToken: 'jwt-test' }} theme="dark" />);

    const solCard = await screen.findByRole('button', { name: /Select SOL\/USDT/i });
    fireEvent.click(solCard);

    expect(screen.getByLabelText(/Crypto Ticket Symbol/i)).toHaveValue('SOL/USDT');
    expect(screen.getByLabelText(/Crypto Ticket Limit Price/i)).toHaveValue(218.4);

    // Use $1k quick preset chip
    fireEvent.click(screen.getByRole('button', { name: '$1k' }));
    expect(screen.getByLabelText(/Crypto Ticket Notional USD/i)).toHaveValue(1000);

    fireEvent.click(screen.getByRole('button', { name: /Submit Paper BUY SOL\/USDT/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v2/quant-os/crypto/paper-order',
        expect.objectContaining({
          symbol: 'SOL/USDT',
          side: 'BUY',
          notional_usd: 1000,
          limit_price: 218.4,
          sheet_id: 'GLOBAL',
          exchange_id: 'binance',
        }),
        expect.any(Object)
      );
    });

    expect(await screen.findByText(/Order State:\s*FILLED/i)).toBeInTheDocument();
  });

  it('3. starts 24/7 auto paper trader and triggers manual scan cycle', async () => {
    renderWithQuery(<CryptoDeskView userSession={{ idToken: 'jwt-test' }} theme="dark" />);

    await screen.findAllByText('BTC/USDT');

    fireEvent.click(screen.getByRole('button', { name: /Start Auto/i }));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v2/quant-os/crypto/auto/config',
        expect.objectContaining({ sheet_id: 'GLOBAL', enabled: true }),
        expect.any(Object)
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Run Cycle/i }));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v2/quant-os/crypto/auto/run-cycle',
        expect.objectContaining({ sheet_id: 'GLOBAL', force: true }),
        expect.any(Object)
      );
    });

    expect(await screen.findByText(/Cycle complete \(ok\): 1 trade\(s\), 3 signal\(s\) evaluated/i)).toBeInTheDocument();
  });
});
