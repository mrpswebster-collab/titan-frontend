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

describe('V157.13 Autonomous Email Intelligence in AICopilotView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.get.mockImplementation((path) => {
      if (path.includes('/api/v2/portfolio/fleet')) {
        return Promise.resolve({
          workbooks: [{ id: 'ALL', name: 'Consolidated ASX', equity: 60000, cash: 25000, openPositions: 2, wins: 3, losses: 1 }],
          holdings: [],
        });
      }
      if (path.includes('/api/v2/intelligence/learning-summary')) {
        return Promise.resolve({
          status: 'ok',
          inception: { total_tracked: 10 },
          calibrator: { resolved_samples: 4, min_sample_overall: 30, min_sample_chandelier: 50 },
          fleet_closed: { wins: 3, losses: 1, total_closed_trades: 4, win_rate_pct: 75.0 },
          lessons: ['Verified volume outperforms unverified volume.'],
        });
      }
      if (path.includes('/api/v2/intel/recent')) {
        return Promise.resolve({
          status: 'ok',
          source: 'LIVE_RENDER_RAM',
          count: 1,
          events: [
            {
              message_id: 'm-1',
              ticker: 'ASX:WDS',
              severity: 'CRITICAL',
              direction: 'BEARISH',
              catalyst_type: 'RATING_DOWNGRADE',
              final_verdict: 'HOLD_ANTI_CHOKE_SHIELD',
            },
          ],
        });
      }
      if (path.includes('/api/v2/intel/final-reports')) {
        return Promise.resolve({
          status: 'ok',
          source: 'LIVE_RENDER_RAM',
          count: 1,
          final_reports: [
            {
              ticker: 'ASX:WDS',
              silo: '100_ASX',
              priority: 'CRITICAL',
              sentiment: 'BEARISH',
              catalyst_type: 'RATING_DOWNGRADE',
              is_active_holding: true,
              final_verdict: 'HOLD_ANTI_CHOKE_SHIELD',
              rationale: 'Rule 42 Anti-Choke active on +11.1% winner.',
            },
          ],
        });
      }
      return Promise.resolve({});
    });
  });

  it('displays LIVE RENDER badge, live counts, and renders Email Intel report card on quick button click', async () => {
    renderWithQuery(<AICopilotView theme="dark" userSession={{ idToken: 'jwt-test', name: 'Paul' }} />);

    await waitFor(() => {
      expect(screen.getByText('LIVE RENDER')).toBeInTheDocument();
      expect(screen.getByText('1 catalysts')).toBeInTheDocument();
      expect(screen.getByText('1 final reports')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Email Intel (V157.13)'));

    await waitFor(() => {
      expect(screen.getByText(/V157\.13 Autonomous Email Intelligence & Final Ticker Reports/)).toBeInTheDocument();
      expect(screen.getByText(/ASX:WDS \[HOLD_ANTI_CHOKE_SHIELD\]/)).toBeInTheDocument();
    });
  });

  it('renders STANDBY state cleanly with zero synthetic rows when unauthenticated', async () => {
    renderWithQuery(<AICopilotView theme="dark" userSession={null} />);

    expect(screen.getByText('STANDBY')).toBeInTheDocument();
    expect(screen.getByText('0 catalysts')).toBeInTheDocument();
    expect(screen.getByText('0 final reports')).toBeInTheDocument();
  });
});
