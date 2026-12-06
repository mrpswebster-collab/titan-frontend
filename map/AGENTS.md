# Titan Frontend — System Map (L0)

Walkable edit graph for `titan-frontend` (`titan-customer-ui`). Source code stays the truth; cards cite `path:line` and never duplicate specs.

## Where things live

| Folder / File | Job |
|---|---|
| [CONTEXT.md](CONTEXT.md) | How to walk the map, universe definitions, and walk test |
| [objects/CONTEXT.md](objects/CONTEXT.md) | Noun cards clustered by editor task (`core/`, `hooks/`, `views/`, `deployment/`) |
| [processes/CONTEXT.md](processes/CONTEXT.md) | Verb cards for real runtime flows |
| [effects/CONTEXT.md](effects/CONTEXT.md) | Change-impact index ("if you edit X, open these cards") |
| [cross-repo-api.md](cross-repo-api.md) | Verified HTTP/SSE/MCP contract map (`titan-frontend` <-> `titan-quant-system`) |
| [_meta/schema.md](_meta/schema.md) | Closed node types, frontmatter rules, and naming convention |
| `_templates/` | Blank starters (`object.md`, `process.md`) |
| `_tools/` | Standard-library scripts (`index.py`, `links.py`, `viz.py`) |

## Route by task

| If you are... | Open |
|---|---|
| Changing API calls, auth headers, or backend URLs | [cross-repo-api.md](cross-repo-api.md) -> [api-client](objects/core/api-client.md) |
| Editing auth, PIN login, or onboarding | [auth-and-onboarding](processes/auth-and-onboarding.md) -> [fleet-setup-and-wizards](objects/views/fleet-setup-and-wizards.md) |
| Touching Radar, Portfolio, or Inception data | [radar-and-portfolio-sync](processes/radar-and-portfolio-sync.md) -> [objects/hooks/_index.md](objects/hooks/_index.md) |
| Checking blast radius before an edit | [effects/CONTEXT.md](effects/CONTEXT.md) |
| Rebuilding indexes or checking links | `python3 -I map/_tools/links.py map` |

## Name collisions (read before editing)

- **Standalone UI vs Embedded Mirror:** `titan-frontend` (this repo, Render static site) and `titan-quant-system/frontend/` (embedded mirror compiled by backend CI into `frontend_dist/`) are at **100% synced parity** (`feature/v157-email-intel-and-icm-refresh`), though still deployed independently.
- **AI Copilot vs AI Analyst Terminal:** `AICopilotView.jsx` calls live `useFleetPortfolio` (`GET /api/v2/portfolio/fleet`), `useLearningSummary` (`GET /api/v2/intelligence/learning-summary`), and `useEmailIntel` (`GET /api/v2/intel/{recent,final-reports}`) for live ASX 4-workbook metrics and empirical lessons (no longer 0 HTTP calls), without invoking Gemini quota; `AIAnalystTerminalView.jsx` makes live LLM `POST /api/v2/agent/analyze` calls.
- **Institutional Gate vs Legacy Auth Modals:** `InstitutionalGateAndSetupWizard.jsx` is the live PIN/Google/Drive onboarding gate; `CustomerAuthModal.jsx`, `SupabaseAuthModal.jsx`, `ProtectedRoute.jsx`, and `EnclaveDropdownMenu.jsx` are **leftover** (unimported by `App.jsx`).
- **Sentinel Status vs Agent Stream:** `useSentinelStatus.js` polls live `GET /api/v2/sentinel/status` (30s heartbeat/initial events in `FleetSetupView.jsx:51`); continuous push daemon events arrive via `EventSource` on `/api/v2/agent/stream` (`FleetSetupView.jsx:161`).
