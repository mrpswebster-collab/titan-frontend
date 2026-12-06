# titan-frontend - Repository Orientation (L1)

Standalone React 18 + Vite + Tailwind + TanStack Query customer portal (`titan-customer-ui`) deployed as a Render static site (`render.yaml`), talking to the `titan-quant-system` FastAPI backend (`https://asx-quant-brain.onrender.com`) and Supabase Auth.

## Where things live

| Path | ICM Role | Universe | Purpose |
|---|---|---|---|
| `AGENTS.md` | Catalog + Factory laws | live | Binding trading, security, and preservation rules + ICM pointer |
| `map/` | System map | live | Walkable edit graph: [map/AGENTS.md](map/AGENTS.md) |
| `src/` | Product code | live (mixed) | React app shell, hooks, views, `apiClient`, Zod schemas |
| `public/` | Product static assets | live | PWA `manifest.json`, service worker `sw.js`, `_headers` |
| `tests/` | Verification | live | Vitest unit (`tests/unit/`) and e2e (`tests/e2e/`) suites |
| `render.yaml` | Deployment contract | live | Render static site build (`dist`), CSP, HSTS, security headers |
| `Agent.md`, `Agent_Topology.md`, `handoff.md`, `CONCEPT_*.md` | Reference docs | leftover/reference | Legacy architectural notes and handover docs (preserved read-only) |

## Commands (run from repo root)

- Dev server: `npm run dev`
- Production build: `npm run build`
- Full test suite: `npm test` (Vitest)
- Verify ICM links: `python3 -I map/_tools/links.py map`

## Cross-repo relationship (CRITICAL)

- Backend API & FastMCP server: sibling repo `mrpswebster-collab/titan-quant-system` (see [map/cross-repo-api.md](map/cross-repo-api.md)).
- `titan-quant-system/frontend/` holds an embedded CI mirror at **synced parity** with this standalone repo (`feature/v157-email-intel-and-icm-refresh`); changes here still require mirroring to keep `titan-quant-system/frontend_dist/` in sync.
