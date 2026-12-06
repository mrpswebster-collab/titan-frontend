---
type: object
cluster: hooks
universe: live
status: verified
verified_date: 2026-12-06
verified_commit: feature/v157-email-intel-and-icm-refresh
entity: src/hooks/useSentinelStatus.js
description: Live TanStack Query hook polling GET /api/v2/sentinel/status with 30s auto-refetch
---

# Sentinel Status Hook (`useSentinelStatus.js`)

TanStack Query hook polling Autonomous Cloud Sentinel daemon health and recent activity events at `GET /api/v2/sentinel/status`.

## Why this shape

Standardizes Sentinel daemon polling alongside the other `src/hooks/*` wrappers with 30-second refetching, exponential retry backoff, and derived `ONLINE_ACTIVE` / `OFFLINE` status + bounded `events` list for `FleetSetupView`.

## Shape

- Calls `apiClient.get('/api/v2/sentinel/status')` (`src/hooks/useSentinelStatus.js:11-42`) with `queryKey: ['sentinel', 'status']`, `refetchInterval: 30000`, and `retry: 3`.
- **Universe = `live`:** Resolves directly against `GET /api/v2/sentinel/status` in `titan-quant-system/app/api/gateway_v2.py` (returning `status`, `is_running`, and recent bounded `events`), alongside `GET /api/v2/agent/status` and SSE stream `GET /api/v2/agent/stream`.
- Consumed live by `src/components/FleetSetupView.jsx:51` to seed `agentStatus` and `agentEvents`.

Citations: `src/hooks/useSentinelStatus.js:5-42`, `src/hooks/index.js:1-7`, `src/components/FleetSetupView.jsx:51, 135-149`

## Connected to

- **owns:** `useSentinelStatus`.
- **owned-by:** `src/hooks/`.
- **joins:** [api-client](../core/api-client.md), [fleet-setup-and-wizards](../views/fleet-setup-and-wizards.md), [cross-repo-api.md](../../cross-repo-api.md), `tests/unit/hooks.test.jsx`, `tests/unit/api-contract-drifts.test.jsx`.
- **looks-like-but-is-not:** `FleetSetupView.jsx:161` also opens `EventSource('/api/v2/agent/stream')` for real-time push events; `useSentinelStatus` handles periodic status + initial event hydration via HTTP polling.

## If you change this

- **Hits:** `src/components/FleetSetupView.jsx`, `tests/unit/hooks.test.jsx`, `tests/unit/api-contract-drifts.test.jsx`, `tests/e2e/mockHarness.js`.
- **Does not hit:** `FleetSetupView.jsx`'s SSE event bus or `DualClockTelemetryBar.jsx`.

## Surfaces

| Surface | Role |
|---|---|
| `src/hooks/index.js`, `src/components/FleetSetupView.jsx` | Exported & mounted for Sentinel daemon status |
| `titan-quant-system/app/api/gateway_v2.py` | Serves live `GET /api/v2/sentinel/status` JSON |

## See

- Source: `src/hooks/useSentinelStatus.js`
- Contract record: [cross-repo-api.md](../../cross-repo-api.md)
