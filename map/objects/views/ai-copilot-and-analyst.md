---
type: object
cluster: views
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/components/AIAnalystTerminalView.jsx
description: Live AI Analyst Terminal (/api/v2/agent/analyze) alongside AICopilotView consuming live useFleetPortfolio & useLearningSummary telemetry
---

# AI Analyst Terminal & AI Copilot (`AIAnalystTerminalView.jsx` & `AICopilotView.jsx`)

Two distinct AI views in the portal: `AIAnalystTerminalView` executes live backend LLM/quant analysis (`POST /api/v2/agent/analyze`), while `AICopilotView` is a live-data Copilot command workspace that consumes `useFleetPortfolio` (`GET /api/v2/portfolio/fleet`) and `useLearningSummary` (`GET /api/v2/intelligence/learning-summary`) alongside prompt templates and the interactive Help Window.

## Why this shape

Separates stateful backend LLM inference calls (which consume Gemini quota in `AIAnalystTerminalView`) from zero-LLM-quota live telemetry & empirical learning queries (`AICopilotView`), while enforcing Rule 27/78 (Zero-Fake-Data Law: zero hardcoded balances or fake win rates).

## Shape

- `AIAnalystTerminalView.jsx` (521L): fetches `GET /api/v2/portfolio/fleet` (`:119`) and submits prompts to `POST /api/v2/agent/analyze` (`:187`). Both match `titan-quant-system/app/api/gateway_v2.py:1914` and `:3129`.
- `AICopilotView.jsx` (2181L): **now calls live HTTP hooks** — `useFleetPortfolio(userSession?.idToken)` (`:461`) for live consolidated ASX 4-workbook metrics (US workbook excluded: Total Net Equity, Liquid Cash Pot, Capital Exposure %, Open Positions, Closed Win/Loss Ratio, Open Hit Rate) and `useLearningSummary(userSession?.idToken)` (`:470`), and `useEmailIntel(userSession?.idToken, 20)` (`:483`, V157.13 manual-refresh Email Intel strip + `LIVE RENDER` / `STANDBY` badge) powering the `"🧠 What Has Titan Learnt About Trading?"` quick prompt & empirical lessons handler; also displays FastMCP connection telemetry (`Connected (/mcp/sse)` at `:1127`), categorized prompt dropdowns, typeahead, and interactive Help Window.

Citations: `src/components/AIAnalystTerminalView.jsx:119, 187`, `src/components/AICopilotView.jsx:33, 461, 470, 1127`

## Connected to

- **owns:** Live analyst query UI (`AIAnalystTerminalView`), Copilot live fleet/learning telemetry & Help Window (`AICopilotView`).
- **owned-by:** [app-shell](../core/app-shell.md).
- **joins:** [api-client](../core/api-client.md), [portfolio-and-inception-hooks](../hooks/portfolio-and-inception-hooks.md), [cross-repo-api.md](../../cross-repo-api.md).
- **looks-like-but-is-not:** `AICopilotView` displays FastMCP labels (`:1127`) and fetches REST fleet/learning endpoints (`:461, :470`) but does NOT open a FastMCP SSE connection or consume Gemini LLM quota; actual FastMCP SSE URLs and token generation live in `FleetSetupView.jsx:870-928` and backend `app/api/mcp.py`.

## If you change this

- **Hits:** `src/App.jsx`, `tests/unit/unified-ledger-and-learning.test.jsx`, `tests/unit/email-intel-v157.test.jsx`, `tests/e2e/tier1-feature-coverage.test.jsx`, `titan-quant-system/app/api/gateway_v2.py:1914, :3129, :4265`.
- **Does not hit:** Backend `app/api/mcp.py` FastMCP tool definitions or `app/services/ai_analysis.py` nightly Sheets batch queue.

## Surfaces

| Surface | Role |
|---|---|
| Portal Analysts | Runs live `/api/v2/agent/analyze` queries, inspects live ASX fleet health & empirical learning lessons |
| `titan-quant-system/app/api/gateway_v2.py` | Serves `/api/v2/agent/analyze`, `/api/v2/portfolio/fleet`, `/api/v2/intelligence/learning-summary` |

## See

- Source: `src/components/AIAnalystTerminalView.jsx`, `src/components/AICopilotView.jsx`
