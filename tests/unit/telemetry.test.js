import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logSecurityEvent } from '../../src/lib/telemetry';

describe('Structured Security Telemetry (Unit)', () => {
  const originalSendBeacon = navigator.sendBeacon;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'sendBeacon', {
      value: originalSendBeacon,
      configurable: true,
      writable: true
    });
    global.fetch = originalFetch;
  });

  it('dispatches telemetry via navigator.sendBeacon when available', () => {
    const sendBeaconMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'sendBeacon', {
      value: sendBeaconMock,
      configurable: true,
      writable: true
    });

    const result = logSecurityEvent('AUTH_VIOLATION', { userId: 'usr-123', ip: '127.0.0.1' });
    expect(result).toBe(true);
    expect(sendBeaconMock).toHaveBeenCalledTimes(1);

    const callArgs = sendBeaconMock.mock.calls[0];
    expect(callArgs[0]).toContain('/api/v2/telemetry/security');
    expect(callArgs[1]).toBeInstanceOf(Blob);
  });

  it('falls back to keepalive fetch when navigator.sendBeacon is unavailable', () => {
    Object.defineProperty(navigator, 'sendBeacon', {
      value: undefined,
      configurable: true,
      writable: true
    });

    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock;

    const result = logSecurityEvent('UI_RENDER_CRASH', { incidentId: 'ERR-test-123' });
    expect(result).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/v2/telemetry/security');
    expect(options.method).toBe('POST');
    expect(options.keepalive).toBe(true);
    expect(options.headers['X-Titan-CSRF']).toBe('1');

    const body = JSON.parse(options.body);
    expect(body.event_type).toBe('UI_RENDER_CRASH');
    expect(body.details.incidentId).toBe('ERR-test-123');
  });

  it('never throws or interrupts runtime when transport fails completely', () => {
    Object.defineProperty(navigator, 'sendBeacon', {
      value: () => { throw new Error('Beacon fault'); },
      configurable: true,
      writable: true
    });

    global.fetch = () => { throw new Error('Network offline'); };

    expect(() => {
      const result = logSecurityEvent('CRITICAL_ANOMALY', {});
      expect(result).toBe(false);
    }).not.toThrow();
  });
});
