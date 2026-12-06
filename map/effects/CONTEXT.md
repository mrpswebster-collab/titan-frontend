# Effects — Titan Frontend Change-Impact Index

Use this catalog before making an edit: find the surface you plan to touch, open only the listed cards, and check both outward hits and **inbound external consumers**. Do not copy waterfalls here; if this table disagrees with a card, fix the card.

## Outward change-impact routing

| If you are changing... | Open these cards first | Watch out for (false neighbor / hidden impact) |
|---|---|---|
| Base URL, headers, auth token storage, or retry logic | [api-client](../objects/core/api-client.md), [cross-repo-api.md](../cross-repo-api.md), [render-static-and-pwa](../objects/deployment/render-static-and-pwa.md) | `EventSource` in `FleetSetupView.jsx:161` and `supabaseClient.js` do not inherit `apiClient` headers |
| Any `/api/v2/*` endpoint path or payload shape | [cross-repo-api.md](../cross-repo-api.md), [query-and-schemas](../objects/core/query-and-schemas.md) | `tests/e2e/mockHarness.js` mocks responses locally and will NOT catch backend path drift |
| Login, PIN reset, or Google Drive onboarding | [auth-and-onboarding](../processes/auth-and-onboarding.md), [fleet-setup-and-wizards](../objects/views/fleet-setup-and-wizards.md) | Do NOT edit `CustomerAuthModal.jsx` or `SupabaseAuthModal.jsx` — they are unimported leftovers |
| Exchange tabs, Scanner table, or sync freshness bar | [app-shell](../objects/core/app-shell.md), [exchange-and-radar-hooks](../objects/hooks/exchange-and-radar-hooks.md), [radar-and-portfolio-sync](../processes/radar-and-portfolio-sync.md) | Keep tier payloads bounded; Zero-Fake-Data Gate (Rule 27/78, `src/App.jsx:54`) bans mock ticker fallbacks |
| Holdings table, Anti-Churn badges, or Signal Inception | [pro-cockpit-and-holdings](../objects/views/pro-cockpit-and-holdings.md), [signal-inception-and-drawer](../objects/views/signal-inception-and-drawer.md), [portfolio-and-inception-hooks](../objects/hooks/portfolio-and-inception-hooks.md) | Must preserve `Vol: N/A` (`formatVerifiedVolMult`) per Rule 20/71 |
| AI Copilot prompts vs AI Analyst live queries | [ai-copilot-and-analyst](../objects/views/ai-copilot-and-analyst.md) | `AICopilotView.jsx` calls zero-LLM-quota REST telemetry hooks (`useFleetPortfolio`, `useLearningSummary`, `useEmailIntel`); live LLM inference happens in `AIAnalystTerminalView.jsx` |
| CSP, HSTS, Render static hosting, or PWA caching | [render-static-and-pwa](../objects/deployment/render-static-and-pwa.md), [telemetry-and-sanitize](../objects/core/telemetry-and-sanitize.md) | Adding any new API/font/auth host without updating `render.yaml:13` CSP blocks it in production |

## Inbound external consumers (outside this tree)

These external systems point INTO `titan-frontend` and break silently if contracts diverge:

1. **Render Static Site (`titan-frontend`):** Builds directly from `master` using `render.yaml` (`npm install && npm run build`, publishes `dist/`).
2. **`titan-quant-system` CORS Allowlist (`app/main.py:37-44`):** Only allows origins matching `^https://(titan-frontend[a-z0-9-]*|asx-quant-brain[a-z0-9-]*)\.onrender\.com$` plus `ALLOWED_ORIGINS`. Renaming the Render service breaks CORS.
3. **`titan-quant-system/frontend/` Embedded Mirror & `frontend_dist/` (`/portal`):** Backend CI (`.github/workflows/production_gate.yml:24-28`) builds the embedded `frontend/` copy inside `titan-quant-system`, NOT this repository. Synced to **100% parity** (`feature/v157-email-intel-and-icm-refresh`), so future UI edits must be mirrored to both repos to prevent new drift.
4. **Supabase Auth Project:** Redirect URLs and JWT anon key must match `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` configured in Render env vars.
