---
type: object
cluster: views
universe: leftover
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/components/ProtectedRoute.jsx
description: Unimported auth/navigation components preserved for Preservation-First law and RBAC unit tests
---

# Legacy Auth & Navigation Modals (`leftover`)

Four components present in `src/components/` that are **not** imported by `src/App.jsx` or `src/main.jsx`: `CustomerAuthModal.jsx`, `SupabaseAuthModal.jsx`, `ProtectedRoute.jsx`, and `EnclaveDropdownMenu.jsx`.

## Why this shape

`titan-frontend` transitioned from Supabase OAuth/route-guard modals to the turnkey PIN + Google handshake wizard (`InstitutionalGateAndSetupWizard.jsx`), while keeping these files intact under the Preservation-First guideline (`AGENTS.md`) and `tests/unit/auth-rbac.test.jsx`.

## Shape

- `CustomerAuthModal.jsx` (129L): invokes `supabase.auth.signInWithOAuth` (`:21`); 0 live `src/` importers.
- `ProtectedRoute.jsx` (68L): wraps `SupabaseAuthModal.jsx` (311L) and `useAuth()`; 0 live `src/` importers, tested by `tests/unit/auth-rbac.test.jsx`.
- `EnclaveDropdownMenu.jsx` (303L): 0 live `src/` importers.

Citations: `src/components/CustomerAuthModal.jsx:21`, `src/components/ProtectedRoute.jsx:1-68`, `src/components/SupabaseAuthModal.jsx:1-311`, `src/components/EnclaveDropdownMenu.jsx:1-303`

## Connected to

- **owns:** Legacy OAuth modal, Supabase RBAC guard wrapper, enclave switcher dropdown.
- **owned-by:** None in live runtime (`src/App.jsx` does not import them).
- **joins:** [auth-context](../core/auth-context.md), [test-suites](../deployment/test-suites.md) (`tests/unit/auth-rbac.test.jsx`).
- **looks-like-but-is-not:** Do NOT edit these expecting production login changes; live login is [fleet-setup-and-wizards](fleet-setup-and-wizards.md) (`InstitutionalGateAndSetupWizard.jsx`).

## If you change this

- **Hits:** `tests/unit/auth-rbac.test.jsx` (if `ProtectedRoute` or `SupabaseAuthModal` breaks).
- **Does not hit:** Live production portal (`src/App.jsx`), Render bundle tree-shaken entry, or backend `/api/v2/auth/*`.

## Surfaces

| Surface | Role |
|---|---|
| `tests/unit/auth-rbac.test.jsx` | Mounts `ProtectedRoute` and `SupabaseAuthModal` |
| Production users | None (unreachable from `App.jsx`) |

## See

- Source: `src/components/ProtectedRoute.jsx`, `src/components/SupabaseAuthModal.jsx`, `src/components/CustomerAuthModal.jsx`, `src/components/EnclaveDropdownMenu.jsx`
