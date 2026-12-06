---
type: object
cluster: deployment
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: vitest.config.js
description: Vitest unit, security/adversarial, and 4-tier e2e test suites with mocked API harness
---

# Vitest Test Suites (`tests/` & `src/lib/apiClient.test.js`)

Automated verification harness split into unit/security tests (`tests/unit/` + `src/lib/apiClient.test.js`) and 4-tier end-to-end UI scenario tests (`tests/e2e/tier1..4*.test.jsx`).

## Why this shape

Because `titan-frontend` has no live backend during CI/local runs, `tests/e2e/mockHarness.js` intercepts fetch calls so UI flows, boundary inputs, pairwise tab/tier combinations, and adversarial XSS/OPSEC regressions can be verified hermetically via `npm test`.

## Shape

- Runner config: `vitest.config.js` + `src/setupTests.js` (`package.json:10-13`).
- Unit & security tests (13 files, incl. `api-contract-drifts.test.jsx`, `unified-ledger-and-learning.test.jsx`, `email-intel-v157.test.jsx`): `src/lib/apiClient.test.js`, `tests/unit/{adversarial-challenger-m3, adversarial-m3-resilience, adversarial-security, auth-rbac, hooks, opsec-hardening, sanitize, schemas, telemetry}.test.*`.
- E2E tests (4 tiers + harness): `tests/e2e/{mockHarness.js, setup.js, tier1-feature-coverage, tier2-boundary-corner, tier3-pairwise-combinations, tier4-real-world-scenarios}.test.jsx`.
- **Blind spot:** Because `mockHarness.js` mocks HTTP responses locally, it mocks HTTP locally (note: the 5 prior route drifts were resolved in PR #2 and locked by `tests/unit/api-contract-drifts.test.jsx`).

Citations: `package.json:10-13`, `vitest.config.js`, `tests/e2e/mockHarness.js`

## Connected to

- **owns:** Hermetic frontend regression gate (`npm test`, `npm run test:e2e`).
- **owned-by:** Developer & CI verification layer.
- **joins:** [app-shell](../core/app-shell.md), [api-client](../core/api-client.md), [legacy-auth-modals](../views/legacy-auth-modals.md) (`auth-rbac.test.jsx`), [render-static-and-pwa](render-static-and-pwa.md) (`opsec-hardening.test.jsx`).
- **looks-like-but-is-not:** Backend CI (`titan-quant-system/.github/workflows/production_gate.yml`) runs `cd frontend && npm run build` inside the backend repo's mirror, NOT this standalone repo's Vitest suite.

## If you change this

- **Hits:** Local `npm test` signal; updating `mockHarness.js` without syncing real `titan-quant-system` routes widens contract drift.
- **Does not hit:** Runtime production bundle (`dist/`).

## Surfaces

| Surface | Role |
|---|---|
| Developers & Agents | Runs `npm test` before PRs |
| `tests/e2e/mockHarness.js` | Simulates backend API responses |

## See

- Source: `vitest.config.js`, `tests/e2e/mockHarness.js`
