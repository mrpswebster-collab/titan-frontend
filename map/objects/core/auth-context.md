---
type: object
cluster: core
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/context/AuthContext.jsx
description: Supabase Auth React context providing session state, RBAC admin privilege checks, and sign-in/out actions
---

# Auth Context & Supabase Client (`AuthContext.jsx` & `supabaseClient.js`)

Provides `AuthProvider`, `useAuth`, `hasAdminPrivilege`, and the `supabase` SDK client for Supabase-backed authentication and role-based access checks.

## Why this shape

Separates Supabase Auth session management from the backend PIN/Google handshake stored in `localStorage.titan_user_session`, allowing `App.jsx` to call `supaSignOut` on logout while gracefully degrading when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are unset in local/CI environments.

## Shape

- `isSupabaseConfigured` guards against missing Vite env vars using safe fallback placeholders (`src/lib/supabaseClient.js:3-26`).
- `hasAdminPrivilege(user)` evaluates RBAC claims/roles (`src/context/AuthContext.jsx:12`).
- `AuthProvider` subscribes to `supabase.auth.getSession()` and `supabase.auth.onAuthStateChange()`, exposing `signIn`, `signUp`, `signOut`, `resetPassword`, `updatePassword` (`src/context/AuthContext.jsx:34-238`).

Citations: `src/context/AuthContext.jsx:12-238`, `src/lib/supabaseClient.js:3-26`

## Connected to

- **owns:** `AuthContext`, `AuthProvider`, `useAuth`, `hasAdminPrivilege`, `supabase`.
- **owned-by:** Mounted globally in `src/main.jsx:16`.
- **joins:** [app-shell](app-shell.md) (`useAuth()` at `src/App.jsx:78`), [legacy-auth-modals](../views/legacy-auth-modals.md) (`ProtectedRoute`, `SupabaseAuthModal`, `CustomerAuthModal`), `tests/unit/auth-rbac.test.jsx`.
- **looks-like-but-is-not:** Primary production login in `App.jsx` uses `InstitutionalGateAndSetupWizard.jsx` (PIN/Google handshake -> `localStorage.titan_user_session`), NOT `SupabaseAuthModal`.

## If you change this

- **Hits:** `src/main.jsx:16`, `src/App.jsx:78`, `tests/unit/auth-rbac.test.jsx`, CSP `connect-src https://*.supabase.co` in [render-static-and-pwa](../deployment/render-static-and-pwa.md).
- **Does not hit:** Backend PIN/handshake endpoints (`/api/v2/auth/login-with-pin`, `/api/v2/auth/handshake`) in `InstitutionalGateAndSetupWizard.jsx`.

## Surfaces

| Surface | Role |
|---|---|
| `src/main.jsx` & `src/App.jsx` | Wraps tree and invokes `signOut` |
| `tests/unit/auth-rbac.test.jsx` | Tests RBAC and `ProtectedRoute` gating |

## See

- Source: `src/context/AuthContext.jsx`, `src/lib/supabaseClient.js`
