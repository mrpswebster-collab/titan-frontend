import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TaxCgtView from '../../src/components/TaxCgtView';
import { apiClient } from '../../src/lib/apiClient';

vi.mock('../../src/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const MOCK_REPORT = {
  status: 'ok',
  sheet_id: 'GLOBAL',
  as_of_date: '2026-12-08',
  financial_year: 'FY2026-27',
  profile: {
    sheet_id: 'GLOBAL',
    jurisdiction: 'AU',
    entity_type: 'INDIVIDUAL',
    marginal_tax_rate: 0.37,
    parcel_method: 'MIN_TAX',
    wash_sale_window_days: 30,
    carry_forward_losses: 0,
    cpi_annual_assumption: 0.03,
    source: 'DATABASE',
  },
  summary: {
    open_lot_count: 1,
    total_cost_base: 4250,
    total_market_value: 5000,
    total_unrealized_gain: 750,
    estimated_tax_if_sold_today: 138.75,
    estimated_tax_post_2027_ref: 138.75,
    eligible_50_discount_lots: 1,
    approaching_12m_before_2027_07_01: 0,
    days_to_au_reform_2027_07_01: 205,
    wash_sale_alert_count: 0,
    harvest_candidate_count: 0,
  },
  lots: [
    {
      lot_code: 'BHP-1',
      ticker: 'BHP.AX',
      contract_date: '2025-01-15',
      remaining_qty: 100,
      cost_base: 4250,
      market_value: 5000,
      unrealized_gain: 750,
      is_long_term: true,
      days_to_12m: 0,
      estimated_tax_now: 138.75,
    },
  ],
  harvest_candidates: [],
  wash_sale_alerts: [],
};

function renderWithQuery(ui) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('TaxCgtView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.get.mockResolvedValue(MOCK_REPORT);
    apiClient.post.mockResolvedValue({ status: 'saved', profile: MOCK_REPORT.profile });
  });

  it('renders AU CGT dropdowns, auto-adjusts rate for SMSF, and saves profile', async () => {
    renderWithQuery(<TaxCgtView userSession={{ idToken: 'tok', sheetId: 'GLOBAL' }} theme="dark" />);

    expect(await screen.findByText(/AU \/ US Capital Gains Tax/i)).toBeTruthy();
    expect(await screen.findByText('BHP.AX')).toBeTruthy();

    const entitySelect = screen.getByLabelText(/Entity Type/i);
    fireEvent.change(entitySelect, { target: { value: 'SMSF' } });

    const exactRateInput = screen.getByLabelText(/Exact Tax Rate/i);
    expect(exactRateInput.value).toBe('0.15');

    const saveBtn = screen.getByRole('button', { name: /Save Tax Settings/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v2/tax/profile',
        expect.objectContaining({
          sheet_id: 'GLOBAL',
          jurisdiction: 'AU',
          entity_type: 'SMSF',
          marginal_tax_rate: 0.15,
          parcel_method: 'MIN_TAX',
        }),
        expect.any(Object)
      );
    });
  });
});
