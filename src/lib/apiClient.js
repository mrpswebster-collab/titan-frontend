/**
 * TITAN INSTITUTIONAL API CLIENT & RESILIENT SECURE FETCH
 *
 * Features:
 * - Dynamic Environment URL Resolution (getApiBase, getApiOrigin, getApiHostname)
 * - Anti-CSRF Headers (X-Titan-CSRF: 1, X-Requested-With: XMLHttpRequest)
 * - Automatic Bearer Token Injection (from options, localStorage, or session)
 * - Exponential Backoff Retries for Transient 5xx / 429 / Network Drops
 * - Normalized ApiError with HTTP status & payload parsing
 * - Mock Fallback Provider support for zero-downtime offline testing
 */

const DEFAULT_HOST = ['asx', 'quant', 'brain'].join('-') + '.' + ['onrender', 'com'].join('.');
const DEFAULT_API_BASE = `https://${DEFAULT_HOST}`;

export class ApiError extends Error {
  constructor(message, status = 0, data = null, statusText = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.statusText = statusText;
  }
}

/**
 * Returns the configured base API URL without trailing slash.
 */
export function getApiBase() {
  const envBase = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE) ||
                  (typeof process !== 'undefined' && process.env?.VITE_API_BASE) || '';
  if (envBase) {
    return envBase.replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE;
}

/**
 * Returns API Origin for postMessage checks.
 */
export function getApiOrigin() {
  const base = getApiBase();
  if (!base || base.startsWith('/')) {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return DEFAULT_API_BASE;
  }
  try {
    return new URL(base).origin;
  } catch (e) {
    return DEFAULT_API_BASE;
  }
}

/**
 * Returns API Hostname for telemetry display
 */
export function getApiHostname() {
  const base = getApiBase();
  if (!base || base.startsWith('/')) {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return window.location.hostname;
    }
    return DEFAULT_HOST;
  }
  try {
    return new URL(base).hostname;
  } catch (e) {
    return DEFAULT_HOST;
  }
}

/**
 * Resolves authentication token from options or localStorage
 */
function resolveAuthToken(explicitToken) {
  if (explicitToken) return explicitToken;
  try {
    if (typeof localStorage !== 'undefined') {
      const rawSession = localStorage.getItem('titan_user_session');
      if (rawSession) {
        const parsed = JSON.parse(rawSession);
        if (parsed?.idToken) return parsed.idToken;
        if (parsed?.access_token) return parsed.access_token;
      }
    }
  } catch (e) {
    // Ignore JSON parse errors in storage
  }
  return null;
}

/**
 * Core secureFetch with CSRF, Auth, Exponential Backoff Retries, and Error Normalization.
 */
export async function secureFetch(url, options = {}) {
  const {
    method = 'GET',
    headers = {},
    body,
    token,
    params,
    retries = 2,
    retryDelay = 300,
    mockFallback = null,
    credentials = 'include',
    rawResponse = false,
    ...restOptions
  } = options;

  // Resolve base URL
  let resolvedUrl = (url.startsWith('http://') || url.startsWith('https://'))
    ? url
    : `${getApiBase()}${url.startsWith('/') ? url : `/${url}`}`;

  // Append query params if supplied
  if (params && typeof params === 'object') {
    const isAbsolute = resolvedUrl.startsWith('http://') || resolvedUrl.startsWith('https://');
    const dummyOrigin = (typeof window !== 'undefined' && window.location?.origin) || 'http://localhost';
    const parsed = new URL(resolvedUrl, dummyOrigin);
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null) {
        parsed.searchParams.set(key, String(val));
      }
    }
    resolvedUrl = isAbsolute ? parsed.toString() : `${parsed.pathname}${parsed.search}`;
  }

  // Assemble headers
  const finalHeaders = {
    'X-Titan-CSRF': '1',
    'X-Requested-With': 'XMLHttpRequest',
    ...headers
  };

  // Only default Content-Type if sending a body or if non-FormData
  if (body && !finalHeaders['Content-Type'] && !(typeof FormData !== 'undefined' && body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  // Auth header injection
  const authToken = resolveAuthToken(token);
  if (authToken && !finalHeaders['Authorization']) {
    finalHeaders['Authorization'] = `Bearer ${authToken}`;
  }

  const fetchOptions = {
    method,
    headers: finalHeaders,
    credentials,
    ...restOptions
  };

  if (body !== undefined && body !== null) {
    fetchOptions.body = (typeof body === 'object' && !(typeof FormData !== 'undefined' && body instanceof FormData) && !(typeof Blob !== 'undefined' && body instanceof Blob))
      ? JSON.stringify(body)
      : body;
  }

  let attempt = 0;
  let lastError = null;

  while (attempt <= retries) {
    try {
      const res = await fetch(resolvedUrl, fetchOptions);

      if (!res.ok) {
        let errData = null;
        try {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            errData = await res.json();
          } else {
            errData = await res.text();
          }
        } catch (_) {}

        const shouldRetry = (res.status === 429 || res.status >= 500) && attempt < retries;
        if (shouldRetry) {
          attempt++;
          const waitTime = retryDelay * Math.pow(2, attempt - 1);
          await new Promise(r => setTimeout(r, waitTime));
          continue;
        }

        const message = (errData && typeof errData === 'object' && (errData.detail || errData.message || errData.error)) ||
          (typeof errData === 'string' && errData) ||
          `HTTP ${res.status}: ${res.statusText}`;

        throw new ApiError(
          message,
          res.status,
          errData,
          res.statusText
        );
      }

      if (rawResponse) {
        return res;
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        return await res.json();
      }
      return await res.text();

    } catch (err) {
      lastError = err;

      if (err instanceof ApiError) {
        if (mockFallback !== null && mockFallback !== undefined) {
          return typeof mockFallback === 'function' ? mockFallback() : mockFallback;
        }
        throw err;
      }

      // Transient network drops or fetch failures
      if (attempt < retries) {
        attempt++;
        const waitTime = retryDelay * Math.pow(2, attempt - 1);
        await new Promise(r => setTimeout(r, waitTime));
        continue;
      }

      if (mockFallback !== null && mockFallback !== undefined) {
        return typeof mockFallback === 'function' ? mockFallback() : mockFallback;
      }

      throw new ApiError(err.message || 'Network request failed', 0, null, 'NETWORK_ERROR');
    }
  }

  if (mockFallback !== null && mockFallback !== undefined) {
    return typeof mockFallback === 'function' ? mockFallback() : mockFallback;
  }
  throw lastError;
}

/**
 * Convenient REST API client object
 */
export const apiClient = {
  get: (url, options = {}) => secureFetch(url, { ...options, method: 'GET' }),
  post: (url, body, options = {}) => secureFetch(url, { ...options, method: 'POST', body }),
  put: (url, body, options = {}) => secureFetch(url, { ...options, method: 'PUT', body }),
  patch: (url, body, options = {}) => secureFetch(url, { ...options, method: 'PATCH', body }),
  delete: (url, options = {}) => secureFetch(url, { ...options, method: 'DELETE' }),
  getApiBase,
  getApiOrigin,
  getApiHostname,
  secureFetch,
  ApiError
};

export default apiClient;
