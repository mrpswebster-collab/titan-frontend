---
type: object
cluster: core
universe: live
status: verified
verified_date: 2026-12-05
verified_commit: ecdb79e
entity: src/App.jsx
description: Root SPA shell coordinating main tabs, exchange/tier/persona filters, modals, and live radar state
---

# App Shell (`src/main.jsx` & `src/App.jsx`)

Top-level React mount and single-page workspace router (`App`) that wraps providers (`ErrorBoundary`, `QueryClientProvider`, `AuthProvider`) and orchestrates all live views and modals.

## Why this shape

`titan-frontend` has no external client router (`react-router-dom` is not installed); tab switching (`SCANNER`, `PRO_COCKPIT`, `PORTFOLIO`, `AI_ANALYST`, `AI_COPILOT`, `FLEET_SETUP`) lives in React state inside `App` with an initial `/setup` / `#/setup` pathname resolver so Render static hosting works without rewrite drift.

## Shape

- Provider stack: `ErrorBoundary` -> `QueryClientProvider` -> `AuthProvider` -> `App` (`src/main.jsx:12-22`).
- Initial tab resolver: `resolveInitialTab()` checks `/setup` or `#/setup` -> `FLEET_SETUP`, else `SCANNER` (`src/App.jsx:145-156`).
- Core state: `activeMainTab`, `theme` (`localStorage.titan_theme`), `activeExchange` (`ASX`/`NYSE`/`LSE`/`TSX`), `activeTier` (`TIER_3`), `activePersona` (`GEOLOGIST`), `selectedTicker` (`src/App.jsx:162-176`).
- Embedded offline fallback dataset: `MOCK_TICKERS` (`src/App.jsx:54-135`) and `PERSONAS` (`src/App.jsx:137-142`) — used only when live radar data is unavailable.

Citations: `src/main.jsx:12-22`, `src/App.jsx:54-210`

## Connected to

- **owns:** Top-level modal toggles (`isFinTechProOpen`, `isBacktestOpen`, `showSetupModal`, `isRunwayOpen`, `isSecurityOpen`, `isCredentialsOpen`, `isGuideOpen`) and tab routing across [pro-cockpit-and-holdings](../views/pro-cockpit-and-holdings.md), [ai-copilot-and-analyst](../views/ai-copilot-and-analyst.md), [fleet-setup-and-wizards](../views/fleet-setup-and-wizards.md).
- **owned-by:** `index.html` `#root` container via `src/main.jsx:12`.
- **joins:** [exchange-and-radar-hooks](../hooks/exchange-and-radar-hooks.md), [auth-context](auth-context.md), [api-client](api-client.md), [signal-inception-and-drawer](../views/signal-inception-and-drawer.md).
- **looks-like-but-is-not:** `titan-quant-system/frontend/src/App.jsx` is a **drifted embedded mirror**, not the source built by `titan-frontend/render.yaml`.

## If you change this

- **Hits:** [pro-cockpit-and-holdings](../views/pro-cockpit-and-holdings.md), [fleet-setup-and-wizards](../views/fleet-setup-and-wizards.md), [test-suites](../deployment/test-suites.md) (`tests/e2e/tier1-4`), and `titan-quant-system/frontend/` if parity is required.
- **Does not hit:** `src/components/CustomerAuthModal.jsx`, `EnclaveDropdownMenu.jsx`, `ProtectedRoute.jsx`, or `SupabaseAuthModal.jsx` (all unimported leftovers).

## Surfaces

| Surface | Role |
|---|---|
| Render static site (`titan-frontend`) | Builds & serves `dist/` |
| Vitest e2e suite (`tests/e2e/*.test.jsx`) | Mounts and exercises `<App />` |

## See

- Source: `src/App.jsx`, `src/main.jsx`
