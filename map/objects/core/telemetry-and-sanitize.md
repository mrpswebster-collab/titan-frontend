---
type: object
cluster: core
universe: live
status: verified
verified_date: 2026-12-05
verified_commit: ecdb79e
entity: src/lib/sanitize.js
description: DOMPurify HTML/text sanitization helpers and security telemetry dispatcher (drifted backend endpoint)
---

# Sanitization & Security Telemetry (`sanitize.js` & `telemetry.js`)

DOMPurify-backed XSS guards (`sanitizeText`, `sanitizeHtml`) and fire-and-forget security telemetry (`logSecurityEvent`).

## Why this shape

AI dossiers, news snippets, and user inputs contain arbitrary markdown/HTML from LLMs and external feeds; DOMPurify strips executable markup before display, while `logSecurityEvent` attempts to report anomaly/auth events to the backend without blocking UI threads.

## Shape

- `sanitizeText(input)` (`src/lib/sanitize.js:10`) and `sanitizeHtml(dirty)` (`src/lib/sanitize.js:43`) wrap `dompurify`.
- `logSecurityEvent(eventType, details)` posts to `${getApiBase()}/api/v2/telemetry/security` using raw `fetch` (`src/lib/telemetry.js:11-58`).
- **Contract drift warning:** `POST /api/v2/telemetry/security` has **no matching route** in `titan-quant-system` (returns HTTP 404; backend security router is mounted at `/api/security/*`). See [cross-repo-api.md](../../cross-repo-api.md).

Citations: `src/lib/sanitize.js:10-63`, `src/lib/telemetry.js:11-58`

## Connected to

- **owns:** `sanitizeText`, `sanitizeHtml`, `logSecurityEvent`.
- **owned-by:** Frontend OPSEC / XSS defense layer (`src/lib/`).
- **joins:** [api-client](api-client.md) (`getApiBase`), [cross-repo-api.md](../../cross-repo-api.md), `tests/unit/sanitize.test.js`, `tests/unit/telemetry.test.js`, `tests/unit/adversarial-security.test.jsx`.
- **looks-like-but-is-not:** `SecurityThreatModal.jsx` renders UI security alerts; `telemetry.js` is the background event sender.

## If you change this

- **Hits:** `tests/unit/sanitize.test.js`, `tests/unit/telemetry.test.js`, `tests/unit/adversarial-security.test.jsx`, `tests/unit/opsec-hardening.test.jsx`.
- **Does not hit:** `titan-quant-system/app/api/security.py` until `/api/v2/telemetry/security` is wired or remapped.

## Surfaces

| Surface | Role |
|---|---|
| Views & security tests | Calls `sanitizeText`/`sanitizeHtml`/`logSecurityEvent` |
| Backend (missing route) | Currently 404 for `/api/v2/telemetry/security` |

## See

- Source: `src/lib/sanitize.js`, `src/lib/telemetry.js`
- Drift detail: [cross-repo-api.md](../../cross-repo-api.md)
