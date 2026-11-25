import { getApiBase } from './apiClient';

/**
 * Transmits non-blocking security telemetry events to the centralized backend.
 * Uses navigator.sendBeacon when available with graceful fallback to keepalive fetch.
 *
 * @param {string} eventType - Category of security event (e.g., 'UI_RENDER_CRASH', 'AUTH_VIOLATION')
 * @param {object} details - Arbitrary event context (incidentId, error message, stack info)
 * @returns {boolean} True if transmission was successfully scheduled
 */
export function logSecurityEvent(eventType, details = {}) {
  try {
    const payload = {
      event_type: eventType,
      timestamp: new Date().toISOString(),
      url: typeof window !== 'undefined' && window.location ? window.location.href : '',
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      details: details
    };

    const targetUrl = `${getApiBase()}/api/v2/telemetry/security`;
    const payloadStr = JSON.stringify(payload);

    // 1. Primary non-blocking delivery: navigator.sendBeacon
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        const blob = new Blob([payloadStr], { type: 'application/json' });
        const beaconSent = navigator.sendBeacon(targetUrl, blob);
        if (beaconSent) {
          return true;
        }
      } catch (beaconErr) {
        // Fallback to fetch on sendBeacon exception
      }
    }

    // 2. Secondary fallback: fetch with keepalive: true
    if (typeof fetch === 'function') {
      fetch(targetUrl, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'X-Titan-CSRF': '1'
        },
        body: payloadStr
      }).catch(() => {
        // Silent swallow: telemetry must never interrupt runtime execution
      });
      return true;
    }

    return false;
  } catch (err) {
    // Zero-exception safety guarantee
    return false;
  }
}
