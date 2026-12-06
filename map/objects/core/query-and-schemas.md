---
type: object
cluster: core
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/lib/schemas.js
description: TanStack QueryClient configuration and Zod runtime validation schemas for tickers, capital, PINs, and API payloads
---

# Query Client & Zod Schemas (`queryClient.js` & `schemas.js`)

Shared TanStack Query cache defaults (`queryClient`) and Zod v4 input/response schemas (`TickerSchema`, `CapitalSchema`, `PinSchema`, `ExchangeStatusSchema`, `ScannerRadarSchema`).

## Why this shape

Enforces strict client-side input hygiene (ticker symbols, capital bounds, 6-digit PINs) and runtime API payload validation before rendering untrusted network fields, while bounding React Query retries so backend outages do not storm Render's 512 MB container.

## Shape

- `queryClient` configured in `src/lib/queryClient.js:3-12` and provided at `src/main.jsx:15`.
- Schemas in `src/lib/schemas.js`: `TickerSchema` (`:7`), `CapitalSchema` (`:18`), `PinSchema` (`:27`), `ExchangeStatusSchema` (`:35`), `ScannerRadarSchema` (`:47`).

Citations: `src/lib/queryClient.js:3-12`, `src/lib/schemas.js:7-60`

## Connected to

- **owns:** `queryClient`, `TickerSchema`, `CapitalSchema`, `PinSchema`, `ExchangeStatusSchema`, `ScannerRadarSchema`.
- **owned-by:** `src/lib/` data validation and cache layer.
- **joins:** [app-shell](app-shell.md), [exchange-and-radar-hooks](../hooks/exchange-and-radar-hooks.md), [portfolio-and-inception-hooks](../hooks/portfolio-and-inception-hooks.md), `tests/unit/schemas.test.js`.
- **looks-like-but-is-not:** Backend Pydantic schemas live in `titan-quant-system/app/database/models.py` and `app/api/gateway_v2.py`; changing one does not auto-sync the other.

## If you change this

- **Hits:** All React Query hooks under [hooks/_index.md](../hooks/_index.md), `tests/unit/schemas.test.js`, `tests/unit/hooks.test.jsx`.
- **Does not hit:** Backend FastAPI Pydantic validation (`titan-quant-system/app/api/gateway_v2.py`).

## Surfaces

| Surface | Role |
|---|---|
| `src/main.jsx` & `src/App.jsx` | Supplies and invalidates `queryClient` |
| `tests/unit/schemas.test.js` | Verifies Zod parsing and rejections |

## See

- Source: `src/lib/queryClient.js`, `src/lib/schemas.js`
