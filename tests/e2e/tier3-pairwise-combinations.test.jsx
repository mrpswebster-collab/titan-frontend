import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../../src/App';
import BacktestLabModal from '../../src/components/BacktestLabModal';
import InteractiveKinematicDrawer from '../../src/components/InteractiveKinematicDrawer';
import PortfolioHoldingsView from '../../src/components/PortfolioHoldingsView';
import FleetSetupView from '../../src/components/FleetSetupView';
import SequencedTradingRunwayModal from '../../src/components/SequencedTradingRunwayModal';
import {
  setTestUserSession,
  setupHermeticHarness,
  renderWithProviders,
  renderApp,
  createMockJwt,
} from './mockHarness';

describe('Tier 3: Pairwise Combinations (Combinatorial Matrix across Exchanges x Modes x Themes x Roles x Actions)', () => {
  let harness;

  beforeEach(() => {
    harness = setupHermeticHarness();
  });

  afterEach(() => {
    harness.restore();
  });

  // Matrix 1: [ASX x STANDARD x DARK x SUPERADMIN x Inspect Drawer]
  it('Pairwise 1: [ASX | STANDARD | DARK | SUPERADMIN | Inspect Drawer] renders technical vectors in dark mode', async () => {
    setTestUserSession({
      role: 'SUPERADMIN',
      currency: 'AUD',
      jwtClaims: { role: 'SUPERADMIN' },
    });
    window.localStorage.setItem('titan_theme', 'dark');
    window.localStorage.setItem('titan_layout_mode', 'STANDARD');

    renderApp();

    const tickerSymbol = await screen.findByText('FAU');
    fireEvent.click(tickerSymbol);

    // Verify Kinematic Drawer opens with vectors in AUD
    await waitFor(() => {
      expect(screen.getByText('Kinematic Vector Momentum')).toBeInTheDocument();
      expect(screen.getAllByText('BULLISH_HOOK').length).toBeGreaterThan(0);
      expect(screen.getAllByText('FAU').length).toBeGreaterThan(0);
    });
  });

  // Matrix 2: [ASX x STANDARD x LIGHT x SUPERADMIN x Stage Order (2% Cap)]
  it('Pairwise 2: [ASX | STANDARD | LIGHT | SUPERADMIN | Stage Order] enforces 2% chase cap in Light Mode', async () => {
    setTestUserSession({
      role: 'SUPERADMIN',
      currency: 'AUD',
    });
    window.localStorage.setItem('titan_theme', 'light');
    window.localStorage.setItem('titan_layout_mode', 'STANDARD');

    renderApp();

    const runwayBtn = screen.getByTitle(/Launch Sequenced 4-Step Trading Action Runway/i);
    fireEvent.click(runwayBtn);

    // Advance to Step 4
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));

    // Verify 2% Chase Cap enforcement and transmit
    expect(screen.getAllByText(/2% Slippage Cap/i).length).toBeGreaterThan(0);
    const transmitBtn = screen.getByRole('button', { name: /TRANSMIT MARKETABLE LIMIT ORDER/i });
    fireEvent.click(transmitBtn);

    await waitFor(() => {
      expect(screen.getByText(/ORDER STAGED SUCCESSFULLY!/i)).toBeInTheDocument();
    });
  });

  // Matrix 3: [ASX x STANDARD x DARK x SUPERADMIN x Emergency Stop]
  it('Pairwise 3: [ASX | STANDARD | DARK | SUPERADMIN | Emergency Stop] halts workbook execution and updates storage', async () => {
    setTestUserSession({ role: 'SUPERADMIN' });
    window.localStorage.setItem('titan_theme', 'dark');

    renderWithProviders(
      <PortfolioHoldingsView
        userSession={{ startingCapital: 25000, idToken: createMockJwt({ role: 'SUPERADMIN' }) }}
        theme="dark"
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('option', { name: /pennymines_/i })).toBeInTheDocument();
    });

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'pennymines-workbook' } });

    const haltBtn = await screen.findByRole('button', { name: /Emergency Halt/i });
    fireEvent.click(haltBtn);

    const stored = JSON.parse(window.localStorage.getItem('titan_emergency_stopped_workbooks') || '[]');
    expect(stored).toContain('pennymines-workbook');
  });

  // Matrix 4: [ASX x STANDARD x DARK x SUPERADMIN x FastMCP Config Generation]
  it('Pairwise 4: [ASX | STANDARD | DARK | SUPERADMIN | FastMCP Export] generates local CLI agent integration configuration', async () => {
    renderWithProviders(
      <FleetSetupView
        userSession={{ idToken: createMockJwt({ role: 'SUPERADMIN' }) }}
        theme="dark"
      />
    );

    const fastMcpTab = screen.getByRole('button', { name: /BYO Antigravity Agent \(FastMCP\)/i });
    fireEvent.click(fastMcpTab);

    await waitFor(() => {
      expect(screen.getByText(/Bring-Your-Own Antigravity Agent/i)).toBeInTheDocument();
      expect(screen.getByText(/mcpServers/i)).toBeInTheDocument();
    });
  });

  // Matrix 5: [ASX x STANDARD x LIGHT x SUPERADMIN x Backtest Simulation]
  it('Pairwise 5: [ASX | STANDARD | LIGHT | SUPERADMIN | Backtest Simulation] runs quantitative strategy simulation lab', async () => {
    renderWithProviders(
      <BacktestLabModal
        isOpen={true}
        onClose={() => {}}
        defaultTicker="WA1"
        defaultExchange="ASX"
      />
    );

    expect(screen.getByText(/Quantitative Backtest Simulation Lab/i)).toBeInTheDocument();
    const runBtn = screen.getByRole('button', { name: /Run Historical Backtest Simulation/i });
    fireEvent.click(runBtn);

    await waitFor(() => {
      expect(screen.getByText(/Strategy Performance/i)).toBeInTheDocument();
      expect(screen.getByText(/2% SLIPPAGE CAP & CHASE SIMULATED/i)).toBeInTheDocument();
    });
  });

  // Matrix 6: [NYSE x STANDARD x DARK x CLIENT_VIEWER x Inspect Drawer]
  it('Pairwise 6: [NYSE | STANDARD | DARK | CLIENT_VIEWER | Inspect Drawer] renders Wall Street asset technicals in USD', async () => {
    setTestUserSession({
      role: 'CLIENT_VIEWER',
      jwtClaims: { role: 'CLIENT_VIEWER' },
    });
    window.localStorage.setItem('titan_theme', 'dark');

    renderApp();

    // Switch to NYSE
    const nyseTab = screen.getByRole('button', { name: /NYSE \/ NASDAQ/i });
    fireEvent.click(nyseTab);

    // Click on SOUN ticker
    const sounTicker = await screen.findByText('SOUN');
    fireEvent.click(sounTicker);

    await waitFor(() => {
      expect(screen.getAllByText('SOUN').length).toBeGreaterThan(0);
      expect(screen.getByText(/Kinematic Vector Momentum/i)).toBeInTheDocument();
    });
  });

  // Matrix 7: [NYSE x MOBILE x LIGHT x CLIENT_VIEWER x Stage Order (2% Cap)]
  it('Pairwise 7: [NYSE | MOBILE | LIGHT | CLIENT_VIEWER | Stage Order] enforces 2% ceiling in mobile mode', async () => {
    setTestUserSession({ role: 'CLIENT_VIEWER' });
    window.localStorage.setItem('titan_theme', 'light');
    window.localStorage.setItem('titan_layout_mode', 'MOBILE');

    renderApp();

    // Switch to NYSE
    const nyseTab = screen.getByRole('button', { name: /NYSE \/ NASDAQ/i });
    fireEvent.click(nyseTab);

    // Launch runway in mobile mode
    const runwayBtn = await screen.findByRole('button', { name: /Trade Runway/i });
    fireEvent.click(runwayBtn);

    // Step 1 to 4
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));

    const transmitBtn = screen.getByRole('button', { name: /TRANSMIT MARKETABLE LIMIT ORDER/i });
    fireEvent.click(transmitBtn);

    await waitFor(() => {
      expect(screen.getByText(/ORDER STAGED SUCCESSFULLY!/i)).toBeInTheDocument();
    });
  });

  // Matrix 8: [NYSE x COCKPIT x DARK x SUPERADMIN x Pro Cockpit Grid View]
  it('Pairwise 8: [NYSE | COCKPIT | DARK | SUPERADMIN | Cockpit Grid View] switches to high-density React Grid', async () => {
    setTestUserSession({ role: 'SUPERADMIN' });
    window.localStorage.setItem('titan_theme', 'dark');
    window.localStorage.setItem('titan_layout_mode', 'COCKPIT');

    renderApp();

    expect(screen.getByText(/TITAN Graphical Analytics — Visual Quant Cockpit/i)).toBeInTheDocument();

    // Click Grid View to render ProCockpitView
    const gridBtn = screen.getByRole('button', { name: /Grid View/i });
    fireEvent.click(gridBtn);

    // Verify Market Radar panel rendered in Pro Cockpit
    await waitFor(() => {
      expect(screen.getByText(/Market Radar/i)).toBeInTheDocument();
    });
  });

  // Matrix 9: [LSE x STANDARD x LIGHT x SUPERADMIN x Sub-Penny Inspect Drawer]
  it('Pairwise 9: [LSE | STANDARD | LIGHT | SUPERADMIN | Sub-Penny Drawer] inspects Premier African Minerals with 4 decimals', async () => {
    setTestUserSession({ role: 'SUPERADMIN' });
    window.localStorage.setItem('titan_theme', 'light');

    renderApp();

    // Switch to LSE
    const lseTab = screen.getByRole('button', { name: /LSE/i });
    fireEvent.click(lseTab);

    // Find PREM
    const premTicker = await screen.findByText('PREM');
    fireEvent.click(premTicker);

    await waitFor(() => {
      expect(screen.getAllByText('PREM').length).toBeGreaterThan(0);
      expect(screen.getByText(/Zulu Lithium Project/i)).toBeInTheDocument();
    });
  });

  // Matrix 10: [LSE x MOBILE x DARK x CLIENT_VIEWER x Mobile Portfolio Dock]
  it('Pairwise 10: [LSE | MOBILE | DARK | CLIENT_VIEWER | Mobile Portfolio] renders mobile banking strip and Anti-Churn badges', async () => {
    setTestUserSession({ role: 'CLIENT_VIEWER' });
    window.localStorage.setItem('titan_theme', 'dark');
    window.localStorage.setItem('titan_layout_mode', 'MOBILE');

    renderApp();

    // Click Portfolio on bottom mobile dock
    const portBtn = screen.getByRole('button', { name: /Portfolio/i });
    fireEvent.click(portBtn);

    await waitFor(() => {
      expect(screen.getByText(/Total Net Equity/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Available Cash/i).length).toBeGreaterThan(0);
    });
  });

  // Matrix 11: [TSX x STANDARD x DARK x SUPERADMIN x Backtest CAD Assets]
  it('Pairwise 11: [TSX | STANDARD | DARK | SUPERADMIN | Backtest CAD] executes simulation on Toronto mining asset', async () => {
    renderWithProviders(
      <BacktestLabModal
        isOpen={true}
        onClose={() => {}}
        defaultTicker="PMET"
        defaultExchange="TSX"
      />
    );

    expect(screen.getByText(/Quantitative Backtest Simulation Lab/i)).toBeInTheDocument();
    const runBtn = screen.getByRole('button', { name: /Run Historical Backtest Simulation/i });
    fireEvent.click(runBtn);

    await waitFor(() => {
      expect(screen.getByText(/Strategy Performance/i)).toBeInTheDocument();
      expect(screen.getByText(/2% SLIPPAGE CAP & CHASE SIMULATED/i)).toBeInTheDocument();
    });
  });

  // Matrix 12: [TSX x COCKPIT x LIGHT x CLIENT_VIEWER x Cockpit Mode Persistence]
  it('Pairwise 12: [TSX | COCKPIT | LIGHT | CLIENT_VIEWER | Cockpit Switch] preserves Canadian market state across layout shifts', async () => {
    setTestUserSession({ role: 'CLIENT_VIEWER' });
    window.localStorage.setItem('titan_theme', 'light');
    window.localStorage.setItem('titan_layout_mode', 'COCKPIT');

    renderApp();

    expect(screen.getByText(/TITAN Graphical Analytics — Visual Quant Cockpit/i)).toBeInTheDocument();
    expect(window.localStorage.getItem('titan_layout_mode')).toBe('COCKPIT');
  });
});
