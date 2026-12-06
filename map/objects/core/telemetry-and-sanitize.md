---
type: object
cluster: core
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/lib/sanitize.js
description: DOMPurify HTML/text sanitization helpers and live security telemetry dispatcher
---

# Sanitization & Security Telemetry (`sanitize.js` & `telemetry.js`)

DOMPurify-backed XSS guards (`sanitizeText`, `sanitizeHtml`) and fire-and-forget security telemetry (`logSecurityEvent`).

## Why this shape

AI dossiers, news snippets, and user inputs contain arbitrary markdown/HTML from LLMs and external feeds; DOMPurify strips executable markup before display, while `logSecurityEvent` reports anomaly/auth/crash events to the backend without blocking UI threads.

## Shape

- `sanitizeText(input)` (`src/lib/sanitize.js:10`) and `sanitizeHtml(dirty)` (`src/lib/sanitize.js:43`) wrap `dompurify`.
- `logSecurityEvent(eventType, details)` dispatches JSON payloads to `${getApiBase()}/api/v2/telemetry/security` via `navigator.sendBeacon` with `fetch(..., { keepalive: true })` fallback (`src/lib/telemetry.js:11-58`).
- **Live backend contract:** `POST /api/v2/telemetry/security` is served by `titan-quant-system/app/api/gateway_v2.py` (unauthenticated, Rule 26/76 bounded payload, records audit entry and emits alarms for `AUTH_VIOLATION`, `XSS_ATTEMPT`, `CSRF_MISMATCH`). See [cross-repo-api.md](../../cross-repo-api.md).

Citations: `src/lib/sanitize.js:10-63`, `src/lib/telemetry.js:11-58`

## Connected to

- **owns:** `sanitizeText`, `sanitizeHtml`, `logSecurityEvent`.
- **owned-by:** Frontend OPSEC / XSS defense layer (`src/lib/`).
- **joins:** [api-client](api-client.md) (`getApiBase`), [cross-repo-api.md](../../cross-repo-api.md), `tests/unit/sanitize.test.js`, `tests/unit/telemetry.test.js`, `tests/unit/api-contract-drifts.test.jsx`, `tests/unit/adversarial-security.test.jsx`.
- **looks-like-but-is-not:** `SecurityThreatModal.jsx` renders UI security alerts; `telemetry.js` is the background event sender.

## If you change this

- **Hits:** `tests/unit/sanitize.test.js`, `tests/unit/telemetry.test.js`, `tests/unit/api-contract-drifts.test.jsx`, `tests/unit/adversarial-security.test.jsx`, `tests/unit/opsec-hardening.test.jsx`, `titan-quant-system/app/api/gateway_v2.py`.
- **Does not hit:** `titan-quant-system/app/api/security.py` (`/api/security/*` kill-switch/scan endpoints).

## Surfaces

| Surface | Role |
|---|---|
| Views & security tests | Calls `sanitizeText`/`sanitizeHtml`/`logSecurityEvent` |
| `titan-quant-system/app/api/gateway_v2.py` | Handles live `POST /api/v2/telemetry/security` audit & alarms |

## See

- Source: `src/lib/sanitize.js`, `src/lib/telemetry.js`
- Contract detail: [cross-repo-api.md](../../cross-repo-api.md)
