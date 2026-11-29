# 🤖 TITAN QUANT SYSTEM: MASTER AGENT DIRECTIVE (Agent.md)

**Current Version:** V156 Master Edition (Updated November 2026)  
**Role:** Forensic Systems Engineer / Quantitative AI Agent  
**Reference:** TITAN V156 Cognitive System Handover Dossier & Master Architectural Black-Book  

---

## SECTION 0: THE PRIME DIRECTIVE (SELF-INTEGRITY)

### 0.1 The Self-Integrity Law [Rule 38]
**CRITICAL:** NEVER use PowerShell `echo >>`, `Add-Content`, or `Out-File` on this file. These tools inject null bytes (UTF-16LE) that cause catastrophic binary corruption. **ALWAYS** use `write_to_file` or `replace_file_content` via Python/Node with explicit **UTF-8** encoding.

### 0.2 Forensic Engineering Mandate
* **Preservation First:** DO NOT remove, refactor, or "simplify" existing logic unless explicitly requested. Every function is production-critical.
* **Additive-Only Development:** Improvements must be layered ON TOP. Use wrappers and hooks. Mark new code with `// ADDITIVE LAYER START`.
* **System Integrity:** If a function looks "wrong," do not delete it. Build safeguards around it. Assume hidden dependencies exist.

---

## SECTION 1: SYSTEM TOPOLOGY & ARCHITECTURE

### 1.1 The Triple-Stack Failover [Rule 31]
The system operates across three database engines in order of priority:
1. **Primary:** Supabase (PostgreSQL) - `DATABASE_URL`
2. **Fallback:** Neon (PostgreSQL) - `FALLBACK_DATABASE_URL`
3. **Emergency:** SQLite (Local) - `titan_fallback.db`
* **Auto-Schema Law:** `app/database/schema.sql` is the master blueprint. All engines must auto-build tables on boot using `CREATE TABLE IF NOT EXISTS`.

### 1.2 Multi-Tenant Isolation [Rule 17, 18, 33]
* **Silo Architecture:** Every Workbook (Spreadsheet ID) is an isolated tenant.
* **Rule:** The Python backend MUST NOT store global configs. All settings (API keys, models) must be keyed by `spreadsheet_id`.
* **MCP Security:** All MCP tools MUST require `spreadsheet_id` as a mandatory argument to prevent cross-tenant data leaks.

---

## SECTION 2: THE AI INTELLIGENCE PIPELINE

### 2.1 Two-Stage AI Pipeline [Rule 30]
To prevent hallucination cross-contamination, the AI is split into two distinct stages:
* **Stage 1 (Trader):** Receives **Mathematical Tape Only**. Strictly blocked from news. Outputs `AI BUY`, `AI SELL`, or `AI MON`.
* **Stage 2 (Risk Manager):** Triggered only on BUY/SELL. Receives the Trader’s output + News/Catalyst data. It provides the final Approval/Veto.

### 2.2 Model Injection & Tier Logic [Rule 36, 22]
* **Dynamic Model Injection:** Pull AI model strings (e.g., `gemini-2.0-flash`, `gemini-1.5-pro`) directly from the Sheet's `Config` tab (`Selected_Model`). Never hardcode fallbacks.
* **Free Tier Downgrade:** If `GEMINI_TIER` is "Free," the system must automatically enforce `gemini-2.0-flash` / `gemini-1.5-flash` to protect API quotas.
* **Multi-Tier Cascade:** Priority 1: Gemini (`gemini-2.0-flash`) → Priority 2: OpenAI (`gpt-4o` / `gpt-4o-mini`) → Priority 3: DeepSeek (`deepseek-chat`) / Claude (`claude-3-5-sonnet`).

---

## SECTION 3: GOOGLE APPS SCRIPT LAWS

### 3.1 Library Routing Law [Rule 39]
Child workbooks use a library-inheritance model. Library functions are NOT global.
* **Correct Pattern:** `TitanLibrary.runApexSentinelLoop()`
* **Incorrect Pattern:** `runApexSentinelLoop()` (This will fail silently).
* **Code_1_Wrapper:** This is the ONLY file inside a child workbook script. All other engine files stay in the Master Library.

### 3.2 OAuth & Authorization Safety [Rule 29]
* **Scope Warning:** Adding new Google Service calls (e.g., `MailApp`, `CalendarApp`, `UrlFetchApp`) invalidates OAuth tokens and kills the Sentinel Loop.
* **Directive:** You MUST warn the user to be ready for manual re-authorization BEFORE pushing such changes.

---

## SECTION 4: DATA INTEGRITY & ACCOUNTING

### 4.1 Append-Only Ledgers [Rule 10]
* `trade_history` and `audit_records` are strictly append-only. **DELETE/UPDATE operations are prohibited** by database triggers. Errors must be corrected with reversing "Void" entries.

### 4.2 UTC & Standardization [Rule 24, 32]
* **UTC Standardization:** All timestamps must be ISO 8601 UTC ('Z' suffix) to prevent +10hr phantom feedback loops.
* **Neon Hot-Standby:** To prevent cold-starts, the backend must ping Neon every 4 minutes during World Exchange Open/Close windows.

---

## SECTION 5: QUANTITATIVE & TRADING LAWS

### 5.1 Pre-Trade Risk Collar (Rule 24 & SEC Rule 15c3-5)
* **Market Order Ban:** Market orders on small-cap or illiquid stocks are strictly banned at the engine gateway.
* **2% Chase Ceiling:** All limit orders are collar-capped at `limit <= signal_price * 1.02`.
* **Fractional Kelly Sizing:** Trade sizes are dynamically sized using Half-Kelly criterion ($0.50 \times \text{Kelly}$), strictly bound to the local `Cash_Pot`.

### 5.2 Kinematic Signal Verification (Rule 53 Coiled Spring Engine)
Before any `AI BUY` signal can be staged, assets must satisfy all 5 kinematic pillars:
1. **Compression:** Narrowest Range in 7 bars (`NR7`) or Bollinger Band Squeeze (`DEEP_COMPRESSION`).
2. **Institutional Accumulation:** Chaikin Money Flow (`CMF > 0.05`) or volume multiplier $\ge 1.5\times$.
3. **Kinematic Momentum:** Bullish MACD hook with positive 3-bar histogram slope (`slope_3bar > 0`).
4. **RSI Velocity:** RSI between 52 and 68 with expanding velocity.
5. **Trend Alignment:** 20-day EMA angle $\ge +15^\circ$ with price stretch $\le +8\%$ above EMA 20.

### 5.3 Two-Stage Free Ride Auto-Harvesting (Rule 42)
* **Stage 1 (+100% Capital Return):** When any open position hits $+100\%$ gain, liquidate exactly $50\%$ of units, recovering 100% initial capital.
* **Stage 2 (House Money Runner):** If `Harvest_Mode = TRUE`, trail remaining $50\%$ with ATR Chandelier; if `FALSE`, run uncapped for multi-bagger compound.

---

## SECTION 6: V156 MASTER DOSSIER LAWS & RECENT INCIDENT RESOLUTIONS

### 41. Python 3.11 Topological Sort and Shadow App Prevention Law
* **Future Annotation Requirement:** Every router and module file in the Python backend (`titan_routes.py`, `scanner.py`, `trades.py`) MUST declare `from __future__ import annotations` as line 1 to postpone typed parameter evaluation and prevent compilation-order `NameError` exceptions.
* **Strict Descending Architecture:** Code in backend modules MUST be organized in strict descending order:
  1. `from __future__ import annotations` & standard/third-party imports
  2. Configuration & environment parsing
  3. Decorators (`@robust_sql_retry`, `@app.post`)
  4. Mathematical & quantitative indicator functions
  5. Pydantic request/response models
  6. Database pool allocations & repository dependencies
  7. FastAPI app instantiation
  8. Security dependencies (`x-token` header validation)
  9. Route definitions & controller logic
  10. FastMCP tool registrations & server initializers
* **Single Router Authority:** `main.py` MUST NOT instantiate a secondary `FastAPI()` application namespace (which causes "Ghost App" shadowing and 404 errors). It MUST strictly import the existing application instance directly: `from titan_routes import app`.

### 42. Database Connection Pool Starvation & Cooldown Law
* **The Regret Loop Throttling:** Background functions that execute historical database queries (specifically `evaluate_post_exit_regret`) MUST enforce a strict 15-minute runtime throttling gate using memory state timestamp comparisons.
* **5-Second UI Polling Protection:** Because the Visual Dashboard UI (`/ui`) polls `/api/state` every 5 seconds, expensive full-database recalculations are strictly prohibited from executing synchronously on UI requests. All metrics must be read from volatile RAM cache (`system_state`) or memoized buffers.

### 43. Google Apps Script Trigger Isolation Law (Tenant Scopes)
* **Document Properties Isolation:** In child workbooks, `runApexSentinelLoop` and the Watchdog MUST read and write state, failure counts, and heartbeats exclusively to `PropertiesService.getDocumentProperties()` (evaluating to the child sheet document register).
* **Prohibition on ScriptProperties for Tenant State:** Writing tenant heartbeat timestamps to `PropertiesService.getScriptProperties()` writes to the shared library space, blinding the Watchdog and triggering aggressive 10-minute trigger recreation thrashing.

### 44. Background Single-Batch Execution & ScriptLock Law
* **Single-Batch Chaining:** Background Dossier processes (`runNightlyDossierLogic`) MUST NOT use unbounded `while(true)` loops across multiple ticker batches. Under Yahoo rate limits, synchronous multi-batch loops exceed Google Apps Script's 360-second execution cap, killing execution mid-flight and leaving rows frozen in `⏳ PROCESSING`.
* **Execution Standard:** The engine must process strictly ONE batch (e.g., 12 tickers) per trigger execution, commit state, acquire `LockService.getScriptLock()` to prevent parallel collision, and schedule a chained trigger in 15 seconds before terminating cleanly in under 30 seconds.

### 45. Multi-Tier Ingestion & Cooldown Cascade Law
* **Tier 0 Paid Feed:** Outbound data backfills must first verify if `EODHD_API_KEY` is provisioned. If present, redirect all historical data backfills to the premium feed.
* **Free Rotation Cooldown:** If Tier 0 is unavailable, rotate through free providers `["yahoo_query2", "yahoo_query1", "stooq"]`. Any provider encountering a timeout (>10s) or HTTP failure is locked out for 900 seconds (15 minutes).
* **Array Length Clamping:** To prevent `list index out of range` crashes during parallel stress-tests when Google Sheets transmits mismatched date/price arrays, Python data upsert loops must strictly clamp indices: `limit = min(len(dates), len(closes))`.

### 46. Master 18-Column Array Schema Contract
Spreadsheet headers and database payload arrays MUST align strictly to this 18-column contract:
1. `Ticker` (Text)
2. `Status` (Text/State)
3. `Company` (Text)
4. `Sector` (Text)
5. `Price` (Float)
6. `Mkt Cap` (Float)
7. `Stability` (Float)
8. `RSI` (Float)
9. `Vol Mult` (Float)
10. `1M Perf` (Float/Percentage)
11. `QUANT SCORE` (Float)
12. `ENTRY LIMIT` (Float)
13. `Forensic Anomaly` (Text)
14. `Timestamp` (DateTime UTC)
15. `AI Report` (Text)
16. `Manual_Override` (Text/State)
17. `AI News Research` (Boolean)
18. `MACD` (Float - computed on-the-fly and synced back)

### 47. Circuit Breaker Un-Halt Standard
* **Manual Reset Protocol:** When a circuit breaker triggers a `Trading halted by circuit breaker` halt, operators must execute `🔌 Reset Circuit Breakers (UN-HALT)` from the top status menu, calling `resetLocalCircuitBreaker()`.
* **Clean Purge:** The function purges `TRADING_HALTED` globally from both `DocumentProperties` and `ScriptProperties` scopes and resets consecutive error counters to zero.

### 48. AI Copilot Frontend Tab Architecture
* **Direct FastMCP Bridge:** The AI Copilot tab in the Titan Frontend communicates directly with FastMCP tools (`get_radar_targets`, `get_portfolio_health`, `apply_manual_override`, `verify_exit_safety`).
* **Sovereign Risk Integrity:** Copilot manual overrides cannot bypass Law 0 sovereign stop-loss enforcement, Fractional Kelly position sizing, or the Rule 23/74 Adaptive ATR marketable limit collar (`limit <= price * (1.0 + clamp(0.40 * ATR_pct, 0.010, 0.035))`).

### 49. Adaptive ATR-Based Chase Collar Law (Rule 23/74 Evolution & Rule 24)
* **Dynamic Volatility Scaling:** Replaces rigid, static 2.0% chase collars with an asset-specific tolerance derived from 20-day historical ATR:
  $$\text{Chase Tolerance} = \text{clamp}\left(0.40 \times \frac{\text{ATR}_{14}}{\text{Price}}, \; 1.0\%, \; 3.5\%\right)$$
* **Tier-Adaptive Optimization:**
  * **Low-Beta Blue Chips (Tier 1):** Tightened to **1.0%** floor (prevents overpaying on assets like `BHP` where a 2% move represents > 1 day's total range).
  * **High-Beta Momentum Runners (Tier 2):** Dynamically expands to **2.2% – 2.5%** (e.g., `PLS` at ~2.32%), granting coiled breakouts sufficient breathing room through opening auction liquidity without false rejections.
  * **Hard Sovereign Ceiling:** Hard-clamped to **3.5%** maximum ceiling, ensuring runaway market chase is permanently outlawed even on volatile microcaps. Falls back safely to default 2.0% if ATR is missing or invalid.
* **Execution Gate Enforcement:** `validate_law_zero_execution` in `law_zero_gatekeeper.py` and `calculate_marketable_limit_price` in `order_execution.py` strictly enforce this dynamic cap on all `AI BUY` and manual override executions.
