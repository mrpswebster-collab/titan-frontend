---
type: object
cluster: deployment
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: render.yaml
description: Render static site blueprint, strict CSP/HSTS security headers, Vite build config, and PWA service worker
---

# Render Static Site, Security Headers & PWA (`render.yaml` & `public/`)

Deployment blueprint and browser security envelope governing how `titan-frontend` builds (`vite build` -> `dist/`), caches assets (`public/sw.js`), and restricts outbound origins via Content-Security-Policy.

## Why this shape

Hardens the SPA against XSS, clickjacking (`X-Frame-Options: DENY`, `frame-ancestors 'none'`), and unauthorized data exfiltration by allowlisting only `'self'`, `https://*.supabase.co`, `wss://*.supabase.co`, and `https://asx-quant-brain.onrender.com` in `connect-src`.

## Shape

- Render static service `titan-frontend`: `buildCommand: npm install && npm run build`, `staticPublishPath: dist`, Node 22 (`render.yaml:1-9`).
- Strict CSP (`render.yaml:11-13`), HSTS (`:14-16`), `X-Frame-Options: DENY` (`:17-19`), `X-Content-Type-Options: nosniff` (`:20-22`), `Referrer-Policy` (`:23-25`), `Permissions-Policy` (`:26-28`).
- PWA assets: `public/manifest.json`, `public/sw.js`, `public/_headers`.
- Build/tooling: `package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`.

Citations: `render.yaml:1-29`, `package.json:1-42`, `public/_headers`, `public/sw.js`

## Connected to

- **owns:** Production static hosting rules, browser CSP allowlist, PWA installability.
- **owned-by:** Render cloud deployment (`mrpswebster-collab/titan-frontend`).
- **joins:** [api-client](../core/api-client.md) (must match `connect-src` host), [auth-context](../core/auth-context.md) (`supabase.co`), `titan-quant-system/app/main.py:37-44` (CORS regex `^https://(titan-frontend[a-z0-9-]*|asx-quant-brain[a-z0-9-]*)\.onrender\.com$`).
- **looks-like-but-is-not:** `titan-quant-system/frontend/render.yaml` belongs to the synced embedded mirror (`feature/v157-email-intel-and-icm-refresh`); backend `/portal` serves `titan-quant-system/frontend_dist/` statically from FastAPI (`app/main.py:78-80`), bypassing this Render static service.

## If you change this

- **Hits:** Every outbound fetch/SSE/WebSocket host (`connect-src`), Google Sign-In/Turnstile scripts (`script-src`/`frame-src`), and `tests/unit/opsec-hardening.test.jsx`.
- **Does not hit:** Backend FastAPI deployment (`titan-quant-system/render.yaml`).

## Surfaces

| Surface | Role |
|---|---|
| Render Static Site Builder | Executes `npm install && npm run build` |
| End-user Browsers | Enforces CSP, HSTS, and Service Worker caching |

## See

- Source: `render.yaml`, `vite.config.js`, `public/_headers`, `public/sw.js`
