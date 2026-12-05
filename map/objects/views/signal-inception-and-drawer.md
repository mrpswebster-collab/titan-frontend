---
type: object
cluster: views
universe: live
status: verified
verified_date: 2026-12-05
verified_commit: ecdb79e
entity: src/components/InteractiveKinematicDrawer.jsx
description: Slide-over ticker forensic inspector, Signal Inception cohort ledger, Kelly sizing calculator, and Backtest Lab modal
---

# Signal Inception, Kinematic Drawer & Backtest Lab

Per-ticker analytical suite combining `InteractiveKinematicDrawer.jsx` (kinematic charts + Why/Gates inspector), `SignalInceptionView.jsx` (TAKEN vs BLOCKED cohorts), `KellySizingCalculator.jsx` (Fractional Kelly), and `BacktestLabModal.jsx` (walk-forward simulator).

## Why this shape

Opening a ticker from the Scanner or Holdings table must fetch both 30-bar kinematic history (`/api/ticker/{ticker}/analytics?limit=30`) and Day-0 inception telemetry (`/api/v2/portfolio/inception?ticker=...`) on demand rather than hydrating 25+ tickers' bar histories in the main radar payload (protecting Render's 512 MB ceiling per Rule 26/76).

## Shape

- `InteractiveKinematicDrawer.jsx` (854L): fetches `GET /api/ticker/{ticker}/analytics?limit=30` (`:54`) and `GET /api/v2/portfolio/inception?ticker=...` (`:94-95`); embeds `KellySizingCalculator`, `PortfolioHoldingsView`, and `SignalInceptionView`.
- `SignalInceptionView.jsx` (610L): exports `formatVerifiedVolMult` (enforcing `Vol: N/A` for unverified volume per Rule 20/71) and `computeDaysSince`; reads `useInceptionLedger` (`:74`).
- `KellySizingCalculator.jsx` (181L): pure client-side position sizer embedded inside `InteractiveKinematicDrawer`.
- `BacktestLabModal.jsx` (249L): posts simulation requests to `POST /api/v2/backtest/run` (`:72`).

Citations: `src/components/InteractiveKinematicDrawer.jsx:54, 94-95`, `src/components/SignalInceptionView.jsx:74`, `src/components/BacktestLabModal.jsx:72`

## Connected to

- **owns:** `formatVerifiedVolMult`, `computeDaysSince`, ticker Why & Gates drawer, Kelly calculator, backtest runner UI.
- **owned-by:** [app-shell](../core/app-shell.md) & [pro-cockpit-and-holdings](pro-cockpit-and-holdings.md).
- **joins:** [api-client](../core/api-client.md), [portfolio-and-inception-hooks](../hooks/portfolio-and-inception-hooks.md), [kinematic-drilldown-and-backtest](../../processes/kinematic-drilldown-and-backtest.md).
- **looks-like-but-is-not:** `BacktestLabModal` hits `POST /api/v2/backtest/run` (`gateway_v2.py:3184`), NOT the legacy Sheets endpoint `POST /api/backtest` (`app/api/backtest.py:85`).

## If you change this

- **Hits:** `src/App.jsx`, `ProCockpitView.jsx`, `PortfolioHoldingsView.jsx`, [cross-repo-api.md](../../cross-repo-api.md), `tests/e2e/tier1-feature-coverage.test.jsx`.
- **Does not hit:** Backend `signal_inception.py` DB writes or `walk_forward_calibrator.py` weekly bounds.

## Surfaces

| Surface | Role |
|---|---|
| Portal Traders | Inspects ticker gates, inception cohorts, Kelly sizing, backtests |
| `titan-quant-system` (`telemetry.py`, `portfolio_api.py`, `gateway_v2.py`) | Serves analytics, inception, and backtest payloads |

## See

- Source: `src/components/InteractiveKinematicDrawer.jsx`, `src/components/SignalInceptionView.jsx`, `src/components/KellySizingCalculator.jsx`, `src/components/BacktestLabModal.jsx`
