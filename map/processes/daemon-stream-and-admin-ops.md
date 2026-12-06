---
type: process
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
consumes: [../objects/views/fleet-setup-and-wizards.md, ../objects/core/api-client.md]
produces: [../objects/views/fleet-setup-and-wizards.md, ../objects/views/ai-copilot-and-analyst.md]
description: Real-time SSE daemon event bus, admin invite/allowlist operations, premarket triggers, MCP setup, and sandbox simulation
---

# Daemon Stream and Admin Ops

Subscribes to the backend's live Server-Sent Events daemon stream and exposes admin controls (invite codes, premarket scan triggers, sandbox trade simulation, and FastMCP client setup) inside `FleetSetupView` and `AIAnalystTerminalView`.

## Input -> Movement -> Output

Admin opens the `FLEET_SETUP` or `AI_ANALYST` tab. `FleetSetupView` opens an `EventSource` to `/api/v2/agent/stream` and dispatches privileged POST/GET requests via `apiClient`, while `AIAnalystTerminalView` posts prompts to `/api/v2/agent/analyze`. Live cloud-agent events stream into the UI console and generated FastMCP config snippets point local agents to `/mcp/sse`.

## Why this shape

SSE (`EventSource`) streams daemon thoughts and scan progress one-way over standard HTTPS without WebSocket proxy issues on Render, while admin actions stay isolated behind Bearer token auth.

## Steps

1. `FleetSetupView.jsx:51` polls `useSentinelStatus()` (`GET /api/v2/sentinel/status`) and `FleetSetupView.jsx:161` opens `new EventSource(`${getApiBase()}/api/v2/agent/stream`)` (matches `gateway_v2.py:3599`).
2. Admin manages invite codes via `GET/POST /api/v2/admin/invite-codes` (`:104, :179`), pre-approves client emails via `POST /api/v2/admin/allowlist` (`:199`), triggers premarket scans via `POST /api/v2/agent/run-premarket` (`:221`), and simulates Law Zero trades via `POST /api/v2/sandbox/simulate-trade` (`:237`).
3. `FleetSetupView.jsx:118` mints scoped FastMCP credentials via `POST /api/v2/auth/mcp-token` and `:870-928` renders copyable FastMCP `/mcp/sse?token=...` configs for Antigravity / Claude Desktop.
4. `AIAnalystTerminalView.jsx:133, 200` fetches `/api/v2/portfolio/fleet` and submits live queries to `POST /api/v2/agent/analyze`.

## If you change this

- **Hits:** [fleet-setup-and-wizards](../objects/views/fleet-setup-and-wizards.md), [ai-copilot-and-analyst](../objects/views/ai-copilot-and-analyst.md), [cross-repo-api.md](../cross-repo-api.md), Render CSP `connect-src`.
- **Does not hit:** `AICopilotView.jsx` (consumes zero-LLM-quota REST hooks `useFleetPortfolio`, `useLearningSummary`, `useEmailIntel`; does not open `/api/v2/agent/stream` SSE).

## Surfaces

| Surface | Role |
|---|---|
| `FleetSetupView.jsx` & `AIAnalystTerminalView.jsx` | Consumes SSE stream & runs admin/analyst ops |
| `titan-quant-system` (`gateway_v2.py`, `cloud_agent_runner.py`, `mcp.py`) | Broadcasts events and handles v2 ops |

## See

- Objects: [fleet-setup-and-wizards](../objects/views/fleet-setup-and-wizards.md), [ai-copilot-and-analyst](../objects/views/ai-copilot-and-analyst.md)
- Contract: [cross-repo-api.md](../cross-repo-api.md)
- Source: `src/components/FleetSetupView.jsx`, `src/components/AIAnalystTerminalView.jsx`
