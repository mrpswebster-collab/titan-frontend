import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../../src/context/AuthContext';
import { apiClient } from '../../src/lib/apiClient';
import { logSecurityEvent } from '../../src/lib/telemetry';
import { useSentinelStatus } from '../../src/hooks/useSentinelStatus';
import FleetSetupView from '../../src/components/FleetSetupView';
import InstitutionalGateAndSetupWizard from '../../src/components/InstitutionalGateAndSetupWizard';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });
  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
  return { wrapper, queryClient };
}

describe('Cross-Repo API Contract Verification (5 Resolved Drifts)', () => {
  const originalEventSource = global.EventSource;
  const originalSendBeacon = navigator.sendBeacon;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    if (!global.EventSource) {
      global.EventSource = class MockEventSource {
        constructor(url) {
          this.url = url;
        }
        close() {}
      };
    }
  });

  afterEach(() => {
    global.EventSource = originalEventSource;
    Object.defineProperty(navigator, 'sendBeacon', {
      value: originalSendBeacon,
      configurable: true,
      writable: true,
    });
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('1. FleetSetupView calls canonical POST /api/v2/auth/mcp-token on mount', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((path) => {
      if (path.includes('/api/v2/portfolio/fleet')) {
        return Promise.resolve({ access_tier: 'SUPERADMIN_FLEET', workbooks: [] });
      }
      if (path.includes('/api/v2/sentinel/status')) {
        return Promise.resolve({ status: 'ONLINE_ACTIVE', is_running: true, events: [] });
      }
      if (path.includes('/api/v2/admin/invite-codes')) {
        return Promise.resolve({ active_invites: [], allowlisted_emails: [] });
      }
      return Promise.resolve({});
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      sse_endpoint: 'https://asx-quant-brain.onrender.com/mcp/sse?token=scoped-live',
      mcp_config_json: {
        mcpServers: {
          'titan-trader': { url: 'https://asx-quant-brain.onrender.com/mcp/sse?token=scoped-live', transport: 'sse' },
        },
      },
      cli_install_command: 'agy mcp add titan-desk --url "https://asx-quant-brain.onrender.com/mcp/sse?token=scoped-live"',
    });

    const { wrapper } = createWrapper();
    render(
      <FleetSetupView
        userSession={{
          name: 'Alpha Desk',
          spreadsheetId: 'SHEET-123',
          idToken: 'test-jwt-token',
          isAdmin: true,
        }}
      />,
      { wrapper }
    );

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/api/v2/auth/mcp-token',
        expect.objectContaining({
          client_label: 'Alpha Desk Local Antigravity Agent',
          spreadsheet_id: 'SHEET-123',
        }),
        expect.objectContaining({ token: 'test-jwt-token' })
      );
    });

    const calledPaths = postSpy.mock.calls.map(([path]) => path);
    expect(calledPaths).not.toContain('/api/v2/mcp/generate-token');
  });

  it('2. FleetSetupView submits allowlist emails to canonical POST /api/v2/admin/allowlist', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      access_tier: 'SUPERADMIN_FLEET',
      workbooks: [],
      active_invites: [],
      allowlisted_emails: [],
      status: 'ONLINE_ACTIVE',
      is_running: true,
      events: [],
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((path, payload) => {
      if (path === '/api/v2/admin/allowlist') {
        return Promise.resolve({
          status: 'allowlisted',
          allowlisted_emails: [payload.email],
        });
      }
      return Promise.resolve({});
    });

    const { wrapper } = createWrapper();
    render(
      <FleetSetupView
        userSession={{
          name: 'Admin Officer',
          idToken: 'admin-jwt-token',
          isAdmin: true,
        }}
      />,
      { wrapper }
    );

    fireEvent.click(screen.getByRole('button', { name: /Client Onboarding & VIP Codes/i }));

    const emailInput = screen.getByPlaceholderText('client.name@gmail.com');
    fireEvent.change(emailInput, { target: { value: 'partner@fund.io' } });
    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/api/v2/admin/allowlist',
        { email: 'partner@fund.io' },
        expect.objectContaining({ token: 'admin-jwt-token' })
      );
    });

    await waitFor(() => {
      expect(screen.getByText('partner@fund.io')).toBeInTheDocument();
    });

    const calledPaths = postSpy.mock.calls.map(([path]) => path);
    expect(calledPaths).not.toContain('/api/v2/admin/allowlist-email');
  });

  it('3. InstitutionalGateAndSetupWizard verifies sheet handshake via POST /api/v2/onboarding/verify-handshake', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      status: 'verified',
      spreadsheet_id: '1AbCdEfGhIjKlMnOpQrStUvWxYz123456',
      portfolio_name: 'Primary Trading Node',
      currency: 'AUD',
      starting_capital: 25000,
      kelly_fraction: 0.5,
      chase_limit_pct: 2.0,
    });

    const { wrapper } = createWrapper();
    render(
      <InstitutionalGateAndSetupWizard
        showSetupModalOnly={true}
        userSession={{
          email: 'trader@titan.capital',
          name: 'Trader',
          idToken: 'session-jwt',
          spreadsheetId: '1AbCdEfGhIjKlMnOpQrStUvWxYz123456',
          startingCapital: 25000,
          currency: 'AUD',
          kellyFraction: 0.5,
        }}
        onCloseModal={vi.fn()}
        onCompleteSetup={vi.fn()}
      />,
      { wrapper }
    );

    fireEvent.click(screen.getByRole('button', { name: /4\. HMAC Binding/i }));
    fireEvent.click(screen.getByRole('button', { name: /Bind Sheet & Verify Handshake/i }));

    await waitFor(
      () => {
        expect(postSpy).toHaveBeenCalledWith(
          '/api/v2/onboarding/verify-handshake',
          expect.objectContaining({
            spreadsheet_id: '1AbCdEfGhIjKlMnOpQrStUvWxYz123456',
            currency: 'AUD',
            starting_capital: 25000,
            kelly_fraction: 0.5,
            chase_limit_pct: 2.0,
          }),
          expect.objectContaining({ token: 'session-jwt' })
        );
      },
      { timeout: 3000 }
    );

    await waitFor(() => {
      expect(screen.getByText(/Dual-Factor Sheet Handshake Complete!/i)).toBeInTheDocument();
    });
  });

  it('4. useSentinelStatus queries live GET /api/v2/sentinel/status and exposes status + events', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      status: 'ONLINE_ACTIVE',
      is_running: true,
      events: [{ id: 'evt-100', event: 'HEARTBEAT' }],
    });

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSentinelStatus(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(getSpy).toHaveBeenCalledWith('/api/v2/sentinel/status');
    expect(result.current.status).toBe('ONLINE_ACTIVE');
    expect(result.current.events).toEqual([{ id: 'evt-100', event: 'HEARTBEAT' }]);
  });

  it('5. logSecurityEvent dispatches structured payload to POST /api/v2/telemetry/security', () => {
    Object.defineProperty(navigator, 'sendBeacon', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock;

    const ok = logSecurityEvent('AUTH_VIOLATION', { reason: 'contract-test' });
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/v2/telemetry/security');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toMatchObject({
      event_type: 'AUTH_VIOLATION',
      details: { reason: 'contract-test' },
    });
  });
});
