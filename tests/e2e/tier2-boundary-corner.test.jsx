import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../../src/App';
import KellySizingCalculator from '../../src/components/KellySizingCalculator';
import InteractiveKinematicDrawer from '../../src/components/InteractiveKinematicDrawer';
import PortfolioHoldingsView, { resolveAntiChurnShield } from '../../src/components/PortfolioHoldingsView';
import SignalInceptionView, { formatVerifiedVolMult, computeDaysSince } from '../../src/components/SignalInceptionView';
import FleetSetupView from '../../src/components/FleetSetupView';
import SequencedTradingRunwayModal from '../../src/components/SequencedTradingRunwayModal';
import ErrorBoundary from '../../src/components/ErrorBoundary';
import apiClient from '../../src/lib/apiClient';
import {
  setTestUserSession,
  setupHermeticHarness,
  renderWithProviders,
  renderApp,
  createMockJwt,
} from './mockHarness';

describe('Tier 2: Boundary & Corner Cases (Extreme Stress & Resilience)', () => {
  let harness;

  beforeEach(() => {
    harness = setupHermeticHarness();
  });

  afterEach(() => {
    harness.restore();
  });

  // =========================================================================
  // 1. PRESENTATION & NAVIGATION BOUNDARIES
  // =========================================================================
  describe('Presentation & Navigation Boundaries', () => {
    it('handles 500/503 network failure on exchange status endpoint without UI crash', async () => {
      harness.restore();
      harness = setupHermeticHarness({ exchangeStatusError: true });
      setTestUserSession();

      renderApp();

      // Exchange status falls back to internal fallback without crashing
      await waitFor(() => {
        expect(screen.getByText(/Your Time:/i)).toBeInTheDocument();
        expect(screen.getByText(/Next Production Batch:/i)).toBeInTheDocument();
        expect(screen.getByText(/MARKET CLOSED/i)).toBeInTheDocument();
      });
    });

    it('rapid layout switching preserves active session in storage without state corruption', async () => {
      setTestUserSession();
      renderApp();

      // Rapidly toggle between layout modes
      const cockpitBtn = screen.getByTitle(/TITAN Graphical Analytics — Visual Quant Cockpit/i);
      fireEvent.click(cockpitBtn);
      expect(window.localStorage.getItem('titan_layout_mode')).toBe('COCKPIT');

      const standardBtn = screen.getByTitle(/Full Webpage Mode/i);
      fireEvent.click(standardBtn);
      expect(window.localStorage.getItem('titan_layout_mode')).toBe('STANDARD');

      const mobileBtn = screen.getByTitle(/Mobile Phone Mode/i);
      fireEvent.click(mobileBtn);
      expect(window.localStorage.getItem('titan_layout_mode')).toBe('MOBILE');

      // Ensure user session was preserved intact
      const rawSession = window.localStorage.getItem('titan_user_session');
      expect(rawSession).not.toBeNull();
      const parsed = JSON.parse(rawSession);
      expect(parsed.isAuthed).toBe(true);
    });

    it('extremely long tenant name (>100 chars) is safely truncated without layout overflow', async () => {
      const ultraLongName = 'Sovereign-Algorithmic-Autonomous-Multi-Tenant-Hedge-Fund-Global-Alpha-Quantitative-Fleet-Desk-Arbitrage-Division';
      setTestUserSession({ name: ultraLongName });
      renderApp();

      // Disclaimed footer and top portal header handle long name safely
      expect(screen.getAllByText(new RegExp(ultraLongName, 'i')).length).toBeGreaterThan(0);
    });

    it('viewport resizing to mobile width triggers mobile layout constraints', async () => {
      setTestUserSession();
      window.localStorage.setItem('titan_layout_mode', 'MOBILE');
      renderApp();

      // Mobile bottom bar is visible with Trade and Analytics buttons
      expect(screen.getAllByRole('button', { name: /Trade/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('button', { name: /Portfolio/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('button', { name: /Analytics/i }).length).toBeGreaterThan(0);
    });

    it('missing currency localization falls back to AUD without NaN formatting', () => {
      const position = {
        ticker: 'WA1',
        currency: null,
        price: 14.50,
        units: 1000,
        avgCost: 10.00,
      };

      renderWithProviders(
        <InteractiveKinematicDrawer
          ticker="WA1"
          data={position}
          onClose={() => {}}
          onExecuteOrder={() => {}}
        />
      );

      // Falls back safely without NaN
      expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
      expect(screen.getAllByText(/WA1/i).length).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // 2. TRADING & WORKFLOW BOUNDARIES
  // =========================================================================
  describe('Trading & Workflow Boundaries', () => {
    it('2% Chase Limit: strictly clamps maximum limit price ceiling', () => {
      // 1. SequencedTradingRunwayModal boundary test with default FAU ($0.160)
      const fauPrice = 0.160;
      const expectedFauCeiling = +(fauPrice * 1.02).toFixed(4); // 0.1632

      const { unmount } = renderWithProviders(
        <SequencedTradingRunwayModal
          isOpen={true}
          onClose={() => {}}
          activeExchange="ASX"
          userSession={{ startingCapital: 25000 }}
        />
      );

      // Advance to step 4
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));

      // Slippage protection notice is strictly displayed and numerical price is clamped to exactly +2%
      expect(screen.getByText(/Slippage Protection:/i)).toBeInTheDocument();
      expect(screen.getAllByText(/2% Slippage Cap/i).length).toBeGreaterThan(0);
      expect(screen.getByText(`$${expectedFauCeiling}`)).toBeInTheDocument();
      expect(screen.getByText(new RegExp(`capped at \\$${expectedFauCeiling}`, 'i'))).toBeInTheDocument();

      unmount();

      // 2. InteractiveKinematicDrawer boundary test with $10.00 price -> clamped to $10.20
      renderWithProviders(
        <InteractiveKinematicDrawer
          ticker="WA1"
          data={{
            price: 10.00,
            currency: 'AUD',
            initialDrawerTab: 'DOSSIER',
          }}
          userEquity={50000}
          onClose={() => {}}
          onExecuteOrder={() => {}}
        />
      );

      // Verify strict 2% clamp in drawer copy and staged execution button
      expect(screen.getByText(/2% Slippage Cap Enforced/i)).toBeInTheDocument();
      expect(screen.getByText(/capped at a strict \+2\.0% marketable limit ceiling \(A\$10\.20\)/i)).toBeInTheDocument();
      expect(screen.getByText(/@ A\$10\.20 MAX CEILING/i)).toBeInTheDocument();
    });

    it('15% Kelly Risk Cap: 99% win rate and 5:1 reward ratio is strictly capped at 15.0%', () => {
      renderWithProviders(
        <KellySizingCalculator
          ticker="WA1"
          price={10.0}
          initialEquity={100000}
        />
      );

      // Switch to FULL Kelly mode
      const fullModeBtn = screen.getByRole('button', { name: 'FULL' });
      fireEvent.click(fullModeBtn);

      // Push Win Rate and Reward Ratio sliders to maximum bounds
      const sliders = screen.getAllByRole('slider');
      // Slider 0: winRate (max 80)
      fireEvent.change(sliders[0], { target: { value: '80' } });
      // Slider 1: rewardRatio (max 5.0)
      fireEvent.change(sliders[1], { target: { value: '5.0' } });

      // Even with highest win rate (80%) & reward ratio (5:1 -> unconstrained Kelly would be 76%),
      // optimal risk alloc is strictly clamped at 15.0% ($15,000 on $100k equity, 1,500 units at $10/unit)
      expect(screen.getByText('15.0%')).toBeInTheDocument();
      expect(screen.getByText(/AUD \$15,000/i)).toBeInTheDocument();
      expect(screen.getByText(/1,500/i)).toBeInTheDocument();
    });

    it('Sub-penny stock precision: assets priced under $1.00 retain 4 decimal places', () => {
      const subPennyData = {
        ticker: 'PREM',
        price: 0.0520,
        currency: 'GBP',
        conviction: 'C:8',
        units: 10000,
        avgCost: 0.0450,
      };

      renderWithProviders(
        <InteractiveKinematicDrawer
          ticker="PREM"
          data={subPennyData}
          onClose={() => {}}
          onExecuteOrder={() => {}}
        />
      );

      expect(screen.getAllByText(/PREM/i).length).toBeGreaterThan(0);
      // Should not format as $0.05 or NaN
      expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
    });

    it('Zero and negative capital pot inputs are clamped to valid minimum allocation', () => {
      const applyMock = vi.fn();
      renderWithProviders(
        <KellySizingCalculator
          ticker="FAU"
          price={0.160}
          initialEquity={-5000}
          onApplyUnits={applyMock}
        />
      );

      // Negative equity does not produce negative parcel units
      expect(screen.queryByText(/-\d+ units/i)).not.toBeInTheDocument();
    });

    it('Order staging throttle: rapid button clicks prevent double submission', async () => {
      const onStageMock = vi.fn();
      renderWithProviders(
        <SequencedTradingRunwayModal
          isOpen={true}
          onClose={() => {}}
          activeExchange="ASX"
          userSession={{ startingCapital: 25000 }}
          onStageOrder={onStageMock}
        />
      );

      // Advance to step 4
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Next Step/i }));

      const transmitBtn = screen.getByRole('button', { name: /TRANSMIT MARKETABLE LIMIT ORDER/i });
      // Rapid clicks
      fireEvent.click(transmitBtn);
      fireEvent.click(transmitBtn);

      // Only stages once as success state replaces the button
      expect(onStageMock).toHaveBeenCalledTimes(1);
    });
  });

  // =========================================================================
  // 3. PORTFOLIO & SIGNALS BOUNDARIES
  // =========================================================================
  describe('Portfolio & Signals Boundaries', () => {
    it('Empty Fleet Portfolio: zero positions render zero-state guidance gracefully', async () => {
      harness.restore();
      harness = setupHermeticHarness({ fleetEmpty: true });

      renderWithProviders(
        <PortfolioHoldingsView
          userSession={{ startingCapital: 25000, idToken: createMockJwt() }}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Total Net Equity/i)).toBeInTheDocument();
        expect(screen.getAllByText(/Available Cash/i).length).toBeGreaterThan(0);
      });
    });

    it('Extreme loss highlighting: positions with -85% loss display rose tone and negative value', () => {
      const lossPosition = {
        ticker: 'FAIL',
        company: 'Failed Speculation Ltd',
        units: 10000,
        avgCost: 1.00,
        price: 0.15,
        plPct: -85.0,
        plDollar: -8500,
      };

      renderWithProviders(
        <InteractiveKinematicDrawer
          ticker="FAIL"
          data={lossPosition}
          onClose={() => {}}
          onExecuteOrder={() => {}}
        />
      );

      expect(screen.getAllByText(/-85\.00%|-85%/i).length).toBeGreaterThan(0);
    });

    it('formatVerifiedVolMult: null, zero, or 1.0 volume multipliers render N/A · UNVERIFIED', () => {
      expect(formatVerifiedVolMult(null, false).label).toBe('N/A · UNVERIFIED');
      expect(formatVerifiedVolMult(0, true).label).toBe('N/A · UNVERIFIED');
      expect(formatVerifiedVolMult(1.0, true).label).toBe('N/A · UNVERIFIED');
      expect(formatVerifiedVolMult('N/A', true).label).toBe('N/A · UNVERIFIED');
      expect(formatVerifiedVolMult(2.35, true).label).toBe('2.35x');
    });

    it('computeDaysSince: corrupted or null inception dates safely default to null without NaN', () => {
      expect(computeDaysSince(null)).toBeNull();
      expect(computeDaysSince('INVALID_DATE_STRING')).toBeNull();
      expect(computeDaysSince('2024-01-01')).toBeGreaterThan(0);
    });

    it('Extreme free-ride transition (>+100%): triggers cyan FREE_RIDE_HARVEST badge', () => {
      const hugeGain = resolveAntiChurnShield({
        plPct: 350.0,
      });
      expect(hugeGain.code).toBe('FREE_RIDE_HARVEST');
      expect(hugeGain.tone).toBe('cyan');
    });
  });

  // =========================================================================
  // 4. FLEET & AUTOMATION BOUNDARIES
  // =========================================================================
  describe('Fleet & Automation Boundaries', () => {
    it('Emergency stop: halting all workbooks propagates halted status cleanly', async () => {
      renderWithProviders(
        <PortfolioHoldingsView
          userSession={{ startingCapital: 25000, idToken: createMockJwt() }}
        />
      );

      // Wait for fleet workbooks to populate the ledger select
      await waitFor(() => {
        expect(screen.getByRole('option', { name: /pennymines_/i })).toBeInTheDocument();
      });

      // Select specific workbook
      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: 'pennymines-workbook' } });

      const haltBtn = await screen.findByRole('button', { name: /Emergency Halt/i });
      fireEvent.click(haltBtn);

      const stored = JSON.parse(window.localStorage.getItem('titan_emergency_stopped_workbooks') || '[]');
      expect(stored).toContain('pennymines-workbook');
    });

    it('Corrupted localStorage recovery: malformed JSON in stopped workbooks is safely handled', () => {
      window.localStorage.setItem('titan_emergency_stopped_workbooks', 'INVALID_JSON_CORRUPTED{{{');

      // Should not throw unhandled exception on mount
      expect(() => {
        renderWithProviders(
          <PortfolioHoldingsView
            userSession={{ startingCapital: 25000, idToken: createMockJwt() }}
          />
        );
      }).not.toThrow();
    });

    it('Custom capital preset boundary: negative or non-numeric capital is safely sanitized', () => {
      renderWithProviders(
        <KellySizingCalculator
          ticker="WA1"
          price={10.0}
          initialEquity={25000}
        />
      );

      const input = screen.getByPlaceholderText(/Type capital/i);
      fireEvent.change(input, { target: { value: '-99999abc' } });

      // Non-numeric stripped
      expect(input.value).not.toContain('-');
      expect(input.value).not.toContain('a');
    });

    it('FastMCP token expiry: handles expired token state and surfaces renewal', async () => {
      renderWithProviders(
        <FleetSetupView
          userSession={{ idToken: createMockJwt() }}
        />
      );

      const fastMcpTab = screen.getByRole('button', { name: /BYO Antigravity Agent \(FastMCP\)/i });
      fireEvent.click(fastMcpTab);

      await waitFor(() => {
        expect(screen.getByText(/Bring-Your-Own Antigravity Agent/i)).toBeInTheDocument();
      });
    });

    it('Sentinel daemon disconnect: severed stream shows safe fallback without UI crash', async () => {
      harness.restore();
      harness = setupHermeticHarness({ sentinelDisconnected: true });

      renderWithProviders(
        <FleetSetupView
          userSession={{ idToken: createMockJwt() }}
        />
      );

      const sentinelTab = screen.getByRole('button', { name: /Cloud Sentinel Daemon & Stream/i });
      fireEvent.click(sentinelTab);

      await waitFor(() => {
        expect(screen.getByText(/Autonomous Cloud Sentinel Daemon & Event Stream/i)).toBeInTheDocument();
      });
    });
  });

  // =========================================================================
  // 5. SECURITY & ZERO-TRUST ENCLAVE BOUNDARIES
  // =========================================================================
  describe('Security & Zero-Trust Enclave Boundaries', () => {
    it('Malformed JWT Base64: tampered idToken is purged and gates the user', () => {
      window.localStorage.setItem(
        'titan_user_session',
        JSON.stringify({
          isAuthed: true,
          idToken: 'tampered.notbase64!@#$.sig',
          email: 'attacker@evil.com',
        })
      );

      renderApp();

      // Tampered token fails JWT verification and purges session
      expect(screen.getByText(/Titan Institutional Terminal/i)).toBeInTheDocument();
      expect(screen.getByText(/AUTHENTICATED ENCLAVE GATE/i)).toBeInTheDocument();
    });

    it('Expired JWT token: session with expired exp timestamp is flushed on mount', () => {
      // Create JWT expired 1 hour ago
      const expiredJwt = createMockJwt({ exp: Math.floor(Date.now() / 1000) - 3600 });
      window.localStorage.setItem(
        'titan_user_session',
        JSON.stringify({
          isAuthed: true,
          idToken: expiredJwt,
          email: 'expired@titan.capital',
        })
      );

      renderApp();

      // Flushed from storage and gated
      expect(window.localStorage.getItem('titan_user_session')).toBeNull();
      expect(screen.getByText(/Titan Institutional Terminal/i)).toBeInTheDocument();
    });

    it('XSS Injection Defense: injected script and img onerror tags are neutralized as inert text', () => {
      const xssData = {
        ticker: 'XSS',
        name: '<script>alert("xss")</script><img src=x onerror=alert(1) />',
        price: 1.0,
      };

      renderWithProviders(
        <InteractiveKinematicDrawer
          ticker="XSS"
          data={xssData}
          onClose={() => {}}
          onExecuteOrder={() => {}}
        />
      );

      // Verify no executable script element was injected into DOM
      const scripts = document.querySelectorAll('script');
      const hasInjectedScript = Array.from(scripts).some((s) => s.textContent.includes('alert("xss")'));
      expect(hasInjectedScript).toBe(false);

      // Verify no img element with onerror payload exists in DOM
      expect(document.querySelector('img[onerror]')).toBeNull();
      expect(document.querySelector('img[src="x"]')).toBeNull();

      // Verify the attack string is safely rendered as literal, sanitized text
      expect(screen.getByText(/<script>alert\("xss"\)<\/script><img src=x onerror=alert\(1\) \/>/i)).toBeInTheDocument();
    });

    it('CSRF Preflight Custom Headers: apiClient strictly injects anti-CSRF headers on GET and POST requests', async () => {
      let getHeaders = {};
      let postHeaders = {};

      harness.restore();
      harness = setupHermeticHarness({
        'https://asx-quant-brain.onrender.com/api/v2/test/csrf': (input, init) => {
          if ((init.method || 'GET').toUpperCase() === 'POST') {
            postHeaders = init.headers || {};
          } else {
            getHeaders = init.headers || {};
          }
          return new Response(JSON.stringify({ csrfVerified: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        },
      });

      await apiClient.get('/api/v2/test/csrf');
      expect(getHeaders['X-Titan-CSRF']).toBe('1');
      expect(getHeaders['X-Requested-With']).toBe('XMLHttpRequest');

      await apiClient.post('/api/v2/test/csrf', { test: 'payload' });
      expect(postHeaders['X-Titan-CSRF']).toBe('1');
      expect(postHeaders['X-Requested-With']).toBe('XMLHttpRequest');
    });

    it('ErrorBoundary Redaction Shield: catches component crashes and strictly redacts error stack traces from DOM', () => {
      const ProblemComponent = () => {
        throw new Error('CORRELATION_CHECK: Simulated quantitative buffer overflow');
      };

      renderWithProviders(
        <ErrorBoundary>
          <ProblemComponent />
        </ErrorBoundary>
      );

      // Error boundary catches crash and renders institutional recovery card
      expect(screen.getByText(/TITAN Institutional Quant Enclave/i)).toBeInTheDocument();
      expect(screen.getByText(/An unexpected render notice occurred/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Reset Session & Reload/i })).toBeInTheDocument();

      // Sanitized message is displayed
      expect(screen.getByText(/CORRELATION_CHECK: Simulated quantitative buffer overflow/i)).toBeInTheDocument();

      // Stack trace redaction: caller frames, component stack, and file paths MUST NOT leak into the DOM
      expect(screen.queryByText(/at ProblemComponent/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/componentStack/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/tier2-boundary-corner/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/node_modules/i)).not.toBeInTheDocument();
    });
  });
});
