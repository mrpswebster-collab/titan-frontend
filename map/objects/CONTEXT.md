# Objects — Titan Frontend Nouns

Nouns in `titan-frontend` are clustered by how an editor navigates a change, not strictly by folder depth. Open a single cluster `_index.md` rather than scanning every card.

| Cluster | Index | Owns |
|---|---|---|
| `core/` | [core/_index.md](core/_index.md) | App shell, `apiClient`, `AuthContext`, React Query + Zod schemas, security telemetry & DOMPurify |
| `hooks/` | [hooks/_index.md](hooks/_index.md) | TanStack Query polling hooks (`useExchangeStatus`, `useRadarScanner`, `useFleetPortfolio`, `useInceptionLedger`, `useSentinelStatus`, `useLearningSummary`, `useEmailIntel`) |
| `views/` | [views/_index.md](views/_index.md) | Live cockpit/holdings/inception/copilot/fleet views, setup wizards, and leftover auth modals |
| `deployment/` | [deployment/_index.md](deployment/_index.md) | Render static site + CSP headers + PWA service worker + Vitest unit/e2e suites |
