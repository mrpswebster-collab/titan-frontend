---
type: object
cluster: hooks
universe: ghost
status: verified
verified_date: 2026-12-05
verified_commit: ecdb79e
entity: src/hooks/useSentinelStatus.js
description: Hook polling GET /api/v2/sentinel/status (ghost/drifted — backend route does not exist)
---

# Sentinel Status Hook (`useSentinelStatus.js`)

TanStack Query hook designed to poll Sentinel daemon health at `GET /api/v2/sentinel/status`.

## Why this shape

Created alongside the other `src/hooks/*` wrappers to surface Sentinel thought-stream / status badges, but the target path drifted from the backend's actual status endpoints.

## Shape

- Calls `apiClient.get('/api/v2/sentinel/status')` (`src/hooks/useSentinelStatus.js:11-42`).
- **Universe = `ghost` (verified drift):** `titan-quant-system` defines **no** `/api/v2/sentinel/status` route; live backend status endpoints are `GET /api/v2/agent/status` (`app/api/gateway_v2.py:3496`) and `GET /api/v2/controller/status` (`app/api/gateway_v2.py:3703`), plus SSE stream `GET /api/v2/agent/stream` (`:3556`).

Citations: `src/hooks/useSentinelStatus.js:5-42`, `src/hooks/index.js:1-5`

## Connected to

- **owns:** `useSentinelStatus`.
- **owned-by:** `src/hooks/`.
- **joins:** [api-client](../core/api-client.md), [cross-repo-api.md](../../cross-repo-api.md), `tests/unit/hooks.test.jsx`.
- **looks-like-but-is-not:** Live daemon telemetry in `FleetSetupView.jsx:161` uses `EventSource('/api/v2/agent/stream')`, NOT `useSentinelStatus`.

## If you change this

- **Hits:** `tests/unit/hooks.test.jsx` and any future view wired to `useSentinelStatus`.
- **Does not hit:** `FleetSetupView.jsx`'s SSE event bus or `DualClockTelemetryBar.jsx`.

## Surfaces

| Surface | Role |
|---|---|
| `src/hooks/index.js`, `tests/unit/hooks.test.jsx` | Exported & unit-tested |
| `titan-quant-system` | Currently returns 404 (unwired) |

## See

- Source: `src/hooks/useSentinelStatus.js`
- Drift record: [cross-repo-api.md](../../cross-repo-api.md)
