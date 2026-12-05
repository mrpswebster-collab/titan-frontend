---
type: object
cluster: hooks
universe: live
status: verified
verified_date: 2026-12-05
verified_commit: ecdb79e
entity: src/hooks/useFleetPortfolio.js
description: Authenticated TanStack Query hooks for tenant portfolio fleet state and Signal Inception cohort ledger
---

# Portfolio & Inception Hooks (`useFleetPortfolio.js` & `useInceptionLedger.js`)

Authenticated React Query hooks fetching per-tenant portfolio holdings (`GET /api/v2/portfolio/fleet`) and Signal Inception cohort telemetry (`GET /api/v2/portfolio/inception?workbook=<wb>`).

## Why this shape

Both hooks pass the caller's session `token` explicitly to `apiClient.get` (enforcing Rule 19 tenant isolation) and use a frozen `EMPTY_ARRAY` sentinel (`src/hooks/useFleetPortfolio.js:5`, `src/hooks/useInceptionLedger.js:5`) to prevent infinite React re-render loops when data is loading.

## Shape

- `useFleetPortfolio(token)` -> `apiClient.get('/api/v2/portfolio/fleet', { token })` (`src/hooks/useFleetPortfolio.js:13-43`). Matches `titan-quant-system/app/api/gateway_v2.py:1914`.
- `useInceptionLedger(wb, token)` -> `apiClient.get('/api/v2/portfolio/inception?workbook=...', { token })` (`src/hooks/useInceptionLedger.js:14-43`). Matches `titan-quant-system/app/api/portfolio_api.py:72` (mounted with `/api` prefix).

Citations: `src/hooks/useFleetPortfolio.js:5-43`, `src/hooks/useInceptionLedger.js:5-43`

## Connected to

- **owns:** `useFleetPortfolio`, `useInceptionLedger`.
- **owned-by:** `src/hooks/` authenticated data layer.
- **joins:** [api-client](../core/api-client.md), [pro-cockpit-and-holdings](../views/pro-cockpit-and-holdings.md) (`ProCockpitView.jsx:167`), [signal-inception-and-drawer](../views/signal-inception-and-drawer.md) (`SignalInceptionView.jsx:74`), [radar-and-portfolio-sync](../../processes/radar-and-portfolio-sync.md).
- **looks-like-but-is-not:** `InteractiveKinematicDrawer.jsx:94-95` calls `/api/v2/portfolio/inception?ticker=...` directly via `apiClient.get` rather than `useInceptionLedger` (which filters by `workbook`).

## If you change this

- **Hits:** `ProCockpitView.jsx`, `PortfolioHoldingsView.jsx`, `SignalInceptionView.jsx`, `tests/unit/hooks.test.jsx`.
- **Does not hit:** `AIAnalystTerminalView.jsx:133` (calls `apiClient.get('/api/v2/portfolio/fleet')` directly without this hook).

## Surfaces

| Surface | Role |
|---|---|
| `ProCockpitView.jsx`, `SignalInceptionView.jsx` | Reads fleet & inception records |
| `titan-quant-system` (`gateway_v2.py`, `portfolio_api.py`) | Serves tenant-scoped payloads |

## See

- Source: `src/hooks/useFleetPortfolio.js`, `src/hooks/useInceptionLedger.js`
- Contract: [cross-repo-api.md](../../cross-repo-api.md)
