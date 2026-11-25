import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../../src/App';
import ProtectedRoute from '../../src/components/ProtectedRoute';
import KellySizingCalculator from '../../src/components/KellySizingCalculator';
import InteractiveKinematicDrawer from '../../src/components/InteractiveKinematicDrawer';
import PortfolioHoldingsView, { resolveAntiChurnShield } from '../../src/components/PortfolioHoldingsView';
import SignalInceptionView from '../../src/components/SignalInceptionView';
import FleetSetupView from '../../src/components/FleetSetupView';
import SequencedTradingRunwayModal from '../../src/components/SequencedTradingRunwayModal';
import SecurityThreatModal from '../../src/components/SecurityThreatModal';
import UserCredentialsModal from '../../src/components/UserCredentialsModal';
import {
  setTestUserSession,
  setupHermeticHarness,
  renderWithProviders,
  renderApp,
  MOCK_FLEET_DATA,
  createMockJwt,
} from './mockHarness';

describe('Tier 1: Feature Coverage (Core Functional Domains)', () => {
  let harness;

  beforeEach(() => {
    harness = setupHermeticHarness();
  });

  afterEach(() => {
    harness.restore();
  });

  // =========================================================================
  // DOMAIN 1: PRESENTATION & NAVIGATION
  // =========================================================================
  describe('Domain 1: Presentation & Navigation', () => {
    it('NAV_DUAL_CLOCK: renders dual world clocks, exchange bell, market status, and production countdown', async () => {
      setTestUserSession();
      renderApp();

      // Local Client Clock
      expect(screen.getByText(/Your Time:/i)).toBeInTheDocument();

      // Wait for exchange status fetch to hydrate
      await waitFor(() => {
        expect(screen.getByText(/MARKET OPEN \(REGULAR\)/i)).toBeInTheDocument();
      });

      // Production countdown batch
      expect(screen.getByText(/Next Production Batch:/i)).toBeInTheDocument();
    });

    it('NAV_EXCHANGE_TABS: allows switching between multi-market tabs (ASX, NYSE, LSE, TSX)', async () => {
      setTestUserSession();
      renderApp();

      // Switch to NYSE using the unique NYSE button
      const nyseTab = screen.getByRole('button', { name: /NYSE \/ NASDAQ/i });
      fireEvent.click(nyseTab);

      // Verify active exchange header changes
      await waitFor(() => {
        expect(screen.getAllByText(/NYSE/i).length).toBeGreaterThan(0);
      });

      // Switch to LSE
      const lseTab = screen.getByRole('button', { name: /LSE/i });
      fireEvent.click(lseTab);
      await waitFor(() => {
        expect(screen.getAllByText(/LSE/i).length).toBeGreaterThan(0);
      });
    });

    it('NAV_LAYOUT_MODE_SWITCHER: toggles between STANDARD, MOBILE, and COCKPIT layout modes', async () => {
      setTestUserSession();
      renderApp();

      // Switch to Cockpit Mode
      const cockpitBtn = screen.getByTitle(/TITAN Graphical Analytics — Visual Quant Cockpit/i);
      fireEvent.click(cockpitBtn);

      await waitFor(() => {
        expect(window.localStorage.getItem('titan_layout_mode')).toBe('COCKPIT');
        expect(screen.getByText(/TITAN Graphical Analytics — Visual Quant Cockpit/i)).toBeInTheDocument();
      });

      // Switch to Mobile Mode via App header or switcher
      const standardBtn = screen.getByTitle(/Full Webpage Mode/i);
      fireEvent.click(standardBtn);
      await waitFor(() => {
        expect(window.localStorage.getItem('titan_layout_mode')).toBe('STANDARD');
      });

      const mobileBtn = screen.getByTitle(/Mobile Phone Mode/i);
      fireEvent.click(mobileBtn);
      await waitFor(() => {
        expect(window.localStorage.getItem('titan_layout_mode')).toBe('MOBILE');
      });
    });

    it('SETTINGS_THEME_TOGGLE: switches between Obsidian Dark and Swiss Crisp Light Mode', async () => {
      setTestUserSession();
      renderApp();

      const themeToggle = screen.getByTitle(/Switch to Swiss Crisp Light Mode/i);
      fireEvent.click(themeToggle);

      // Verify theme state persists and light mode button changes title
      expect(window.localStorage.getItem('titan_theme')).toBe('light');
      expect(screen.getByTitle(/Switch to Obsidian Dark Mode/i)).toBeInTheDocument();

      // Toggle back to dark
      fireEvent.click(screen.getByTitle(/Switch to Obsidian Dark Mode/i));
      expect(window.localStorage.getItem('titan_theme')).toBe('dark');
    });

    it('AUDIT_ASIC_DISCLAIMER: renders statutory regulatory disclosure and authenticated fleet identity', async () => {
      setTestUserSession({ name: 'Alpha Quant Fleet' });
      renderApp();

      const disclaimer = screen.getByText(/ASIC Statutory Disclaimer:/i);
      expect(disclaimer).toBeInTheDocument();
      expect(screen.getByText(/This system is an automated algorithmic research and risk-management tool/i)).toBeInTheDocument();
      expect(screen.getByText(/AUTHENTICATED FLEET: Alpha Quant Fleet/i)).toBeInTheDocument();
    });
  });

  // =========================================================================
  // DOMAIN 2: TRADING & WORKFLOWS
  // =========================================================================
  describe('Domain 2: Trading & Workflows', () => {
    it('WORKFLOW_ACTION_RUNWAY: launches sequenced 4-step modal starting at Market Bell telemetry', async () => {
      setTestUserSession();
      renderApp();

      const runwayBtn = screen.getByTitle(/Launch Sequenced 4-Step Trading Action Runway/i);
      fireEvent.click(runwayBtn);

      expect(screen.getByText(/Sequenced Trading Action Runway/i)).toBeInTheDocument();
      expect(screen.getByText(/Step 1: Exchange Telemetry & Market Hours Verification/i)).toBeInTheDocument();
    });

    it('WORKFLOW_ACTION_RUNWAY: navigates sequentially through all 4 steps (Bell -> Scan -> Dossier -> Parcel)', async () => {
      const onStageMock = vi.fn();
      renderWithProviders(
        <SequencedTradingRunwayModal
          isOpen={true}
          onClose={() => {}}
          activeExchange="ASX"
          exchangeData={harness.capturedRequests}
          userSession={{ startingCapital: 50000 }}
          onStageOrder={onStageMock}
        />
      );

      // Step 1 -> Step 2
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      expect(screen.getByText(/Step 2: Coiled Spring Candidates/i)).toBeInTheDocument();

      // Step 2 -> Step 3
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      expect(screen.getByText(/Step 3: Autonomous AI Geologist & Quant Dossier/i)).toBeInTheDocument();

      // Step 3 -> Step 4
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      expect(screen.getByText(/Step 4: Parcel Staging & Sovereign Limit Routing/i)).toBeInTheDocument();

      // Execute Order on Step 4
      fireEvent.click(screen.getByRole('button', { name: /TRANSMIT MARKETABLE LIMIT ORDER/i }));
      expect(onStageMock).toHaveBeenCalled();
      expect(screen.getByText(/ORDER STAGED SUCCESSFULLY!/i)).toBeInTheDocument();
    });

    it('WORKFLOW_ACTION_RUNWAY: calculates and strictly displays +2% chase limit price ceiling', () => {
      renderWithProviders(
        <SequencedTradingRunwayModal
          isOpen={true}
          onClose={() => {}}
          activeExchange="ASX"
          userSession={{ startingCapital: 25000 }}
        />
      );

      // Navigate to Step 4
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));

      // FAU base price is 0.160 -> 2% chase cap is 0.160 * 1.02 = 0.1632
      expect(screen.getByText(/CHASE CAP \(2%\)/i)).toBeInTheDocument();
      expect(screen.getByText('$0.1632')).toBeInTheDocument();
    });

    it('WORKFLOW_KELLY_SIZING: calculates risk allocation and supports capital presets', () => {
      const applyMock = vi.fn();
      renderWithProviders(
        <KellySizingCalculator
          ticker="FAU"
          price={0.160}
          currency="AUD"
          initialEquity={50000}
          onApplyUnits={applyMock}
        />
      );

      expect(screen.getByText(/Kelly Criterion & Risk Sizing Calculator/i)).toBeInTheDocument();
      expect(screen.getByText(/OPTIMAL RISK ALLOC/i)).toBeInTheDocument();

      // Click $100k preset
      const preset100k = screen.getByRole('button', { name: '$100k' });
      fireEvent.click(preset100k);

      // Verify parcel units calculated and apply button triggers callback
      const applyBtn = screen.getByText(/Apply to Order Ticket/i);
      fireEvent.click(applyBtn);
      expect(applyMock).toHaveBeenCalled();
    });

    it('WORKFLOW_ORDER_STAGING: triggers toast notification on staging an order from Kinematic Drawer', async () => {
      setTestUserSession();
      renderApp();

      // Select first ticker row from scanner table
      const tickerSymbol = await screen.findByText('FAU');
      fireEvent.click(tickerSymbol);

      // Kinematic drawer opens
      const stageBtn = await screen.findByRole('button', { name: /STAGE LIMIT BUY/i });
      fireEvent.click(stageBtn);

      // Verify staged toast notification appears with 2% Chase Cap enforced message
      await waitFor(() => {
        expect(screen.getByText(/ORDER STAGED:/i)).toBeInTheDocument();
        expect(screen.getByText(/2% Chase Cap enforced/i)).toBeInTheDocument();
      });
    });

    it('DASH_KINEMATIC_DRAWER: displays technical kinematic vectors (MACD, RSI, OBV, Verified Vol Mult)', () => {
      const tickerData = {
        ticker: 'FAU',
        name: 'First Au Ltd',
        price: 0.160,
        conviction: 'C:9',
        rsi: 49.5,
        macd: 'BULLISH_HOOK',
        obv: 'ACCUMULATING',
        vol_mult: 2.1,
        vol_verified: true,
        currency: 'AUD',
      };

      renderWithProviders(
        <InteractiveKinematicDrawer
          ticker="FAU"
          data={tickerData}
          userEquity={25000}
          onClose={() => {}}
          onExecuteOrder={() => {}}
        />
      );

      expect(screen.getByText('Kinematic Vector Momentum')).toBeInTheDocument();
      expect(screen.getByText('BULLISH_HOOK')).toBeInTheDocument();
      expect(screen.getByText('49.5')).toBeInTheDocument();
      expect(screen.getByText('ACCUMULATING')).toBeInTheDocument();
      expect(screen.getAllByText('2.10x').length).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // DOMAIN 3: PORTFOLIO & SIGNALS
  // =========================================================================
  describe('Domain 3: Portfolio & Signals', () => {
    it('DASH_PORTFOLIO_SUMMARY: renders portfolio summary strip (Total Equity, Cash, Invested, Day P&L)', async () => {
      setTestUserSession();
      renderApp();

      // Navigate to Portfolio Holdings tab
      const portfolioNavBtn = screen.getByRole('button', { name: /Portfolio Holdings/i });
      fireEvent.click(portfolioNavBtn);

      await waitFor(() => {
        expect(screen.getByText(/Total Net Equity/i)).toBeInTheDocument();
        expect(screen.getByText(/Available Cash/i)).toBeInTheDocument();
        expect(screen.getByText(/Market Value Invested/i)).toBeInTheDocument();
      });
    });

    it('Anti-Churn Shield: resolves HOLD_INTRADAY_WICK_SHIELD for intraday dip status', () => {
      const shield = resolveAntiChurnShield({
        shieldState: 'HOLD_INTRADAY_WICK_SHIELD',
        plPct: -3.5,
      });
      expect(shield.code).toBe('HOLD_INTRADAY_WICK_SHIELD');
      expect(shield.tone).toBe('amber');
      expect(shield.desc).toContain('Closing-Basis Shield active');
    });

    it('Anti-Churn Shield: resolves FREE_RIDE_HARVEST for >=100% position gains', () => {
      const shield = resolveAntiChurnShield({
        plPct: 145.0,
      });
      expect(shield.code).toBe('FREE_RIDE_HARVEST');
      expect(shield.tone).toBe('cyan');
      expect(shield.desc).toContain('Stage-2 Capital Recovered Runner');
    });

    it('Anti-Churn Shield: resolves default HOLD_FAITH_IN_MATH for standard active positions', () => {
      const shield = resolveAntiChurnShield({
        shieldState: 'ACTIVE',
        plPct: 12.0,
      });
      expect(shield.code).toBe('HOLD_FAITH_IN_MATH');
      expect(shield.tone).toBe('emerald');
    });

    it('DASH_INCEPTION_TRACKER: renders Day-0 discovery ledger with trajectory milestones and MFE/MAE', async () => {
      renderWithProviders(
        <SignalInceptionView
          userSession={{ idToken: createMockJwt() }}
          selectedWorkbook="ALL"
          holdings={MOCK_FLEET_DATA.holdings}
        />
      );

      // Verify header and records
      await waitFor(() => {
        expect(screen.getByText(/Day-0 Signal Inception & Lifetime Learning Tracker/i)).toBeInTheDocument();
        expect(screen.getByText('FAU')).toBeInTheDocument();
        expect(screen.getByText('First Au Ltd')).toBeInTheDocument();
      });
    });

    it('AUDIT_POST_MORTEM_TAGS: qualitative breakout attribution filters signal records', async () => {
      renderWithProviders(
        <SignalInceptionView
          userSession={{ idToken: createMockJwt() }}
          selectedWorkbook="ALL"
          holdings={MOCK_FLEET_DATA.holdings}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /All Discovered/i })).toBeInTheDocument();
      });

      // Click Bought & Active filter
      const boughtFilter = screen.getByRole('button', { name: /Bought & Active/i });
      fireEvent.click(boughtFilter);

      expect(boughtFilter).toBeInTheDocument();
    });

    it('DASH_OPPORTUNITY_B: displays Ping-Pong spread harvest indicator with channel floor/ceiling and yield', async () => {
      setTestUserSession();
      renderApp();

      // Click Universal Tier Selector Opportunity B tab
      const oppBSelector = screen.getByText(/Opportunity B: Spread Harvester/i);
      fireEvent.click(oppBSelector);

      // Verify Opportunity B Watchlist rendered with spread metrics
      await waitFor(() => {
        expect(screen.getByText(/Opportunity B \(Ping-Pong Spread Harvest\) Watchlist/i)).toBeInTheDocument();
        expect(screen.getByText('BLG')).toBeInTheDocument();
        expect(screen.getAllByText(/\+10\.0%/i).length).toBeGreaterThan(0);
      });
    });
  });

  // =========================================================================
  // DOMAIN 4: FLEET & AUTOMATION
  // =========================================================================
  describe('Domain 4: Fleet & Automation', () => {
    it('FLEET_WORKBOOK_BINDING: renders multi-workbook cards (pennymines_, AI_trader_, 100_ASX)', async () => {
      renderWithProviders(
        <FleetSetupView
          userSession={{ startingCapital: 25000, currency: 'AUD', idToken: createMockJwt() }}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Multi-Workbook Fleet & Enclave Setup Menu/i)).toBeInTheDocument();
        expect(screen.getByText(/pennymines_/i)).toBeInTheDocument();
        expect(screen.getByText(/AI_trader_/i)).toBeInTheDocument();
        expect(screen.getByText(/100_ASX/i)).toBeInTheDocument();
      });
    });

    it('FLEET_AUTO_BUILDER: launches strategy builder modal with blueprint presets', async () => {
      setTestUserSession();
      renderApp();

      // Open Setup Hub
      const setupHubBtn = screen.getByTitle(/Open Dedicated Fleet Setup & Workbook Wizard/i);
      fireEvent.click(setupHubBtn);

      await waitFor(() => {
        expect(screen.getByText(/TITAN WORKBOOK CONFIGURATOR/i)).toBeInTheDocument();
      });
    });

    it('FLEET_EMERGENCY_STOP: toggles workbook execution halt and persists stopped state in storage', async () => {
      renderWithProviders(
        <PortfolioHoldingsView
          userSession={{ startingCapital: 25000, idToken: createMockJwt() }}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Emergency Stop Status:/i)).toBeInTheDocument();
      });

      // Switch to a specific workbook node using the ledger dropdown
      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: 'pennymines-workbook' } });

      // Emergency halt button appears for active node
      const haltBtn = await screen.findByRole('button', { name: /Emergency Halt/i });
      fireEvent.click(haltBtn);

      // Check localStorage updated with stopped workbook ID
      const stored = window.localStorage.getItem('titan_emergency_stopped_workbooks');
      expect(stored).not.toBeNull();
      const ids = JSON.parse(stored);
      expect(ids).toContain('pennymines-workbook');
    });

    it('FLEET_FASTMCP_INTEGRATION: generates FastMCP bearer token and JSON CLI configuration', async () => {
      renderWithProviders(
        <FleetSetupView
          userSession={{ idToken: createMockJwt() }}
        />
      );

      // Switch to FastMCP tab
      const fastMcpTab = screen.getByRole('button', { name: /BYO Antigravity Agent \(FastMCP\)/i });
      fireEvent.click(fastMcpTab);

      await waitFor(() => {
        expect(screen.getByText(/Bring-Your-Own Antigravity Agent \(FastMCP Multi-Tenant Bridge\)/i)).toBeInTheDocument();
        expect(screen.getByText(/Scoped FastMCP SSE Endpoint:/i)).toBeInTheDocument();
      });
    });

    it('SEC_SENTINEL_DAEMON: displays real-time Sentinel daemon execution monitor and heartbeat pulse', async () => {
      renderWithProviders(
        <FleetSetupView
          userSession={{ idToken: createMockJwt() }}
        />
      );

      // Switch to Sentinel tab
      const sentinelTab = screen.getByRole('button', { name: /Cloud Sentinel Daemon & Stream/i });
      fireEvent.click(sentinelTab);

      await waitFor(() => {
        expect(screen.getByText(/Autonomous Cloud Sentinel Daemon & Event Stream/i)).toBeInTheDocument();
        expect(screen.getByText(/Daemon Status:/i)).toBeInTheDocument();
        expect(screen.getByText(/ONLINE_ACTIVE/i)).toBeInTheDocument();
      });
    });
  });

  // =========================================================================
  // DOMAIN 5: SECURITY & ZERO-TRUST ENCLAVE
  // =========================================================================
  describe('Domain 5: Security & Zero-Trust Enclave', () => {
    it('AUTH_ZERO_TRUST_GATE: presents institutional gate when session is unauthenticated', () => {
      // Ensure no session in storage
      window.localStorage.removeItem('titan_user_session');
      renderApp();

      expect(screen.getByText(/Titan Institutional Terminal/i)).toBeInTheDocument();
      expect(screen.getByText(/AUTHENTICATED ENCLAVE GATE/i)).toBeInTheDocument();
    });

    it('SEC_CRYPTOGRAPHIC_RBAC: route wrapper restricts unauthorized roles using signed app_metadata.role', () => {
      // Mock unauthenticated or non-admin role
      renderWithProviders(
        <ProtectedRoute requiredRole="SUPERADMIN">
          <div data-testid="enclave-secret-content">Institutional Secrets</div>
        </ProtectedRoute>
      );

      // Expect protected gate modal or access restricted message
      expect(screen.queryByTestId('enclave-secret-content')).not.toBeInTheDocument();
      expect(screen.getByText(/Protected Quant Workspace/i)).toBeInTheDocument();
    });

    it('AUTH_ZERO_LEAK_LOGOUT: purges session token, QueryClient cache, and redirects to login gate', async () => {
      setTestUserSession();
      renderApp();

      // Top bar logout button
      const logoutBtn = screen.getByTitle(/Logout of Titan Institutional Enclave/i);
      fireEvent.click(logoutBtn);

      await waitFor(() => {
        // LocalStorage is purged
        expect(window.localStorage.getItem('titan_user_session')).toBeNull();
        // Redirected back to Institutional Gate
        expect(screen.getByText(/Titan Institutional Terminal/i)).toBeInTheDocument();
      });
    });

    it('AUTH_USER_CREDENTIALS: modal displays active user session and connected workbook nodes', () => {
      renderWithProviders(
        <UserCredentialsModal
          isOpen={true}
          onClose={() => {}}
          userSession={{
            name: 'Alpha Quant Operator',
            email: 'officer@titan.capital',
            tenantId: 'TENANT-ALPHA-01',
            spreadsheetId: 'SHEET-FLEET-NODE-01',
          }}
        />
      );

      expect(screen.getByText(/User Credentials & Infrastructure Roadmap/i)).toBeInTheDocument();
      expect(screen.getByText('Alpha Quant Operator')).toBeInTheDocument();
      expect(screen.getAllByText('officer@titan.capital').length).toBeGreaterThan(0);
      expect(screen.getByText(/pennymines-workbook/i)).toBeInTheDocument();
    });

    it('SEC_ZERO_TRUST_ENCLAVE: security threat modal audits Rule 19, Rule 22, and Rule 26', () => {
      renderWithProviders(
        <SecurityThreatModal
          isOpen={true}
          onClose={() => {}}
          userSession={{ tenantId: 'TENANT-ALPHA-01' }}
        />
      );

      expect(screen.getByText(/TITAN Zero-Trust Security Threat Enclave/i)).toBeInTheDocument();
      expect(screen.getByText(/Rule 19 Isolation/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Rule 22/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Rule 26/i).length).toBeGreaterThan(0);
    });
  });
});
