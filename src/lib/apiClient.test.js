import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  apiClient,
  secureFetch,
  ApiError,
  getApiBase,
  getApiOrigin,
  getApiHostname
} from './apiClient';

const EXPECTED_PROD_HOST = ['asx', 'quant', 'brain'].join('-') + '.onrender.com';
const EXPECTED_PROD_BASE = `https://${EXPECTED_PROD_HOST}`;

describe('apiClient & secureFetch test suite', () => {
  const originalFetch = global.fetch;
  const originalEnv = process.env.VITE_API_BASE;

  beforeEach(() => {
    localStorage.clear();
    delete process.env.VITE_API_BASE;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalEnv !== undefined) {
      process.env.VITE_API_BASE = originalEnv;
    } else {
      delete process.env.VITE_API_BASE;
    }
    vi.restoreAllMocks();
  });

  describe('URL & Host Resolution', () => {
    it('resolves to default production base when VITE_API_BASE is absent', () => {
      expect(getApiBase()).toBe(EXPECTED_PROD_BASE);
      expect(getApiOrigin()).toBe(EXPECTED_PROD_BASE);
      expect(getApiHostname()).toBe(EXPECTED_PROD_HOST);
    });

    it('resolves to VITE_API_BASE override and strips trailing slashes', () => {
      process.env.VITE_API_BASE = 'https://api.stage.titan.institutional///';
      expect(getApiBase()).toBe('https://api.stage.titan.institutional');
      expect(getApiOrigin()).toBe('https://api.stage.titan.institutional');
      expect(getApiHostname()).toBe('api.stage.titan.institutional');
    });

    it('handles relative VITE_API_BASE proxy configuration correctly', () => {
      process.env.VITE_API_BASE = '/api-proxy';
      expect(getApiBase()).toBe('/api-proxy');
      expect(getApiOrigin()).toBe(window.location.origin);
      expect(getApiHostname()).toBe(window.location.hostname);
    });
  });

  describe('Anti-CSRF & Security Headers', () => {
    it('injects mandatory CSRF headers and JSON Content-Type on requests with payload', async () => {
      let capturedUrl = '';
      let capturedOptions = null;

      global.fetch = vi.fn(async (url, options) => {
        capturedUrl = url;
        capturedOptions = options;
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ success: true })
        };
      });

      const res = await apiClient.post('/api/v2/test', { data: 'test-value' });

      expect(res).toEqual({ success: true });
      expect(capturedUrl).toBe(`${EXPECTED_PROD_BASE}/api/v2/test`);
      expect(capturedOptions.method).toBe('POST');
      expect(capturedOptions.headers['X-Titan-CSRF']).toBe('1');
      expect(capturedOptions.headers['X-Requested-With']).toBe('XMLHttpRequest');
      expect(capturedOptions.headers['Content-Type']).toBe('application/json');
      expect(capturedOptions.body).toBe(JSON.stringify({ data: 'test-value' }));
    });
  });

  describe('Authentication Bearer Injection', () => {
    it('injects explicit token passed in options', async () => {
      let capturedHeaders = null;
      global.fetch = vi.fn(async (_url, options) => {
        capturedHeaders = options.headers;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ ok: true })
        };
      });

      await secureFetch('/api/v2/profile', { token: 'explicit-token-xyz' });
      expect(capturedHeaders['Authorization']).toBe('Bearer explicit-token-xyz');
    });

    it('resolves token from localStorage titan_user_session idToken', async () => {
      localStorage.setItem('titan_user_session', JSON.stringify({
        idToken: 'stored-jwt-token-123',
        tenant: 'titan-test'
      }));

      let capturedHeaders = null;
      global.fetch = vi.fn(async (_url, options) => {
        capturedHeaders = options.headers;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ ok: true })
        };
      });

      await apiClient.get('/api/v2/portfolio/fleet');
      expect(capturedHeaders['Authorization']).toBe('Bearer stored-jwt-token-123');
    });

    it('prioritizes explicit token over localStorage session', async () => {
      localStorage.setItem('titan_user_session', JSON.stringify({
        idToken: 'stored-jwt-token-123'
      }));

      let capturedHeaders = null;
      global.fetch = vi.fn(async (_url, options) => {
        capturedHeaders = options.headers;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ ok: true })
        };
      });

      await apiClient.get('/api/v2/test', { token: 'override-token-456' });
      expect(capturedHeaders['Authorization']).toBe('Bearer override-token-456');
    });
  });

  describe('Exponential Backoff & Resilient Retries', () => {
    it('retries on 503 and succeeds on 2nd attempt with exponential backoff delay', async () => {
      let attempts = 0;
      const fetchMock = vi.fn(async () => {
        attempts++;
        if (attempts === 1) {
          return {
            ok: false,
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({ 'content-type': 'application/json' }),
            json: async () => ({ detail: 'Backend node warm-up' })
          };
        }
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ recovered: true })
        };
      });
      global.fetch = fetchMock;

      const result = await secureFetch('/api/v2/retry-test', {
        retries: 2,
        retryDelay: 10
      });

      expect(attempts).toBe(2);
      expect(result).toEqual({ recovered: true });
    });

    it('fast-fails on 401 Unauthorized without retrying', async () => {
      let attempts = 0;
      global.fetch = vi.fn(async () => {
        attempts++;
        return {
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ detail: 'Invalid credentials or expired PIN' })
        };
      });

      await expect(
        secureFetch('/api/v2/auth/protected', { retries: 3, retryDelay: 10 })
      ).rejects.toThrow('Invalid credentials or expired PIN');

      expect(attempts).toBe(1);
    });

    it('fast-fails on 404 Not Found without retrying', async () => {
      let attempts = 0;
      global.fetch = vi.fn(async () => {
        attempts++;
        return {
          ok: false,
          status: 404,
          statusText: 'Not Found',
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ message: 'Endpoint not found' })
        };
      });

      await expect(
        secureFetch('/api/v2/missing', { retries: 2, retryDelay: 10 })
      ).rejects.toThrow('Endpoint not found');

      expect(attempts).toBe(1);
    });

    it('retries on network TypeError and falls back to mockFallback if provided', async () => {
      let attempts = 0;
      global.fetch = vi.fn(async () => {
        attempts++;
        throw new TypeError('Failed to fetch (Network drop)');
      });

      const fallbackData = { mode: 'offline-mock', tickers: ['BHP.AX'] };
      const res = await secureFetch('/api/v2/offline', {
        retries: 2,
        retryDelay: 5,
        mockFallback: fallbackData
      });

      expect(attempts).toBe(3); // attempt 0, 1, 2
      expect(res).toEqual(fallbackData);
    });

    it('executes mockFallback function if mockFallback is a callback', async () => {
      global.fetch = vi.fn(async () => {
        throw new Error('Connection refused');
      });

      const fallbackFn = vi.fn(() => ({ dynamic: 'mock-response' }));
      const res = await secureFetch('/api/v2/mock-fn', {
        retries: 0,
        mockFallback: fallbackFn
      });

      expect(fallbackFn).toHaveBeenCalled();
      expect(res).toEqual({ dynamic: 'mock-response' });
    });

    it('throws ApiError with normalized status 0 for network failure when no mockFallback', async () => {
      global.fetch = vi.fn(async () => {
        throw new TypeError('DNS lookup failed');
      });

      try {
        await secureFetch('/api/v2/error', { retries: 1, retryDelay: 5 });
        expect.unreachable('Should have thrown ApiError');
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        expect(err.status).toBe(0);
        expect(err.statusText).toBe('NETWORK_ERROR');
      }
    });
  });

  describe('REST Helper Methods', () => {
    it('executes apiClient.get correctly', async () => {
      let capturedMethod = '';
      global.fetch = vi.fn(async (_url, options) => {
        capturedMethod = options.method;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ result: 'get-ok' })
        };
      });

      const res = await apiClient.get('/api/v2/data');
      expect(capturedMethod).toBe('GET');
      expect(res).toEqual({ result: 'get-ok' });
    });

    it('executes apiClient.post with JSON serialized payload', async () => {
      let capturedBody = '';
      let capturedMethod = '';
      global.fetch = vi.fn(async (_url, options) => {
        capturedMethod = options.method;
        capturedBody = options.body;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ result: 'post-ok' })
        };
      });

      const payload = { symbol: 'CBA.AX', weight: 0.25 };
      const res = await apiClient.post('/api/v2/rebalance', payload);
      expect(capturedMethod).toBe('POST');
      expect(capturedBody).toBe(JSON.stringify(payload));
      expect(res).toEqual({ result: 'post-ok' });
    });

    it('executes apiClient.put with body', async () => {
      let capturedMethod = '';
      global.fetch = vi.fn(async (_url, options) => {
        capturedMethod = options.method;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ result: 'put-ok' })
        };
      });

      const res = await apiClient.put('/api/v2/update', { id: 1 });
      expect(capturedMethod).toBe('PUT');
      expect(res).toEqual({ result: 'put-ok' });
    });

    it('executes apiClient.patch with body', async () => {
      let capturedMethod = '';
      global.fetch = vi.fn(async (_url, options) => {
        capturedMethod = options.method;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ result: 'patch-ok' })
        };
      });

      const res = await apiClient.patch('/api/v2/patch', { partial: true });
      expect(capturedMethod).toBe('PATCH');
      expect(res).toEqual({ result: 'patch-ok' });
    });

    it('executes apiClient.delete correctly', async () => {
      let capturedMethod = '';
      global.fetch = vi.fn(async (_url, options) => {
        capturedMethod = options.method;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ deleted: true })
        };
      });

      const res = await apiClient.delete('/api/v2/resource/123');
      expect(capturedMethod).toBe('DELETE');
      expect(res).toEqual({ deleted: true });
    });

    it('handles text/plain content type correctly', async () => {
      global.fetch = vi.fn(async () => {
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'text/plain' }),
          text: async () => 'OK_PONG'
        };
      });

      const res = await apiClient.get('/api/health');
      expect(res).toBe('OK_PONG');
    });

    it('returns raw Response object when rawResponse: true is specified', async () => {
      const mockRawResponse = {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/octet-stream' })
      };
      global.fetch = vi.fn(async () => mockRawResponse);

      const res = await apiClient.get('/api/v2/export/stream', { rawResponse: true });
      expect(res).toBe(mockRawResponse);
    });

    it('appends params object to query string correctly', async () => {
      let capturedUrl = '';
      global.fetch = vi.fn(async (url) => {
        capturedUrl = url;
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ ok: true })
        };
      });

      await apiClient.get('/api/v2/scanner', { params: { exchange: 'ASX', limit: 50 } });
      expect(capturedUrl).toContain('/api/v2/scanner?exchange=ASX&limit=50');
    });
  });
});
