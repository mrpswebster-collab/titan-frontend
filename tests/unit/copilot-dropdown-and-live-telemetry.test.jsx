import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '../../src/lib/apiClient';
import AICopilotView from '../../src/components/AICopilotView';

vi.mock('../../src/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderWithQuery(ui) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('AICopilotView Dropdown -____ Placeholders & Live Telemetry (Rule 27/78)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.get.mockImplementation((path) => {
      if (path.includes('/api/v2/portfolio/fleet')) {
        return Promise.resolve({
          workbooks: [{ id: 'ALL', name: 'Consolidated ASX', equity: 50000, cash: 20000, openPositions: 1, wins: 4, losses: 2 }],
          holdings: [{ ticker: 'ASX:FMG', company: 'Fortescue', units: 100, avgCost: 19.5, livePrice: 20.1, status: 'ACTIVE' }],
        });
      }
      if (path.includes('/api/v2/intelligence/learning-summary')) {
        return Promise.resolve({
          status: 'ok',
          inception: { total_tracked: 12 },
          calibrator: { resolved_signals_count: 5, min_sample_overall: 30, min_sample_chandelier: 50, current_params: { vol_mult_min: 1.5, chandelier_atr_mult: 5.0 } },
          fleet_closed: { wins: 4, losses: 2, total_closed_trades: 6, win_rate_pct: 66.7 },
          lessons: [],
        });
      }
      if (path.includes('/api/v2/scanner/radar')) {
        return Promise.resolve({
          tiers: {
            POI_SNIPER: [
              {
                ticker: 'LYC',
                name: 'Lynas Rare Earths',
                price: 7.45,
                quant_score: 88.5,
                conviction: 'C:9',
                rsi: 57.2,
                macd: '+0.042',
                vol_mult: 1.85,
                vol_verified: true,
                status: '[C:9] SNIPER',
                priceSource: 'YAHOO_V8',
              },
            ],
            TIER_1: [],
            TIER_2: [],
            TIER_3: [],
            OPPORTUNITY_B: [],
          },
        });
      }
      if (path.includes('/api/v2/sentinel/status')) {
        return Promise.resolve({
          status: 'ONLINE_ACTIVE',
          is_running: true,
          events: [
            {
              timestamp: '2026-12-06T01:15:00Z',
              ticker: 'LYC',
              title: 'Live Sentinel Scan',
              message: 'Verified volume 1.85x with positive MACD slope.',
              status: 'ACTIVE',
            },
          ],
        });
      }
      return Promise.resolve({});
    });
  });

  it('uses -____ human-fill placeholders with zero hardcoded ASX: ticker prefixes in dropdown options', () => {
    renderWithQuery(<AICopilotView theme="dark" userSession={{ idToken: 'jwt-test', name: 'Paul' }} />);

    const dropdown = screen.getByTitle(/Choose from categorized institutional quant commands/i);
    const optionTexts = Array.from(dropdown.querySelectorAll('option')).map((o) => o.textContent || '');

    expect(optionTexts.some((t) => t.includes('Stage Marketable Limit BUY on -____'))).toBe(true);
    expect(optionTexts.some((t) => t.includes('Stage AI MON (Watchlist Monitor) on -____'))).toBe(true);
    expect(optionTexts.some((t) => t.includes('Stage Orderly Exit on -____'))).toBe(true);
    expect(optionTexts.some((t) => t.includes('Forensic Quant Audit on -____'))).toBe(true);

    // Zero hardcoded exchange-prefixed tickers in any dropdown option
    optionTexts.forEach((t) => {
      expect(t).not.toMatch(/ASX:[A-Z0-9]+/);
    });

    // Zero hardcoded synthetic ASX:PLS • ACCELERATING mock cards
    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toContain('ASX:PLS • ACCELERATING');
    expect(bodyText).not.toContain('1.42x');
  });

  it('prompts the human to replace -____ before executing a dropdown template directive', async () => {
    renderWithQuery(<AICopilotView theme="dark" userSession={{ idToken: 'jwt-test', name: 'Paul' }} />);

    const dropdown = screen.getByTitle(/Choose from categorized institutional quant commands/i);
    fireEvent.change(dropdown, { target: { value: 'cmd-stage-buy' } });

    const input = screen.getByPlaceholderText(/Ask Copilot:/i);
    expect(input.value).toContain('-____');
    expect(input.value).not.toMatch(/ASX:/);

    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(screen.getByText(/Fill In Ticker Symbol Before Executing/i)).toBeInTheDocument();
    });
  });

  it('renders live Sentinel events and live Radar targets instead of hardcoded PLS/BHP/WA1 mocks', async () => {
    renderWithQuery(<AICopilotView theme="dark" userSession={{ idToken: 'jwt-test', name: 'Paul' }} />);

    await waitFor(() => {
      expect(screen.getByText('Live Sentinel Scan')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Audit Top Sniper Targets'));

    await waitFor(() => {
      expect(screen.getAllByText(/LYC \(Lynas Rare Earths\)/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/\$7\.45/).length).toBeGreaterThanOrEqual(1);
    });

    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toContain('$2.85');
    expect(bodyText).not.toContain('$60.02');
  });
});
