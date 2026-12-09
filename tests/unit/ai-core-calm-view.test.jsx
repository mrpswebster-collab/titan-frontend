import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AICoreCalmView from '../../src/components/AICoreCalmView';

const mockUseFleetPortfolio = vi.fn();

vi.mock('../../src/hooks', () => ({
  useFleetPortfolio: (...args) => mockUseFleetPortfolio(...args),
}));

describe('AICoreCalmView (Anti-Dopamine Calm Mode)', () => {
  beforeEach(() => {
    mockUseFleetPortfolio.mockReset();
  });

  it('renders Zero-Fake-Data empty state when no live holdings or radar targets exist', () => {
    mockUseFleetPortfolio.mockReturnValue({
      holdings: [],
      workbooks: [{ sheet_id: 'wb1' }],
      isLoading: false,
      refetch: vi.fn(),
    });

    render(<AICoreCalmView radarData={{}} exchangeData={{ status: 'OPEN' }} activeExchange="ASX" />);
    expect(screen.getByTestId('ai-core-empty-state')).toBeTruthy();
    expect(screen.getByText(/ZERO OPEN EXPOSURE/i)).toBeTruthy();
  });

  it('renders live holdings with shielded/drawdown rings and high-conviction targets', () => {
    mockUseFleetPortfolio.mockReturnValue({
      holdings: [
        { ticker: 'ASX:BHP', entry_price: 40.0, live_price: 44.0, pnl_pct: 10.0, market_value: 4400 },
        { ticker: 'ASX:PLS', entry_price: 3.0, live_price: 2.7, pnl_pct: -10.0, market_value: 2700 },
      ],
      workbooks: [{ sheet_id: 'wb1' }],
      isLoading: false,
      refetch: vi.fn(),
    });

    const onInspect = vi.fn();
    render(
      <AICoreCalmView
        radarData={{
          tier_1: [{ ticker: 'ASX:LTR', price: 1.25, status: 'SNIPER [C:9]', conviction: 'C:9' }],
        }}
        exchangeData={{ status: 'OPEN' }}
        activeExchange="ASX"
        onInspectTicker={onInspect}
      />
    );

    expect(screen.getByTestId('ai-core-node-BHP')).toBeTruthy();
    expect(screen.getByTestId('ai-core-node-PLS')).toBeTruthy();
    expect(screen.getByTestId('ai-core-node-LTR')).toBeTruthy();

    fireEvent.click(screen.getByTestId('ai-core-node-LTR'));
    expect(screen.getByTestId('ai-core-selected-card').textContent).toContain('ORDER / TARGET');

    fireEvent.click(screen.getByText(/Inspect Kinematics/i));
    expect(onInspect).toHaveBeenCalledTimes(1);
  });
});
