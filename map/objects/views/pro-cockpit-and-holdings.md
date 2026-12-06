---
type: object
cluster: views
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/components/ProCockpitView.jsx
description: Live multi-workbook cockpit and holdings ledger with Win/Loss Ratio KPIs, Anti-Churn Shield badges, and tenant onboarding
---

# Pro Cockpit & Portfolio Holdings (`ProCockpitView.jsx` & `PortfolioHoldingsView.jsx`)

Authenticated multi-workbook portfolio workspace rendering cash pots, open equity valuations, consolidated ASX 4-workbook Win/Loss Ratio KPIs (`Closed W/L` + `Open Hit Rate`, US workbook excluded), Anti-Churn Exit Shield badges (`resolveAntiChurnShield`), and direct tenant workbook onboarding.

## Why this shape

Separates the high-level executive cockpit (`ProCockpitView`, which consumes `useFleetPortfolio` and nests `WorkbookAutoBuilderModal` + `SignalInceptionView`) from the position-level ledger (`PortfolioHoldingsView`, which calculates client-side shield states and is also embedded inside `InteractiveKinematicDrawer`).

## Shape

- `ProCockpitView` (`src/components/ProCockpitView.jsx:1-922`): calls `useFleetPortfolio(userSession?.idToken)` (`:81`), renders the 7-card top banking metric ribbon including live `Win / Loss Ratio` (`winRatePct`, `wins`/`losses`, `openWinners`/`openLosers`, `openWinRatePct`), and nests `PortfolioHoldingsView`, `SignalInceptionView`, and `WorkbookAutoBuilderModal`.
- `PortfolioHoldingsView` (`src/components/PortfolioHoldingsView.jsx:1-1278`): calls `useFleetPortfolio(userSession?.idToken)` (`:96`), renders the 6-card (`lg:grid-cols-6`) Westpac-style summary strip with Card 6 (`Win / Loss Ratio` — Closed W/L + Open Hit Rate for ASX 4-Workbook Consolidated, US excl.), exports `resolveAntiChurnShield` (Rule 20/70 5-gate shield display), and posts tenant onboarding to `POST /api/v2/tenants/onboard` (`:206`).

Citations: `src/components/ProCockpitView.jsx:33, 81`, `src/components/PortfolioHoldingsView.jsx:26, 96, 206`

## Connected to

- **owns:** `resolveAntiChurnShield`, live workbook holdings table, Win/Loss Ratio KPI tiles, tenant onboarding trigger.
- **owned-by:** [app-shell](../core/app-shell.md).
- **joins:** [portfolio-and-inception-hooks](../hooks/portfolio-and-inception-hooks.md), [signal-inception-and-drawer](signal-inception-and-drawer.md), [fleet-setup-and-wizards](fleet-setup-and-wizards.md), [radar-and-portfolio-sync](../../processes/radar-and-portfolio-sync.md).
- **looks-like-but-is-not:** The backend's legacy HTML dashboard at `titan-quant-system/app/templates/dashboard.html` (`/ui`) is a separate server-rendered cockpit for Sheets ops (reconciled via `telemetry.py` `live_quotes_cache` + ASX-only consolidation), not this React component.

## If you change this

- **Hits:** `src/App.jsx`, `InteractiveKinematicDrawer.jsx`, `tests/unit/unified-ledger-and-learning.test.jsx`, `tests/e2e/tier1-feature-coverage.test.jsx`, `tests/e2e/tier4-real-world-scenarios.test.jsx`.
- **Does not hit:** Public Scanner tab (`useRadarScanner`) or backend `order_execution.py` stop-loss enforcement (frontend only visualizes shield state).

## Surfaces

| Surface | Role |
|---|---|
| Authenticated Portal Users | Views holdings, equity, Win/Loss ratios, shield status, onboards workbooks |
| `titan-quant-system/app/api/gateway_v2.py` | Serves `/api/v2/portfolio/fleet` & `/api/v2/tenants/onboard` |

## See

- Source: `src/components/ProCockpitView.jsx`, `src/components/PortfolioHoldingsView.jsx`
