---
type: api-contract
status: verified
verified_date: 2026-12-06
verified_commit: feature/v158-quant-os-copilot
description: Verified cross-repo HTTP, SSE, and FastMCP contract map between titan-frontend and titan-quant-system
---

# Cross-Repo API Contract Map (`titan-frontend` <-> `titan-quant-system`)

Authoritative, source-verified mapping of every outbound HTTP, SSE, and FastMCP contract from `mrpswebster-collab/titan-frontend` (`d080687` + `feature/v158-quant-os-copilot`) to `mrpswebster-collab/titan-quant-system` (`079fe7d` + `feature/v158-quant-os-copilot`).

## Transport & Security Envelope

- **Frontend transport:** `src/lib/apiClient.js:13-159` -> resolves `VITE_API_BASE` or `https://asx-quant-brain.onrender.com`; sends `X-Titan-CSRF: 1`, `X-Requested-With: XMLHttpRequest`, `Authorization: Bearer <token>`, `credentials: 'include'`.
- **Backend CORS:** `titan-quant-system/app/main.py:37-44` -> allows `ALLOWED_ORIGINS` + regex `^https://(titan-frontend[a-z0-9-]*|asx-quant-brain[a-z0-9-]*)\.onrender\.com$`.
- **Frontend CSP:** `titan-frontend/render.yaml:13` -> `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://asx-quant-brain.onrender.com`.

## Verified Matching Endpoints (`live`)

| Method & Path | Frontend Caller (`titan-frontend`) | Backend Handler (`titan-quant-system`) | Auth / Notes |
|---|---|---|---|
| `GET /api/v2/exchanges/status` | `src/hooks/useExchangeStatus.js:11` | `app/api/gateway_v2.py:1126` (`get_all_exchanges_status`) | Public exchange session clocks |
| `GET /api/v2/scanner/radar?exchange=` | `src/hooks/useRadarScanner.js:15` | `app/api/gateway_v2.py:1148` (`get_scanner_radar`) | Public; capped <=25 items/tier (Rule 26/76) |
| `GET /api/v2/portfolio/fleet` | `src/hooks/useFleetPortfolio.js:16` (`ProCockpitView.jsx:81`, `PortfolioHoldingsView.jsx:96`, `AICopilotView.jsx:461`, `FleetSetupView.jsx:50`), `src/components/AIAnalystTerminalView.jsx:119` | `app/api/gateway_v2.py:1914` (`get_authenticated_portfolio_fleet`) | Bearer token; Rule 19 isolated; 4-workbook ASX AUD ($60k AUM, US excl.) + `winRatePct`, `openWinners`, `openLosers`, `openWinRatePct` |
| `GET /api/v2/portfolio/inception` | `src/hooks/useInceptionLedger.js:19`, `src/components/InteractiveKinematicDrawer.jsx:95` | `app/api/portfolio_api.py:72` (mounted `/api` in `app/main.py:52`) | Supports `?workbook=` and `?ticker=` |
| `GET /api/v2/intelligence/learning-summary` | `src/hooks/useLearningSummary.js:17` (`AICopilotView.jsx:470`, `SignalInceptionView.jsx:84`) | `app/api/gateway_v2.py:4265` (`get_intelligence_learning_summary`) | Public GET (`?force_refresh=`), 60s RAM cache, zero N+1 DB; returns `inception`, `calibrator`, `fleet_closed` (4 ASX AUD workbooks, US excl.), `lessons` |
| `GET /api/ticker/{ticker}/analytics?limit=30` | `src/components/InteractiveKinematicDrawer.jsx:54` | `app/api/telemetry.py:1901` (`get_ticker_analytics`, mounted `/api`) | 30-bar Option A kinematic telemetry |
| `GET /api/v2/auth/config` | `src/components/InstitutionalGateAndSetupWizard.jsx:215` | `app/api/gateway_v2.py:808` (`get_public_auth_config`) | Public Google Client ID & auth modes |
| `POST /api/v2/auth/handshake` | `src/components/InstitutionalGateAndSetupWizard.jsx:276` | `app/api/gateway_v2.py:1536` (`customer_handshake`) | Exchanges Google/invite credentials for session |
| `POST /api/v2/auth/login-with-pin` | `src/components/InstitutionalGateAndSetupWizard.jsx:321` | `app/api/gateway_v2.py:933` (`login_with_pin`) | Email + PIN login |
| `POST /api/v2/auth/forgot-pin` | `src/components/InstitutionalGateAndSetupWizard.jsx:370` | `app/api/gateway_v2.py:1057` (`forgot_pin`) | Triggers PIN reset flow |
| `POST /api/v2/auth/reset-pin` | `src/components/InstitutionalGateAndSetupWizard.jsx:402` | `app/api/gateway_v2.py:1089` (`reset_pin`) | Completes PIN reset |
| `POST /api/v2/onboarding/provision-drive` | `src/components/InstitutionalGateAndSetupWizard.jsx:437` | `app/api/gateway_v2.py:3464` (`provision_turnkey_drive_endpoint`) | Creates customer Drive workbook via `gdrive_service` |
| `POST /api/v2/tenants/onboard` | `src/components/PortfolioHoldingsView.jsx:206`, `src/components/FleetSetupView.jsx:262` | `app/api/gateway_v2.py:1679` (`onboard_customer_tenant`) | Links existing Sheet ID to tenant |
| `GET /api/v2/settings/global` | `src/components/WorkbookAutoBuilderModal.jsx:421` | `app/api/gateway_v2.py:2675` (`get_global_intelligence_settings`) | Reads tenant intelligence settings |
| `POST /api/v2/settings/global` | `src/components/WorkbookAutoBuilderModal.jsx:460` | `app/api/gateway_v2.py:2722` (`save_global_intelligence_settings`) | Persists tenant intelligence settings |
| `POST /api/v2/workbooks/auto-build` | `src/components/WorkbookAutoBuilderModal.jsx:553` | `app/api/gateway_v2.py:2780` (`auto_build_or_update_workbook`) | Builds/updates workbook Config & tabs |
| `POST /api/v2/agent/analyze` | `src/components/AIAnalystTerminalView.jsx:187` | `app/api/gateway_v2.py:3129` (`post_agent_analyze`) | Live AI analyst query |
| `POST /api/v2/backtest/run` | `src/components/BacktestLabModal.jsx:72` | `app/api/gateway_v2.py:3213` (`post_backtest_run`) | Walk-forward simulation |
| `GET /api/v2/admin/invite-codes` | `src/components/FleetSetupView.jsx:104` | `app/api/gateway_v2.py:2552` (`list_admin_invite_codes`) | Admin RBAC |
| `POST /api/v2/admin/invite-codes` | `src/components/FleetSetupView.jsx:179` | `app/api/gateway_v2.py:2527` (`create_admin_invite_code`) | Admin RBAC |
| `POST /api/v2/agent/run-premarket` | `src/components/FleetSetupView.jsx:221` | `app/api/gateway_v2.py:3548` (`trigger_premarket_scan_endpoint`) | Triggers `cloud_agent_runner.run_premarket_briefing` |
| `POST /api/v2/sandbox/simulate-trade` | `src/components/FleetSetupView.jsx:237` | `app/api/gateway_v2.py:3641` (`simulate_sandbox_trade_endpoint`) | Runs Law Zero sandbox trade |
| `GET /api/v2/agent/stream` (SSE) | `src/components/FleetSetupView.jsx:161` (`EventSource`) | `app/api/gateway_v2.py:3599` (`stream_agent_events_endpoint`) | Real-time daemon event bus |
| `POST /api/v2/auth/mcp-token` | `src/components/FleetSetupView.jsx:118` | `app/api/gateway_v2.py:3360` (`generate_customer_mcp_token_endpoint`, alias `/api/v2/mcp/generate-token` `:3362`) | Bearer token; generates scoped FastMCP credentials |
| `POST /api/v2/admin/allowlist` | `src/components/FleetSetupView.jsx:199` | `app/api/gateway_v2.py:2565` (`add_email_to_allowlist`, alias `/api/v2/admin/allowlist-email` `:2567`) | Admin RBAC; pre-approves client email |
| `POST /api/v2/onboarding/verify-handshake` | `src/components/InstitutionalGateAndSetupWizard.jsx:502` | `app/api/gateway_v2.py:3906` (`verify_onboarding_handshake_endpoint`) | Bearer token; Rule 19 Zero-Trust tenant sheet binding |
| `GET /api/v2/sentinel/status` | `src/hooks/useSentinelStatus.js:14` (mounted in `FleetSetupView.jsx:51`) | `app/api/gateway_v2.py:3979` (`get_sentinel_status_endpoint`, alongside `/api/v2/agent/status` `:3539`) | Returns daemon status, `is_running`, and recent bounded `events` |
| `POST /api/v2/telemetry/security` | `src/lib/telemetry.js:21` | `app/api/gateway_v2.py:4060` (`ingest_security_telemetry_endpoint`) | Unauthenticated `sendBeacon`/keepalive audit + high-severity alarms |
| `GET /api/v2/intel/recent` & `GET /api/v2/intel/final-reports` | `src/hooks/useEmailIntel.js:18, 25` (`AICopilotView.jsx`) | `app/api/email_intel.py:323, 355` | Bearer JWT; RAM-only V157.13 Email Intel & Sovereign Final Ticker Reports |
| `POST /api/v2/intel/copilot/query` | Live Copilot bridge (`AICopilotView.jsx`) | `app/api/email_intel.py:381` | Bearer JWT; RAM-only holding audit & catalyst summary |
| `SSE /mcp/sse` (FastMCP) | `src/components/FleetSetupView.jsx:870-928` (config export), `AICopilotView.jsx:1127` (display only) | `app/main.py:83` -> `app/api/mcp.py` (`mcp_asgi_app`) | 19 `@mcp.tool()` tools (11 core + 8 V158 Quant OS); `/messages` 307-redirects to `/mcp/messages` |

## V158 Quant OS Control Plane & Copilot Dispatch (`live`)

All V158 endpoints enforce Bearer JWT / `x-token` authentication, Rule 19 per-tenant (`sheet_id`) isolation, Rule 26 bounded payloads (`<=25` items), and Rule 27/78 Zero-Fake-Data compliance.

| Method & Path | Frontend / Client Caller | Backend Handler (`titan-quant-system`) | Auth / Notes |
|---|---|---|---|
| `GET /api/v2/quant-os/overview` | Quant OS Control Plane / Copilot (`?sheet_id=GLOBAL`) | `app/api/quant_os.py` | Consolidated snapshot: `protections`, `alpha` (top leaders + OOD), `reflections` (recent 10), `execution` (adapter + recent 15 orders), `portfolio_mode`, `crypto_clock`, `memory_mb` |
| `GET /api/v2/quant-os/protections` | Quant OS Protections Panel (`?sheet_id=GLOBAL`) | `app/api/quant_os.py` | Active `TickerCooldownProtection`, `StoplossGuard`, `LowProfitTickerLock`, config & exit stats |
| `POST /api/v2/quant-os/protections/config` | Quant OS Protections Panel / Copilot | `app/api/quant_os.py` | Updates per-tenant protection parameters (`cooldown_days`, `stoploss_guard_*`, `low_profit_*`, `enabled`) |
| `POST /api/v2/quant-os/protections/lock` | Quant OS Protections Panel / Copilot | `app/api/quant_os.py` | Manually locks/unlocks a ticker for entry gating (never blocks exits or overrides Rule 20/70) |
| `POST /api/v2/quant-os/portfolio/hrp-preview` | Quant OS Portfolio / HRP Sizing Panel | `app/api/quant_os.py` | Runs `compute_hrp_diagnostics` (HRPOpt + Ledoit-Wolf + correlation caps) & `check_correlation_cap` (Zero-N+1 batch query) |
| `GET /api/v2/quant-os/alpha/cross-sectional` | Quant OS Alpha & OOD Panel (`?macro_regime=RISK_ON&di_threshold=2.5`) | `app/api/quant_os.py` | Vectorized `compute_cross_sectional_ranks` + `evaluate_universe_ood` (`di_score`, `is_ood`, `kelly_throttle`), capped <=25 leaders |
| `GET/POST /api/v2/quant-os/memory/reflections` | Quant OS Reflective Memory Panel / Copilot | `app/api/quant_os.py` | Lists (`?sheet_id=`) or pins/records human & agent trading lessons into Reflective Memory |
| `POST /api/v2/quant-os/replay/run` | Quant OS Parity Replay Panel / Copilot | `app/api/quant_os.py` | Runs `run_parity_replay` on `ticker` using `ticker_historical_bars` (or provided `bars`) |
| `POST /api/backtest/replay` | Backtest Lab / Parity Replay clients | `app/api/backtest.py` | Event-driven parity replay backtest delegating to `app.services.replay_engine.run_parity_replay` |
| `GET /api/v2/quant-os/execution/orders` | Quant OS Execution Panel (`?sheet_id=`) | `app/api/quant_os.py` | Lists recent tenant orders from Order State Machine (`order_sm`) |
| `POST /api/v2/quant-os/execution/reconcile` | Quant OS Execution Panel / Copilot | `app/api/quant_os.py` | Triggers on-demand `order_sm.reconcile_venue` against active venue adapter |
| `GET/POST /api/v2/quant-os/execution/adapter` | Quant OS Execution Panel / Copilot | `app/api/quant_os.py` | Inspects or switches `PAPER`/`CCXT`/`IBKR`/`IG_CFD` adapter (`dry_run=True` enforced unless `confirm_live=True`; `IG_CFD` defaults to `DEMO`/`AUD`) |
| `POST /api/v2/quant-os/execution/opp-b-preview` | Quant OS Execution Panel / Copilot | `app/api/quant_os.py` | Runs `calculate_opportunity_b_orders` with inventory skew & order-book imbalance (OBI) |
| `GET /api/v2/quant-os/crypto/quotes` | `src/hooks/useQuantOS.js` (`useCryptoQuotes`), `ExecutionAndAdapterPanel.jsx` (`?symbols=BTC/USDT,...`) | `app/api/quant_os.py` | Live 24/7 crypto spot quotes, 24h %, 8h perpetual funding rate & `funding_gate`, L2 OBI, and spread bps (Zero-Fake-Data) |
| `POST /api/v2/quant-os/crypto/paper-order` | `src/hooks/useQuantOS.js` (`usePlaceCryptoPaperOrder`), `ExecutionAndAdapterPanel.jsx` | `app/api/quant_os.py` | Dry-run / paper-only crypto order ticket (`{symbol, side, notional_usd, limit_price, sheet_id, exchange_id}`) enforced by Funding Gate & Rule 19 protections |
| `GET /api/v2/quant-os/cfd/quotes` | `src/hooks/useQuantOS.js` (`useCfdQuotes`), `CfdDeskView.jsx` | `app/api/quant_os.py` (`cfd_paper_desk.py`) | IG Markets Australia (ASIC) AUD CFD quotes across Forex (30:1), Gold/Indices (20:1), Commodities (10:1), and ASX/US Shares (5:1); bounded <=25 |
| `GET /api/v2/quant-os/cfd/status` | `src/hooks/useQuantOS.js` (`useCfdStatus`), `CfdDeskView.jsx` | `app/api/quant_os.py` (`cfd_paper_desk.py`) | Paper-only AUD CFD account (`total_equity_aud`, `free_margin_aud`, `used_margin_aud`, P&L), open LONG/SHORT positions & fills |
| `POST /api/v2/quant-os/cfd/paper-order` | `src/hooks/useQuantOS.js` (`usePlaceCfdPaperOrder`), `CfdDeskView.jsx` | `app/api/quant_os.py` (`IGCFDAdapter`) | Strictly `dry_run=True`, `acc_type="DEMO"`, `AUD` paper LONG/SHORT CFD order with ASIC leverage caps & Rule 42 kill-switch guard |
| `POST /api/v2/quant-os/cfd/close-position` | `src/hooks/useQuantOS.js` (`useCloseCfdPosition`), `CfdDeskView.jsx` | `app/api/quant_os.py` (`cfd_paper_desk.py`) | Closes open LONG/SHORT AUD CFD paper position at mark price and realizes AUD P&L |
| `POST /api/v2/quant-os/cfd/reset` | `src/hooks/useQuantOS.js` (`useResetCfdAccount`), `CfdDeskView.jsx` | `app/api/quant_os.py` (`cfd_paper_desk.py`) | Resets tenant AUD CFD paper account (default `A$25,000.00`) |
| `GET /api/v2/quant-os/cfd/auto/status` | `src/hooks/useQuantOS.js` (`useCfdAutoStatus`), `CfdAutoPaperPanel.jsx` | `app/api/quant_os.py` (`cfd_auto_paper_trader.py`) | Autonomous AUD CFD bot status (`TITAN_CFD_TREND_ATR_TWO_WAY_V1`), scored signals, actions & AUD paper equity |
| `POST /api/v2/quant-os/cfd/auto/config` | `src/hooks/useQuantOS.js` (`useUpdateCfdAutoConfig`), `CfdAutoPaperPanel.jsx` | `app/api/quant_os.py` (`cfd_auto_paper_trader.py`) | Starts/pauses autonomous AUD CFD bot or updates paper strategy parameters |
| `POST /api/v2/quant-os/cfd/auto/run-cycle` | `src/hooks/useQuantOS.js` (`useRunCfdAutoCycle`), `CfdAutoPaperPanel.jsx` | `app/api/quant_os.py` (`cfd_auto_paper_trader.py`) | Triggers immediate Two-Way Trend-Momentum + ATR Breakout paper scan & trade cycle |
| `POST /api/v2/copilot/dispatch` | `AICopilotView.jsx` natural-language & structured dispatch | `app/api/quant_os.py` | Parses `action` or NL `query` (including `cfd_auto_start/stop/run/status`) and invokes canonical Quant OS handlers, returning `{status, action_executed, summary, data}` |

## Previously Identified Contract Drifts (`RESOLVED` on `feature/fix-api-contract-drifts`)

All 5 previously flagged 404 contract drifts between `titan-frontend` and `titan-quant-system` have been **RESOLVED** (0 open HTTP contract drifts):

| # | Contract | Resolution |
|---|---|---|
| 1 | `POST /api/v2/auth/mcp-token` | `FleetSetupView.jsx:118` updated from `/api/v2/mcp/generate-token` to canonical `/api/v2/auth/mcp-token`; backend also adds `/api/v2/mcp/generate-token` alias + `client_label` support for zero-downtime rollout. |
| 2 | `POST /api/v2/admin/allowlist` | `FleetSetupView.jsx:199` updated from `/api/v2/admin/allowlist-email` to canonical `/api/v2/admin/allowlist`; backend also adds `/api/v2/admin/allowlist-email` alias for zero-downtime rollout. |
| 3 | `POST /api/v2/onboarding/verify-handshake` | Live Rule 19 tenant-verified handler added on `titan-quant-system/app/api/gateway_v2.py` matching `InstitutionalGateAndSetupWizard.jsx:502`. |
| 4 | `GET /api/v2/sentinel/status` | Live handler added on `titan-quant-system/app/api/gateway_v2.py` returning `status`, `is_running`, and bounded `events` matching `src/hooks/useSentinelStatus.js:14`. |
| 5 | `POST /api/v2/telemetry/security` | Live bounded audit/alarm handler added on `titan-quant-system/app/api/gateway_v2.py` matching `src/lib/telemetry.js:21`. |

## Embedded Frontend Mirror (`100% SYNCED PARITY`)

`titan-quant-system/frontend/` is the embedded mirror built by backend CI (`.github/workflows/production_gate.yml:24-28`) and served statically from `frontend_dist/` (`index-CCM9h561.js`) at `/portal` (`app/main.py:78-80`). **100% byte-for-byte source parity** is maintained across `titan-frontend/src/` and `titan-quant-system/frontend/src/` (synced on `master`, 2026-12-07).

## See

- [api-client](objects/core/api-client.md)
- [effects/CONTEXT.md](effects/CONTEXT.md)
- Mirror contract in backend repo: `titan-quant-system/map/cross-repo-api.md`
