---
type: process
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
consumes: [../objects/core/app-shell.md, ../objects/core/api-client.md]
produces: [../objects/views/signal-inception-and-drawer.md]
description: On-demand ticker drill-down fetching 30-bar analytics and Day-0 inception vectors, Kelly sizing, and walk-forward backtests
---

# Kinematic Drilldown and Backtest

Loads per-ticker kinematic analytics, Why/Gates audit history, Fractional Kelly sizing, and walk-forward backtest runs on user selection.

## Input -> Movement -> Output

User clicks a ticker row in `App.jsx` (setting `selectedTicker`) or opens `BacktestLabModal`. `InteractiveKinematicDrawer` fetches 30-bar analytics and ticker-scoped inception records from the backend, while `BacktestLabModal` submits strategy parameters to the v2 backtest engine. The drawer displays authentic mathematical curves, Why & Gates breakdown, and live Kelly position sizing without bloating the main radar payload.

## Why this shape

Lazy-fetching 30-bar time series only when a drawer opens keeps `/api/v2/scanner/radar` payloads tiny (<500ms, <=25 rows/tier) per Rule 26/76 while still giving full forensic transparency per symbol.

## Steps

1. Selecting a row in `App.jsx` sets `selectedTicker` (`src/App.jsx:92`), opening `InteractiveKinematicDrawer`.
2. `InteractiveKinematicDrawer.jsx:54` fetches `GET /api/ticker/{ticker}/analytics?limit=30` (served by `titan-quant-system/app/api/telemetry.py:1901`).
3. `InteractiveKinematicDrawer.jsx:94-95` fetches `GET /api/v2/portfolio/inception?ticker={ticker}` (served by `titan-quant-system/app/api/portfolio_api.py:72`).
4. Embedded `KellySizingCalculator.jsx` computes position size locally using Adaptive ATR / Half-Kelly bounds.
5. Opening `BacktestLabModal` (`isBacktestOpen`) submits `POST /api/v2/backtest/run` (`src/components/BacktestLabModal.jsx:72`, served by `gateway_v2.py:3213`).

## If you change this

- **Hits:** [signal-inception-and-drawer](../objects/views/signal-inception-and-drawer.md), [cross-repo-api.md](../cross-repo-api.md), `tests/e2e/tier1-feature-coverage.test.jsx`.
- **Does not hit:** Legacy Google Sheets backtest endpoint `POST /api/backtest` (`titan-quant-system/app/api/backtest.py:85`).

## Surfaces

| Surface | Role |
|---|---|
| `InteractiveKinematicDrawer.jsx` & `BacktestLabModal.jsx` | Renders charts, gates, Kelly sizing, backtest metrics |
| `titan-quant-system` (`telemetry.py`, `portfolio_api.py`, `gateway_v2.py`) | Computes and returns analytics/backtest payloads |

## See

- Objects: [signal-inception-and-drawer](../objects/views/signal-inception-and-drawer.md), [api-client](../objects/core/api-client.md)
- Source: `src/components/InteractiveKinematicDrawer.jsx`, `src/components/BacktestLabModal.jsx`
