---
type: object
cluster: views
universe: live
status: verified
verified_date: 2026-12-05
verified_commit: ecdb79e
entity: src/components/ProCockpitView.jsx
description: Live multi-workbook cockpit and holdings ledger with Anti-Churn Shield status badges and tenant onboarding
---

# Pro Cockpit & Portfolio Holdings (`ProCockpitView.jsx` & `PortfolioHoldingsView.jsx`)

Authenticated multi-workbook portfolio workspace rendering cash pots, open equity valuations, Anti-Churn Exit Shield badges (`resolveAntiChurnShield`), and direct tenant workbook onboarding.

## Why this shape

Separates the high-level executive cockpit (`ProCockpitView`, which consumes `useFleetPortfolio` and nests `WorkbookAutoBuilderModal` + `SignalInceptionView`) from the position-level ledger (`PortfolioHoldingsView`, which calculates client-side shield states and is also embedded inside `InteractiveKinematicDrawer`).

## Shape

- `ProCockpitView` (`src/components/ProCockpitView.jsx:1-948`): calls `useFleetPortfolio(userSession?.idToken)` (`:167`), nests `PortfolioHoldingsView`, `SignalInceptionView`, and `WorkbookAutoBuilderModal`.
- `PortfolioHoldingsView` (`src/components/PortfolioHoldingsView.jsx:1-1140`): exports `resolveAntiChurnShield` (Rule 20/70 5-gate shield display) and posts tenant onboarding to `POST /api/v2/tenants/onboard` (`:222`).

Citations: `src/components/ProCockpitView.jsx:32-33, 167`, `src/components/PortfolioHoldingsView.jsx:222`

## Connected to

- **owns:** `resolveAntiChurnShield`, live workbook holdings table, tenant onboarding trigger.
- **owned-by:** [app-shell](../core/app-shell.md).
- **joins:** [portfolio-and-inception-hooks](../hooks/portfolio-and-inception-hooks.md), [signal-inception-and-drawer](signal-inception-and-drawer.md), [fleet-setup-and-wizards](fleet-setup-and-wizards.md), [radar-and-portfolio-sync](../../processes/radar-and-portfolio-sync.md).
- **looks-like-but-is-not:** The backend's legacy HTML dashboard at `titan-quant-system/app/templates/dashboard.html` (`/ui`) is a separate server-rendered cockpit for Sheets ops, not this React component.

## If you change this

- **Hits:** `src/App.jsx`, `InteractiveKinematicDrawer.jsx`, `tests/e2e/tier1-feature-coverage.test.jsx`, `tests/e2e/tier4-real-world-scenarios.test.jsx`.
- **Does not hit:** Public Scanner tab (`useRadarScanner`) or backend `order_execution.py` stop-loss enforcement (frontend only visualizes shield state).

## Surfaces

| Surface | Role |
|---|---|
| Authenticated Portal Users | Views holdings, equity, shield status, onboards workbooks |
| `titan-quant-system/app/api/gateway_v2.py` | Serves `/api/v2/portfolio/fleet` & `/api/v2/tenants/onboard` |

## See

- Source: `src/components/ProCockpitView.jsx`, `src/components/PortfolioHoldingsView.jsx`
