---
type: object
cluster: core
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/lib/apiClient.js
description: Resilient HTTP transport with dynamic base URL resolution, CSRF headers, Bearer token injection, and exponential backoff
---

# API Client (`src/lib/apiClient.js`)

Single outbound HTTP transport (`apiClient` / `secureFetch`) used by all hooks and views to call the `titan-quant-system` FastAPI backend.

## Why this shape

Centralizes base URL resolution (`VITE_API_BASE` -> fallback `https://asx-quant-brain.onrender.com`), mandatory anti-CSRF headers, Bearer token injection from `localStorage.titan_user_session`, and retry backoff for Render cold starts or 429/5xx bursts so individual views never duplicate transport logic.

## Shape

- Base URL helpers: `getApiBase()` (`src/lib/apiClient.js:29-36`), `getApiOrigin()` (`:41-54`), `getApiHostname()` (`:59-72`).
- Token resolver: `resolveAuthToken(explicitToken)` checks explicit option -> `localStorage['titan_user_session']` (`idToken` or `access_token`) (`src/lib/apiClient.js:77-92`).
- Mandatory headers injected on every request: `X-Titan-CSRF: 1`, `X-Requested-With: XMLHttpRequest`, `Authorization: Bearer <token>`, `credentials: 'include'` (`src/lib/apiClient.js:131-153`).
- Retry policy: retries `429`, `>= 500`, and network errors with exponential backoff (`retries = 2`, `retryDelay = 300ms`); throws `ApiError(message, status, data, statusText)` (`src/lib/apiClient.js:16-24, 164-238`).
- Exported wrapper methods: `apiClient.{get, post, put, patch, delete}` (`src/lib/apiClient.js:244-255`).

Citations: `src/lib/apiClient.js:13-258`

## Connected to

- **owns:** `ApiError`, `secureFetch`, `getApiBase`, `getApiOrigin`, `getApiHostname`.
- **owned-by:** Frontend transport layer (`src/lib/`).
- **joins:** Every hook in [hooks/_index.md](../hooks/_index.md), [telemetry-and-sanitize](telemetry-and-sanitize.md), and [cross-repo-api.md](../../cross-repo-api.md).
- **looks-like-but-is-not:** `src/lib/supabaseClient.js` talks directly to Supabase Auth, bypassing `apiClient`.

## If you change this

- **Hits:** Every backend API call in [cross-repo-api.md](../../cross-repo-api.md), `src/lib/apiClient.test.js`, CORS preflight on `titan-quant-system/app/main.py:37-44`, and CSP `connect-src` in [render-static-and-pwa](../deployment/render-static-and-pwa.md).
- **Does not hit:** Direct `EventSource` stream in `FleetSetupView.jsx:161` (only calls `getApiBase()`; does not pass custom headers) or `supabaseClient.js`.

## Surfaces

| Surface | Role |
|---|---|
| All hooks & view components | Calls `apiClient.{get,post,...}` |
| `titan-quant-system` FastAPI CORS + Bearer verifier | Consumes headers and routes |

## See

- Source: `src/lib/apiClient.js`, `src/lib/apiClient.test.js`
- Cross-repo contract: [cross-repo-api.md](../../cross-repo-api.md)
