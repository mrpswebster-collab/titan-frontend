---
type: object
cluster: views
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/components/InstitutionalGateAndSetupWizard.jsx
description: Live auth/onboarding gate, Fleet Setup ops console (SSE + admin + sandbox), and Workbook Auto-Builder modal
---

# Institutional Gate, Fleet Setup & Workbook Auto-Builder

The three operational & onboarding surfaces: `InstitutionalGateAndSetupWizard.jsx` (PIN/Google login + Drive provisioning), `FleetSetupView.jsx` (admin invites, MCP tokens, SSE daemon event bus, premarket trigger, sandbox simulation), and `WorkbookAutoBuilderModal.jsx` (global settings + turnkey sheet builder).

## Why this shape

Consolidates high-privilege setup, RBAC admin operations, and multi-tenant Google Drive provisioning behind authenticated Bearer/PIN flows while keeping operational modals (`FinTechProSuiteModal`, `GuidedTourModal`, `SecurityThreatModal`, `SequencedTradingRunwayModal`, `UserCredentialsModal`) toggleable from `App.jsx`.

## Shape

- `InstitutionalGateAndSetupWizard.jsx` (1923L): calls `GET /api/v2/auth/config` (`:215`), `POST /api/v2/auth/handshake` (`:276`), `POST /api/v2/auth/login-with-pin` (`:321`), `POST /api/v2/auth/forgot-pin` (`:370`), `POST /api/v2/auth/reset-pin` (`:402`), `POST /api/v2/onboarding/provision-drive` (`:437`), and live `POST /api/v2/onboarding/verify-handshake` (`:502`).
- `FleetSetupView.jsx` (1077L): polls `useSentinelStatus()` (`GET /api/v2/sentinel/status`, `:51`), opens `EventSource('/api/v2/agent/stream')` (`:161`), calls `/api/v2/admin/invite-codes` (`:104, :179`), canonical `POST /api/v2/auth/mcp-token` (`:118`), canonical `POST /api/v2/admin/allowlist` (`:199`), `/api/v2/agent/run-premarket` (`:221`), `/api/v2/sandbox/simulate-trade` (`:237`), and `/api/v2/tenants/onboard` (`:262`).
- `WorkbookAutoBuilderModal.jsx` (1513L): calls `GET/POST /api/v2/settings/global` (`:421, :460`) and `POST /api/v2/workbooks/auto-build` (`:553`). All routes match `gateway_v2.py`.
- Supporting modals imported by `App.jsx`: `DualClockTelemetryBar`, `ExchangeSwitcherTabs`, `UniversalTierSelector`, `FinTechProSuiteModal`, `GuidedTourModal`, `HelpTooltip`, `SecurityThreatModal`, `SequencedTradingRunwayModal`, `UserCredentialsModal`.

Citations: `src/components/InstitutionalGateAndSetupWizard.jsx:215-515`, `src/components/FleetSetupView.jsx:51, 104-262, 870-928`, `src/components/WorkbookAutoBuilderModal.jsx:421-553`

## Connected to

- **owns:** Production login session creation (`localStorage.titan_user_session`), SSE event subscriber, MCP config generator, turnkey workbook builder UI.
- **owned-by:** [app-shell](../core/app-shell.md) (and `WorkbookAutoBuilderModal` is also opened from `ProCockpitView.jsx` & `FleetSetupView.jsx`).
- **joins:** [api-client](../core/api-client.md), [sentinel-status-hook](../hooks/sentinel-status-hook.md), [auth-and-onboarding](../../processes/auth-and-onboarding.md), [daemon-stream-and-admin-ops](../../processes/daemon-stream-and-admin-ops.md), [cross-repo-api.md](../../cross-repo-api.md).
- **looks-like-but-is-not:** [legacy-auth-modals](legacy-auth-modals.md) (`CustomerAuthModal`, `SupabaseAuthModal`, `ProtectedRoute`) are NOT mounted by `App.jsx`.

## If you change this

- **Hits:** [auth-and-onboarding](../../processes/auth-and-onboarding.md), [daemon-stream-and-admin-ops](../../processes/daemon-stream-and-admin-ops.md), [cross-repo-api.md](../../cross-repo-api.md), `tests/e2e/tier1-4*.test.jsx`.
- **Does not hit:** `src/context/AuthContext.jsx` Supabase email/password flow (PIN/handshake auth writes `localStorage.titan_user_session` directly).

## Surfaces

| Surface | Role |
|---|---|
| Portal Admins & New Tenants | Authenticates, provisions Google Drive sheets, runs premarket/sandbox ops |
| `titan-quant-system/app/api/gateway_v2.py` | Handles auth, onboarding, SSE stream, settings, auto-build |

## See

- Source: `src/components/InstitutionalGateAndSetupWizard.jsx`, `src/components/FleetSetupView.jsx`, `src/components/WorkbookAutoBuilderModal.jsx`
- Contract & drift ledger: [cross-repo-api.md](../../cross-repo-api.md)
