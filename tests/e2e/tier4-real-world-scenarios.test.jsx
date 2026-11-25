import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../../src/App';
import {
  setTestUserSession,
  setupHermeticHarness,
  renderApp,
} from './mockHarness';

describe('Tier 4: Real-World Scenarios (End-to-End Multi-Step Workflows)', () => {
  let harness;

  beforeEach(() => {
    harness = setupHermeticHarness();
  });

  afterEach(() => {
    harness.restore();
  });

  // =========================================================================
  // SCENARIO 1: Complete Trade Runway Lifecycle
  // =========================================================================
  it('Scenario 1: Complete Trade Runway Lifecycle (Watchlist -> Runway -> Bell -> Scan -> AI Dossier -> 2% Chase Sizing -> Staged Order)', async () => {
    setTestUserSession({
      name: 'Alpha Quant Desk',
      startingCapital: 50000,
      currency: 'AUD',
    });

    renderApp();

    // 1. Verify user session active and exchange open
    expect(screen.getByText(/Your Time:/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/MARKET OPEN \(REGULAR\)/i)).toBeInTheDocument();
    });

    // 2. Launch Sequenced Trading Action Runway from top bar
    const runwayBtn = screen.getByTitle(/Launch Sequenced 4-Step Trading Action Runway/i);
    fireEvent.click(runwayBtn);

    // 3. Step 1: Market Bell & Exchange Telemetry
    expect(screen.getByText(/Sequenced Trading Action Runway/i)).toBeInTheDocument();
    expect(screen.getByText(/Step 1: Exchange Telemetry & Market Hours Verification/i)).toBeInTheDocument();
    expect(screen.getByText(/Tri-Timestamp Standard Active/i)).toBeInTheDocument();

    // 4. Proceed to Step 2: Kinematic Scan
    const nextBtn1 = screen.getByRole('button', { name: /Proceed to Next Step/i });
    fireEvent.click(nextBtn1);

    expect(screen.getByText(/Step 2: Coiled Spring Candidates/i)).toBeInTheDocument();
    // Select WA1 candidate
    const wa1Candidate = screen.getByText(/WA1 Resources Ltd/i);
    fireEvent.click(wa1Candidate);

    // 5. Proceed to Step 3: AI Geologist & Quant Dossier
    const nextBtn2 = screen.getByRole('button', { name: /Proceed to Next Step/i });
    fireEvent.click(nextBtn2);

    expect(screen.getByText(/Step 3: Autonomous AI Geologist & Quant Dossier/i)).toBeInTheDocument();
    expect(screen.getByText(/Kinematic Momentum Gate PASSED/i)).toBeInTheDocument();

    // 6. Proceed to Step 4: Parcel Sizing & Staging (with 2% chase cap)
    const nextBtn3 = screen.getByRole('button', { name: /Proceed to Next Step/i });
    fireEvent.click(nextBtn3);

    expect(screen.getByText(/Step 4: Parcel Staging & Sovereign Limit Routing/i)).toBeInTheDocument();
    expect(screen.getAllByText(/2% Slippage Cap/i).length).toBeGreaterThan(0);
    expect(screen.getByText('$14.79')).toBeInTheDocument();
    expect(screen.getByText(/capped at \$14\.79/i)).toBeInTheDocument();

    // 7. Transmit Marketable Limit Order
    const transmitBtn = screen.getByRole('button', { name: /TRANSMIT MARKETABLE LIMIT ORDER/i });
    fireEvent.click(transmitBtn);

    // 8. Order staged confirmation with WA1 and strictly clamped $14.79 AUD limit ceiling
    await waitFor(() => {
      expect(screen.getByText(/ORDER STAGED SUCCESSFULLY!/i)).toBeInTheDocument();
      expect(screen.getByText(/marketable limit ceiling/i)).toBeInTheDocument();
      expect(screen.getByText(/\$14\.79 AUD/i)).toBeInTheDocument();
    });

    // 9. Close runway modal and return to workspace
    const returnBtn = screen.getByRole('button', { name: /Return to Workspace/i });
    fireEvent.click(returnBtn);

    // 10. Verify workspace active and runway closed
    expect(screen.queryByText(/ORDER STAGED SUCCESSFULLY!/i)).not.toBeInTheDocument();
  });

  // =========================================================================
  // SCENARIO 2: Day-0 Signal Discovery to Staged Execution
  // =========================================================================
  it('Scenario 2: Day-0 Signal Discovery to Staged Execution (Portfolio -> Day Zero Tracker -> Kinematic Drawer -> Kelly Sizing -> Order Staging)', async () => {
    setTestUserSession({
      name: 'Alpha Quant Desk',
      startingCapital: 25000,
      currency: 'AUD',
    });

    renderApp();

    // 1. Navigate to Portfolio Holdings View
    const portfolioNavBtn = screen.getByRole('button', { name: /Portfolio Holdings/i });
    fireEvent.click(portfolioNavBtn);

    await waitFor(() => {
      expect(screen.getByText(/Total Net Equity/i)).toBeInTheDocument();
    });

    // 2. Toggle rolling sub-tab glider to "Day Zero Tracker"
    const dayZeroTrackerBtn = screen.getByTitle(/View Day Zero Tracker/i);
    fireEvent.click(dayZeroTrackerBtn);

    // 3. Verify Signal Inception ledger is displayed with historical records
    await waitFor(() => {
      expect(screen.getByText(/Day-0 Signal Inception & Lifetime Learning Tracker/i)).toBeInTheDocument();
      expect(screen.getAllByText('FAU').length).toBeGreaterThan(0);
    });

    // 4. Click on FAU row in the table to inspect in Kinematic Drawer
    const fauCell = screen.getAllByText('FAU').find(el => el.closest('tr'));
    expect(fauCell).toBeDefined();
    fireEvent.click(fauCell.closest('tr'));

    // 5. Drawer opens on Day-0 Post-Mortem tab
    await waitFor(() => {
      expect(screen.getByText(/Ticker Lifetime Post-Mortem Card/i)).toBeInTheDocument();
    });

    // 6. Switch to Tab 3 (AI Dossier & Kelly Order Execution Pad)
    const dossierTabBtn = screen.getByRole('button', { name: /3\./i });
    fireEvent.click(dossierTabBtn);

    // 7. Verify Kelly Sizing Calculator and 2% slippage cap enforcement
    expect(screen.getByText(/Kelly Criterion & Risk Sizing Calculator/i)).toBeInTheDocument();
    expect(screen.getByText(/2% Slippage Cap Enforced/i)).toBeInTheDocument();

    // 8. Stage Order via Kinematic Drawer
    const stageLimitBuyBtn = screen.getByRole('button', { name: /STAGE LIMIT BUY/i });
    fireEvent.click(stageLimitBuyBtn);

    // 9. Verify toast notification appears confirming staged limit buy
    await waitFor(() => {
      expect(screen.getByText(/ORDER STAGED:/i)).toBeInTheDocument();
      expect(screen.getByText(/2% Chase Cap enforced/i)).toBeInTheDocument();
    });
  });

  // =========================================================================
  // SCENARIO 3: Emergency Fleet Kill-Switch Activation & Cross-View Propagation
  // =========================================================================
  it('Scenario 3: Emergency Fleet Kill-Switch Activation & Cross-View Propagation (Portfolio -> Halt Active Node -> Verify Storage & Telemetry Bar Badge -> Cross-View Persistence)', async () => {
    setTestUserSession({
      role: 'SUPERADMIN',
      jwtClaims: { role: 'SUPERADMIN' },
    });

    renderApp();

    // 1. Initial telemetry: all fleet nodes operating
    expect(screen.getByText(/All Fleet Nodes Operating/i)).toBeInTheDocument();

    // 2. Navigate to Portfolio Holdings View
    const portfolioNavBtn = screen.getByRole('button', { name: /Portfolio Holdings/i });
    fireEvent.click(portfolioNavBtn);

    // 3. Switch ledger dropdown to pennymines-workbook
    await waitFor(() => {
      expect(screen.getByRole('option', { name: /pennymines_/i })).toBeInTheDocument();
    });

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'pennymines-workbook' } });

    // 4. Engage Emergency Halt on active node
    const haltBtn = await screen.findByRole('button', { name: /Emergency Halt Active Node/i });
    fireEvent.click(haltBtn);

    // Notify storage listener
    window.dispatchEvent(new Event('storage'));

    // 5. Verify local storage updated with halted workbook ID
    const storedHalted = JSON.parse(window.localStorage.getItem('titan_emergency_stopped_workbooks') || '[]');
    expect(storedHalted).toContain('pennymines-workbook');

    // 6. Verify top DualClockTelemetryBar displays halted count badge
    await waitFor(() => {
      expect(screen.getByText(/1 Workbook\(s\) Emergency Stopped/i)).toBeInTheDocument();
    });

    // 7. Switch to Scanner view using text anchor and verify halt badge persists
    const scannerNavBtn = screen.getByText('Trade & Scanner').closest('button');
    fireEvent.click(scannerNavBtn);

    expect(screen.getByText(/1 Workbook\(s\) Emergency Stopped/i)).toBeInTheDocument();

    // 8. Return to Portfolio view and unhalt node to restore fleet operations
    const returnPortfolioBtn = screen.getByText('Portfolio Holdings').closest('button');
    fireEvent.click(returnPortfolioBtn);

    const resumeBtn = await screen.findByRole('button', { name: /Resume Engine Operations/i });
    fireEvent.click(resumeBtn);

    // Notify storage listener
    window.dispatchEvent(new Event('storage'));

    // 9. Storage and telemetry are restored to active operating state
    await waitFor(() => {
      expect(screen.getByText(/All Fleet Nodes Operating/i)).toBeInTheDocument();
    });
  });

  // =========================================================================
  // SCENARIO 4: Security Breach Isolation & Session Teardown
  // =========================================================================
  it('Scenario 4: Security Breach Isolation & Session Teardown (Active Session -> Logout Triggered -> Storage & Cache Purged -> Enclave Gate Enforced)', async () => {
    setTestUserSession({
      name: 'Officer J. Thorne',
      email: 'j.thorne@titan.quant',
      tenantId: 'TENANT-QUARANTINE-01',
    });

    renderApp();

    // 1. Session is active and authenticated
    expect(screen.getByText(/Your Time:/i)).toBeInTheDocument();
    expect(screen.queryByText(/Titan Institutional Terminal/i)).not.toBeInTheDocument();

    // 2. Open Security Threat Enclave to inspect perimeter status
    const securityBtn = screen.getAllByTitle(/Open Zero-Trust Security Threat Enclave/i)[0];
    fireEvent.click(securityBtn);

    expect(screen.getByText(/TITAN Zero-Trust Security Threat Enclave/i)).toBeInTheDocument();
    expect(screen.getByText(/Rule 19 Isolation/i)).toBeInTheDocument();

    // 3. Trigger immediate cryptographic session teardown via Logout
    const logoutBtn = screen.getByTitle(/Logout of Titan Institutional Enclave/i);
    fireEvent.click(logoutBtn);

    // 4. Verify all session artifacts are purged from localStorage
    await waitFor(() => {
      expect(window.localStorage.getItem('titan_user_session')).toBeNull();
      // User is immediately gated by the Institutional Access Gate
      expect(screen.getByText(/Titan Institutional Terminal/i)).toBeInTheDocument();
      expect(screen.getByText(/AUTHENTICATED ENCLAVE GATE/i)).toBeInTheDocument();
    });

    // 5. Direct access to protected workspaces is blocked
    expect(screen.queryByText(/Trade & Scanner/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Portfolio Holdings/i)).not.toBeInTheDocument();
  });
});
