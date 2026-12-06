---
type: process
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
consumes: [../objects/views/fleet-setup-and-wizards.md, ../objects/core/api-client.md, ../objects/core/auth-context.md]
produces: [../objects/core/app-shell.md, ../objects/views/pro-cockpit-and-holdings.md]
description: End-to-end PIN/Google authentication handshake, session storage, and Google Drive workbook onboarding
---

# Auth and Onboarding

Authenticates a customer or admin via `InstitutionalGateAndSetupWizard`, writes the bearer token to `localStorage.titan_user_session`, and provisions or links tenant Google Sheets workbooks.

## Input -> Movement -> Output

User supplies email + PIN (or Google ID token / invite code) into `InstitutionalGateAndSetupWizard`. The wizard calls `gateway_v2.py` auth and onboarding endpoints through `apiClient`, storing the signed session in `localStorage.titan_user_session`. Authenticated views (`ProCockpitView`, `PortfolioHoldingsView`, `FleetSetupView`, `WorkbookAutoBuilderModal`) unlock and automatically inject `Authorization: Bearer <token>` via `apiClient.resolveAuthToken()`.

## Why this shape

Separating backend-minted session tokens (`localStorage.titan_user_session`) from optional Supabase Auth lets the portal run against `asx-quant-brain.onrender.com` even when Supabase credentials are not configured in the static build, while enforcing Rule 19 tenant isolation on every subsequent request.

## Steps

1. Fetch public auth/OAuth config: `GET /api/v2/auth/config` (`src/components/InstitutionalGateAndSetupWizard.jsx:215`).
2. Authenticate via either `POST /api/v2/auth/handshake` (`:276`) or `POST /api/v2/auth/login-with-pin` (`:321`); recover PIN via `/api/v2/auth/forgot-pin` (`:370`) and `/api/v2/auth/reset-pin` (`:402`).
3. Persist session (`idToken` / `access_token`) in `localStorage.titan_user_session`, read by `resolveAuthToken()` (`src/lib/apiClient.js:77-92`).
4. Provision turnkey Drive workbook via `POST /api/v2/onboarding/provision-drive` (`:437`) or register an existing Sheet via `POST /api/v2/tenants/onboard` (`PortfolioHoldingsView.jsx:206`, `FleetSetupView.jsx:262`) or `POST /api/v2/workbooks/auto-build` (`WorkbookAutoBuilderModal.jsx:553`).
5. Verify sheet ownership & HMAC binding via `POST /api/v2/onboarding/verify-handshake` (`InstitutionalGateAndSetupWizard.jsx:502`), enforcing Rule 19 Zero-Trust tenant ownership on `gateway_v2.py`.

## If you change this

- **Hits:** `localStorage.titan_user_session` contract in `src/lib/apiClient.js:81`, `App.jsx` session state, `titan-quant-system/app/api/gateway_v2.py` auth handlers (`:808-1125, :1536-1910`).
- **Does not hit:** Leftover Supabase OAuth components ([legacy-auth-modals](../objects/views/legacy-auth-modals.md)).

## Surfaces

| Surface | Role |
|---|---|
| `InstitutionalGateAndSetupWizard.jsx` | Drives login, PIN reset, and Drive setup |
| `WorkbookAutoBuilderModal.jsx` & `PortfolioHoldingsView.jsx` | Registers/builds tenant workbooks |
| `titan-quant-system/app/api/gateway_v2.py` | Issues tokens and provisions tenants |

## See

- Objects: [fleet-setup-and-wizards](../objects/views/fleet-setup-and-wizards.md), [api-client](../objects/core/api-client.md), [auth-context](../objects/core/auth-context.md)
- Contract: [cross-repo-api.md](../cross-repo-api.md)
- Source: `src/components/InstitutionalGateAndSetupWizard.jsx`
