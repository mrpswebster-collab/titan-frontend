# Titan Frontend System Map — How to Walk

This map covers `mrpswebster-collab/titan-frontend` verified at branch `feature/icm-system-map` (base commit `ecdb79e`, 2026-12-05).

## Reading protocol (stay under ~8,000 tokens)

1. Start at [AGENTS.md](AGENTS.md) (L0) to resolve colliding names and pick a lane.
2. Jump to [effects/CONTEXT.md](effects/CONTEXT.md) if planning a change, or to one cluster `_index.md` under [objects/CONTEXT.md](objects/CONTEXT.md).
3. Open only the 1–3 cards relevant to your edit and follow their `See` links straight to source. Never slurp every folder.

## Universes

| Universe | Meaning in this repo |
|---|---|
| `live` | Imported into `src/main.jsx` -> `src/App.jsx`, built by `npm run build`, deployed by `render.yaml`. |
| `leftover` | Files still in `src/components/` or root docs with zero live imports from `App.jsx` (some covered by unit tests). Preserve per Preservation-First law unless explicitly removed. |
| `ghost` | Endpoints called by the frontend (`src/hooks/useSentinelStatus.js`, `src/lib/telemetry.js`, parts of `FleetSetupView.jsx` and `InstitutionalGateAndSetupWizard.jsx`) whose backend route paths do not exist or have drifted in `titan-quant-system`. Documented in [cross-repo-api.md](cross-repo-api.md). |

## Maintenance commands (run from repo root)

- Regenerate cluster indexes: `python3 -I map/_tools/index.py map/objects/core map/objects/hooks map/objects/views map/objects/deployment map/processes`
- Verify all links and contract inputs: `python3 -I map/_tools/links.py map`
- Export graph + visual viewer: `python3 -I map/_tools/links.py map --graph map/_graph.jsonl && python3 -I map/_tools/viz.py map/_graph.jsonl -o map/viz.html`

## Walk test

A cold agent with no memory must be able to:
1. Reach `map/AGENTS.md` in one hop from root `AGENTS.md` or `CONTEXT.md`.
2. Distinguish `AICopilotView` vs `AIAnalystTerminalView` and live vs leftover auth modals from `map/AGENTS.md` alone.
3. Open any card and verify exact `path:line` citations and first-order `Hits` / `Does not hit`.
4. Confirm `python3 -I map/_tools/links.py map` exits `0` with `0 broken`.
