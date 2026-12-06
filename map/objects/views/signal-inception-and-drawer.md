---
type: object
cluster: views
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/components/InteractiveKinematicDrawer.jsx
description: Slide-over ticker forensic inspector, Signal Inception cohort ledger + Learning Intelligence Panel, Kelly sizing calculator, and Backtest Lab modal
---

# Signal Inception, Kinematic Drawer & Backtest Lab

Per-ticker analytical suite combining `InteractiveKinematicDrawer.jsx` (kinematic charts + Why/Gates inspector), `SignalInceptionView.jsx` (TAKEN vs BLOCKED cohorts + `"🧠 What Titan Has Learnt About Trading"` Intelligence Panel), `KellySizingCalculator.jsx` (Fractional Kelly), and `BacktestLabModal.jsx` (walk-forward simulator).

## Why this shape

Opening a ticker from the Scanner or Holdings table must fetch both 30-bar kinematic history (`/api/ticker/{ticker}/analytics?limit=30`) and Day-0 inception telemetry (`/api/v2/portfolio/inception?ticker=...`) on demand rather than hydrating 25+ tickers' bar histories in the main radar payload (protecting Render's 512 MB ceiling per Rule 26/76). Empirical learning insights are aggregated backend-side with a 60s RAM cache (`/api/v2/intelligence/learning-summary`) and consumed via `useLearningSummary`.

## Shape

- `InteractiveKinematicDrawer.jsx` (854L): fetches `GET /api/ticker/{ticker}/analytics?limit=30` (`:54`) and `GET /api/v2/portfolio/inception?ticker=...` (`:94-95`); embeds `KellySizingCalculator`, `PortfolioHoldingsView`, and `SignalInceptionView`.
- `SignalInceptionView.jsx` (956L): exports `formatVerifiedVolMult` (enforcing `Vol: N/A` for unverified volume per Rule 20/71) and `computeDaysSince`; reads `useInceptionLedger` (`:75`) and `useLearningSummary` (`:84`) to render the `"🧠 What Titan Has Learnt About Trading"` Intelligence Panel (plain-English `lessons`, Verified `>=1.5x` vs Unverified `Vol: N/A` win rates, `TAKEN` vs `BLOCKED` cohorts, `+25%`/`+100%` Day-0 Winner Centroids, Walk-Forward sample gate progress `N/30` & `N/50`, and bounded calibration params).
- `KellySizingCalculator.jsx` (181L): pure client-side position sizer embedded inside `InteractiveKinematicDrawer`.
- `BacktestLabModal.jsx` (249L): posts simulation requests to `POST /api/v2/backtest/run` (`:72`).

Citations: `src/components/InteractiveKinematicDrawer.jsx:54, 94-95`, `src/components/SignalInceptionView.jsx:23, 75, 84`, `src/components/BacktestLabModal.jsx:72`

## Connected to

- **owns:** `formatVerifiedVolMult`, `computeDaysSince`, `"What Titan Has Learnt"` Intelligence Panel, ticker Why & Gates drawer, Kelly calculator, backtest runner UI.
- **owned-by:** [app-shell](../core/app-shell.md) & [pro-cockpit-and-holdings](pro-cockpit-and-holdings.md).
- **joins:** [api-client](../core/api-client.md), [portfolio-and-inception-hooks](../hooks/portfolio-and-inception-hooks.md), [kinematic-drilldown-and-backtest](../../processes/kinematic-drilldown-and-backtest.md).
- **looks-like-but-is-not:** `BacktestLabModal` hits `POST /api/v2/backtest/run` (`gateway_v2.py:3213`), NOT the legacy Sheets endpoint `POST /api/backtest` (`app/api/backtest.py:85`).

## If you change this

- **Hits:** `src/App.jsx`, `ProCockpitView.jsx`, `PortfolioHoldingsView.jsx`, [cross-repo-api.md](../../cross-repo-api.md), `tests/unit/unified-ledger-and-learning.test.jsx`, `tests/e2e/tier1-feature-coverage.test.jsx`.
- **Does not hit:** Backend `signal_inception.py` DB writes or `walk_forward_calibrator.py` weekly bounds.

## Surfaces

| Surface | Role |
|---|---|
| Portal Traders | Inspects ticker gates, inception cohorts, empirical lessons & calibrator progress, Kelly sizing, backtests |
| `titan-quant-system` (`telemetry.py`, `portfolio_api.py`, `gateway_v2.py`) | Serves analytics, inception, learning-summary, and backtest payloads |

## See

- Source: `src/components/InteractiveKinematicDrawer.jsx`, `src/components/SignalInceptionView.jsx`, `src/components/KellySizingCalculator.jsx`, `src/components/BacktestLabModal.jsx`
