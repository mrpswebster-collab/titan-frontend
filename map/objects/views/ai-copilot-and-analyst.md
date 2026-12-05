---
type: object
cluster: views
universe: live
status: verified
verified_date: 2026-12-05
verified_commit: ecdb79e
entity: src/components/AIAnalystTerminalView.jsx
description: Live AI Analyst Terminal calling /api/v2/agent/analyze alongside the client-side AICopilotView prompt/inspector workspace
---

# AI Analyst Terminal & AI Copilot (`AIAnalystTerminalView.jsx` & `AICopilotView.jsx`)

Two distinct AI views in the portal: `AIAnalystTerminalView` executes live backend LLM/quant analysis (`POST /api/v2/agent/analyze`), while `AICopilotView` is a client-side prompt builder, typeahead guide, and Sentinel thought-stream / Help Window inspector.

## Why this shape

Separates stateful backend LLM inference calls (which consume Gemini quota and require tenant portfolio context from `GET /api/v2/portfolio/fleet`) from zero-cost client-side prompt scaffolding, categorized MCP command templates, and interactive rule inspection (`AICopilotView`).

## Shape

- `AIAnalystTerminalView.jsx` (518L): fetches `GET /api/v2/portfolio/fleet` (`:133`) and submits prompts to `POST /api/v2/agent/analyze` (`:200`). Both match `titan-quant-system/app/api/gateway_v2.py:1914` and `:3100`.
- `AICopilotView.jsx` (1901L): makes **0 live HTTP calls**; displays FastMCP connection telemetry (`Connected (/mcp/sse)` at `:874`), categorized prompt dropdowns, typeahead, and interactive Help Window.

Citations: `src/components/AIAnalystTerminalView.jsx:133, 200`, `src/components/AICopilotView.jsx:874`

## Connected to

- **owns:** Live analyst query UI (`AIAnalystTerminalView`), Copilot prompt catalog & Help Window (`AICopilotView`).
- **owned-by:** [app-shell](../core/app-shell.md).
- **joins:** [api-client](../core/api-client.md), [cross-repo-api.md](../../cross-repo-api.md).
- **looks-like-but-is-not:** `AICopilotView` displays FastMCP labels (`:874`) but does NOT open an SSE connection itself; actual FastMCP SSE URLs and token generation live in `FleetSetupView.jsx:870-928` and backend `app/api/mcp.py`.

## If you change this

- **Hits:** `src/App.jsx`, `tests/e2e/tier1-feature-coverage.test.jsx`, and (for `AIAnalystTerminalView`) `titan-quant-system/app/api/gateway_v2.py:3100`.
- **Does not hit:** Backend `app/api/mcp.py` FastMCP tool definitions or `app/services/ai_analysis.py` nightly Sheets batch queue.

## Surfaces

| Surface | Role |
|---|---|
| Portal Analysts | Runs live `/api/v2/agent/analyze` queries & browses Copilot guides |
| `titan-quant-system/app/api/gateway_v2.py` | Processes `/api/v2/agent/analyze` |

## See

- Source: `src/components/AIAnalystTerminalView.jsx`, `src/components/AICopilotView.jsx`
