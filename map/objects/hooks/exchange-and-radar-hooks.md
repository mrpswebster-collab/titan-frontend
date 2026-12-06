---
type: object
cluster: hooks
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/hooks/useRadarScanner.js
description: TanStack Query hooks polling exchange session status and tiered radar scanner targets
---

# Exchange & Radar Hooks (`useExchangeStatus.js` & `useRadarScanner.js`)

Polling hooks that drive the top exchange clock bar (`GET /api/v2/exchanges/status`) and the main Scanner table (`GET /api/v2/scanner/radar?exchange=<EX>`).

## Why this shape

Isolating exchange status and radar polling into TanStack Query hooks deduplicates background refreshes, tracks `dataUpdatedAt` for the live sync telemetry badge, and cleanly isolates per-exchange query keys (`['radar', activeExchange]`) when switching between ASX, NYSE, LSE, and TSX.

## Shape

- `useExchangeStatus()` calls `apiClient.get('/api/v2/exchanges/status')` (`src/hooks/useExchangeStatus.js:8-28`).
- `useRadarScanner(activeExchange)` calls `apiClient.get('/api/v2/scanner/radar?exchange=...')` (`src/hooks/useRadarScanner.js:10-38`).
- Re-exported through barrel `src/hooks/index.js:1-7`.
- Both backend routes are **VERIFIED MATCH** in `titan-quant-system/app/api/gateway_v2.py:1126` and `:1148` (strictly capped to <=25 items/tier per Rule 26/76).

Citations: `src/hooks/useExchangeStatus.js:8-28`, `src/hooks/useRadarScanner.js:10-38`, `src/hooks/index.js:1-7`

## Connected to

- **owns:** `useExchangeStatus`, `useRadarScanner`.
- **owned-by:** `src/hooks/` data-fetching layer.
- **joins:** [api-client](../core/api-client.md), [query-and-schemas](../core/query-and-schemas.md), [app-shell](../core/app-shell.md) (`src/App.jsx:93-94`), [radar-and-portfolio-sync](../../processes/radar-and-portfolio-sync.md).
- **looks-like-but-is-not:** Zero-Fake-Data Gate (Rule 27/78) removes all static mock/demo ticker arrays from `src/App.jsx:54`; when `useRadarScanner` is loading or empty, the UI displays honest empty/loading states rather than synthetic tickers.

## If you change this

- **Hits:** `src/App.jsx:93-121`, `DualClockTelemetryBar.jsx`, `ExchangeSwitcherTabs.jsx`, `tests/unit/hooks.test.jsx`.
- **Does not hit:** Authenticated portfolio endpoints (`useFleetPortfolio`, `useInceptionLedger`).

## Surfaces

| Surface | Role |
|---|---|
| `src/App.jsx` | Consumes live radar + exchange status |
| `titan-quant-system/app/api/gateway_v2.py` | Serves both public `GET /api/v2/*` endpoints |

## See

- Source: `src/hooks/useExchangeStatus.js`, `src/hooks/useRadarScanner.js`
- Contract: [cross-repo-api.md](../../cross-repo-api.md)
