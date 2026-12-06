---
type: process
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
consumes: [../objects/core/api-client.md, ../objects/core/query-and-schemas.md, ../objects/hooks/exchange-and-radar-hooks.md, ../objects/hooks/portfolio-and-inception-hooks.md]
produces: [../objects/core/app-shell.md, ../objects/views/pro-cockpit-and-holdings.md, ../objects/views/signal-inception-and-drawer.md]
description: Periodic TanStack Query polling of exchanges, tiered radar targets, tenant portfolio fleet, and inception ledger
---

# Radar and Portfolio Sync

Continuously synchronizes public exchange/radar feeds and authenticated per-tenant holdings/inception data into the UI via TanStack Query hooks.

## Input -> Movement -> Output

`App`, `ProCockpitView`, and `SignalInceptionView` invoke React Query hooks parameterized by `activeExchange`, `workbook`, and session `token`. Each hook delegates to `apiClient.get(...)` with exponential backoff and CSRF/Bearer headers, storing results in `queryClient` and updating sync timestamps (`dataUpdatedAt` / `radarData.timestamp_utc`). Views render bounded tier lists (<=25 items/tier) and enforce the Zero-Fake-Data Gate (Rule 27/78): offline or empty feeds render honest empty states (`[]` / loading telemetry) with zero synthetic mock ticker fallbacks.

## Why this shape

Polling through shared TanStack Query keys deduplicates overlapping component renders, enforces manual 1-click refresh (`refetchRadar`, `refetchFleet`, `refetchInception`), and protects Render's 512 MB backend ceiling by never requesting unbounded ticker histories during routine polls.

## Steps

1. `App.jsx:93-94` calls `useExchangeStatus()` (`GET /api/v2/exchanges/status`) and `useRadarScanner(activeExchange)` (`GET /api/v2/scanner/radar?exchange=<EX>`).
2. `App.jsx:101-121` computes live sync freshness badge from `radarData.timestamp_utc` / `dataUpdatedAt` on a 1s UI clock tick.
3. `ProCockpitView.jsx:81` calls `useFleetPortfolio(userSession?.idToken)` (`GET /api/v2/portfolio/fleet`) to render tenant cash pots, open equity, live Yahoo intraday Day P&L, and Anti-Churn Shield badges.
4. `SignalInceptionView.jsx:75` calls `useInceptionLedger(token, wb)` (`GET /api/v2/portfolio/inception?workbook=<wb>`) and formats volume with `formatVerifiedVolMult` (`Vol: N/A` for unverified volume).

## If you change this

- **Hits:** [exchange-and-radar-hooks](../objects/hooks/exchange-and-radar-hooks.md), [portfolio-and-inception-hooks](../objects/hooks/portfolio-and-inception-hooks.md), [query-and-schemas](../objects/core/query-and-schemas.md), `tests/unit/hooks.test.jsx`.
- **Does not hit:** `useSentinelStatus.js` (polled independently by `FleetSetupView.jsx:51` via `GET /api/v2/sentinel/status`).

## Surfaces

| Surface | Role |
|---|---|
| `App.jsx`, `ProCockpitView.jsx`, `SignalInceptionView.jsx` | Renders live synced tables and timestamps |
| `titan-quant-system` (`gateway_v2.py`, `portfolio_api.py`) | Serves bounded JSON responses |

## See

- Objects: [exchange-and-radar-hooks](../objects/hooks/exchange-and-radar-hooks.md), [portfolio-and-inception-hooks](../objects/hooks/portfolio-and-inception-hooks.md), [pro-cockpit-and-holdings](../objects/views/pro-cockpit-and-holdings.md)
- Contract: [cross-repo-api.md](../cross-repo-api.md)
- Source: `src/App.jsx`, `src/hooks/`
