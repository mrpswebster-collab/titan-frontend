---
type: object
cluster: hooks
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/hooks/useFleetPortfolio.js
description: Authenticated TanStack Query hooks for tenant portfolio fleet state, Signal Inception cohort ledger, and Titan Learning intelligence summary
---

# Portfolio, Inception & Learning Hooks (`useFleetPortfolio.js`, `useInceptionLedger.js` & `useLearningSummary.js`)

TanStack React Query hooks fetching per-tenant portfolio holdings (`GET /api/v2/portfolio/fleet`), Signal Inception cohort telemetry (`GET /api/v2/portfolio/inception?workbook=<wb>`), and empirical learning & walk-forward calibration metrics (`GET /api/v2/intelligence/learning-summary`).

## Why this shape

All three hooks pass the caller's session `token` explicitly to `apiClient.get` (enforcing Rule 19 tenant isolation) and use frozen `EMPTY_ARRAY` / `EMPTY_OBJECT` sentinels (`src/hooks/useFleetPortfolio.js:5`, `src/hooks/useInceptionLedger.js:5`, `src/hooks/useLearningSummary.js:5-6`) to prevent infinite React re-render loops when data is loading.

## Shape

- `useFleetPortfolio(token)` -> `apiClient.get('/api/v2/portfolio/fleet', { token })` (`src/hooks/useFleetPortfolio.js:13-43`). Matches `titan-quant-system/app/api/gateway_v2.py:1914` (4-workbook ASX AUD $60k consolidation, US excluded, plus `winRatePct`, `openWinners`, `openLosers`, `openWinRatePct`).
- `useInceptionLedger(token, workbook)` -> `apiClient.get('/api/v2/portfolio/inception?workbook=...', { token })` (`src/hooks/useInceptionLedger.js:14-43`). Matches `titan-quant-system/app/api/portfolio_api.py:72` (mounted with `/api` prefix).
- `useLearningSummary(token)` -> `apiClient.get('/api/v2/intelligence/learning-summary', { token })` (`src/hooks/useLearningSummary.js:14-58`, 60s `staleTime` & `refetchInterval`, exported from `src/hooks/index.js`). Matches `titan-quant-system/app/api/gateway_v2.py:4265`.
- `useEmailIntel(token, limit)` -> `apiClient.get('/api/v2/intel/recent')` & `apiClient.get('/api/v2/intel/final-reports')` (`src/hooks/useEmailIntel.js:14-60`, manual-refresh + 60s `staleTime`, zero fake rows). Matches `titan-quant-system/app/api/email_intel.py:323, 355`.

Citations: `src/hooks/useFleetPortfolio.js:5-43`, `src/hooks/useInceptionLedger.js:5-43`, `src/hooks/useLearningSummary.js:5-58`, `src/hooks/index.js`

## Connected to

- **owns:** `useFleetPortfolio`, `useInceptionLedger`, `useLearningSummary`.
- **owned-by:** `src/hooks/` authenticated data layer.
- **joins:** [api-client](../core/api-client.md), [pro-cockpit-and-holdings](../views/pro-cockpit-and-holdings.md) (`ProCockpitView.jsx:81`, `PortfolioHoldingsView.jsx:96`, `FleetSetupView.jsx:50`), [ai-copilot-and-analyst](../views/ai-copilot-and-analyst.md) (`AICopilotView.jsx:461, 470`), [signal-inception-and-drawer](../views/signal-inception-and-drawer.md) (`SignalInceptionView.jsx:75, 84`), [radar-and-portfolio-sync](../../processes/radar-and-portfolio-sync.md).
- **looks-like-but-is-not:** `InteractiveKinematicDrawer.jsx:94-95` calls `/api/v2/portfolio/inception?ticker=...` directly via `apiClient.get` rather than `useInceptionLedger` (which filters by `workbook`).

## If you change this

- **Hits:** `ProCockpitView.jsx`, `PortfolioHoldingsView.jsx`, `AICopilotView.jsx`, `SignalInceptionView.jsx`, `tests/unit/hooks.test.jsx`, `tests/unit/unified-ledger-and-learning.test.jsx`.
- **Does not hit:** `AIAnalystTerminalView.jsx:119` (calls `apiClient.get('/api/v2/portfolio/fleet')` directly without `useFleetPortfolio`).

## Surfaces

| Surface | Role |
|---|---|
| `ProCockpitView.jsx`, `PortfolioHoldingsView.jsx`, `AICopilotView.jsx`, `SignalInceptionView.jsx` | Reads fleet, win/loss, inception, and learning-summary records |
| `titan-quant-system` (`gateway_v2.py`, `portfolio_api.py`) | Serves tenant-scoped fleet, inception, and 60s RAM-cached learning-summary payloads |

## See

- Source: `src/hooks/useFleetPortfolio.js`, `src/hooks/useInceptionLedger.js`, `src/hooks/useLearningSummary.js`
- Contract: [cross-repo-api.md](../../cross-repo-api.md)
