# 🛡️ TITAN QUANT SYSTEM: MANDATORY AI DIRECTIVE & MASTER TOPOLOGY (Agent_Topology.md)

**Current Version:** V156 Production Hardened (November 2026)  
**Target Systems:** Google Apps Script Parent-Child Grid (`titan_frontend`), FastMCP Gateway, and Render UI  
**Directives Authority:** Lead Quantitative Architect  

---

## CORE DIRECTIVE: THE GOOGLE SHEETS MASTER NODE LAW

**UNDER NO CIRCUMSTANCES is any AI agent permitted to modify, refactor, or 'harden' the connection protocols, Google Sheets Master Node authority, or Calendar/Time-based market status checks unless explicitly requested by the user.**

The user has spent months hardening the Google Sheets execution engine. Previous agents have repeatedly caused system-wide outages by injecting fragile Python code (e.g., Yahoo Finance dependencies) to replace robust Google Sheet logic.

* **DO NOT break existing connections. DO NOT shift authority from Sheets to Python.**
* **NEVER GATE DATABASE QUERIES BEHIND API CALLS:** Do not conditionally skip Supabase SQL queries just because a live third-party API failed to return a price. External APIs are supplemental; the database is authoritative.
* **NEVER OVERWRITE NATIVE MATH WITH LOCAL VARS:** Never overwrite calculated technical indicators (like MACD) with locally computed maps that rely on HTTP payload raw data arrays.
* **DO NOT MASK EXCEPTIONS WITH BLANKET RATE LIMIT BLAMES:** You must explicitly parse exceptions (`JSONDecodeError`, `503 Service Unavailable`, `429 Rate Limit`) and implement distinct backoff logic.

---

## PART 1: MASTER SYSTEM TOPOLOGY & ECOSYSTEM

### 1. Google Sheets (Master / Child Architecture)
The Google Sheets operate on a library-inheritance model to ensure code updates propagate instantly across all trading strategies.
* **Child Sheets (The Silos):** (`pennymines`, `Special QUANT V125`, `100_ASX`, `AI_trader`). Only contains `Code_1_Wrapper.js`. Holds the actual market data, target tickers, and individual starting cash pots.
* **Master Library (The Engine):** Contains `Code_2_CoreEngine.js` through `Code_11_*.js`. Executes API webhooks to the Render server, calculates risk, and formats data payloads. Pushing to this Master Library automatically updates every connected Child Sheet.

### 2. Python FastAPI Backend (Render Server)
Hosted on Render (`asx-quant-brain.onrender.com`), this is the core web server.
* **Core Role:** Serves the Vanilla JS Frontend UI (`/ui`) and acts as the webhook receiver for all Google Sheet 5-minute syncs.
* **Volatile Memory (RAM Cache):** The `system_state` dictionary (`app/database/state.py`) holds live, sub-second calculations, including `system_state["paper_sheets"]` and `consolidated_stats`.
* **Rehydration Logic:** On reboot, the server reads from Supabase PostgreSQL to restore `system_state`, applying fallback defaults (e.g., `$100,000.00` cash pot) to legacy payloads.

### 3. Supabase Postgres Database (Persistence Layer)
The remote SQL database providing permanent storage and backup. Includes a secondary Neon DB failover connection.
* **Key Tables:**
  * `server_state`: Exact JSON snapshots of the Python RAM cache.
  * `portfolio_configs`: Running cash pot values for Multi-Tenant UI cards.
  * `trade_history`: The master append-only ledger of all executed buy/sell actions (Rule 10).
  * `workbook_backups`: Historic raw JSON payloads received from the Google Sheets.

### 4. Vanilla JS Frontend & The AI Copilot Tab (Cockpit UI)
The visual dashboard accessed via browser (`https://titan-frontend-0ahm.onrender.com` or local `/ui`).
* **Codebase Structure:** Pure Vanilla JS (`frontend/src/main.js`, `frontend/src/portfolio_silos.js`, and `frontend/src/copilot.js`).
* **The AI Copilot Tab (`#tab-copilot`):** Direct interactive interface to the FastMCP server, allowing operators to run live queries (`get_radar_targets`, `get_portfolio_health`), view Two-Stage AI pipeline decisions, and execute double-confirmed manual overrides without leaving the cockpit.

---

## PART 2: V156 MASTER DOSSIER OPERATIONAL MANDATES

### 1. Script Scope Isolation (Rule 43)
In `Code_2_CoreEngine.gs`, heartbeats and Sentinel runtime metrics must strictly target:
```javascript
PropertiesService.getDocumentProperties(); // CORRECT - Preserves Tenant Isolation
// PropertiesService.getScriptProperties(); // STRICTLY FORBIDDEN - Causes Watchdog Thrashing
```

### 2. Single-Batch Background Execution (Rule 44)
In `Code_2_CoreEngine.gs`, the background Dossier routine must execute exactly one batch per trigger under script lock:
```javascript
const lock = LockService.getScriptLock();
if (!lock.tryLock(5000)) return; // Prevent overlapping trigger collision
try {
  processSingleBatch(currentBatch);
  scheduleNextTrigger(15); // Schedule chained run in 15 seconds
} finally {
  lock.releaseLock();
}
```

### 3. Master 18-Column Array Schema (Rule 46)
All Google Apps Script collectors and Python endpoints must align to the canonical 18-element row layout:
```javascript
const DASH_HEADERS = [[  
  "Ticker",             // Col 1  (Text)  
  "Status",             // Col 2  (Text/States)  
  "Company",            // Col 3  (Text)  
  "Sector",             // Col 4  (Text)  
  "Price",              // Col 5  (Float)  
  "Mkt Cap",            // Col 6  (Float)  
  "Stability",          // Col 7  (Float)  
  "RSI",                // Col 8  (Float)  
  "Vol Mult",           // Col 9  (Float)  
  "1M Perf",            // Col 10 (Float/Percentage)  
  "QUANT SCORE",        // Col 11 (Float)  
  "ENTRY LIMIT",        // Col 12 (Float)  
  "Forensic Anomaly",   // Col 13 (Text)  
  "Timestamp",          // Col 14 (DateTime UTC)  
  "AI Report",          // Col 15 (Text)  
  "Manual_Override",    // Col 16 (Text/States)  
  "AI News Research",   // Col 17 (Boolean Checkbox)  
  "MACD"                // Col 18 (Float - Synced from Python)
]];
```

### 4. Circuit Breaker Emergency Un-Halt (Rule 47)
When `TRADING_HALTED` is active, operators invoke `resetLocalCircuitBreaker()` from the custom top menu to clear halts across both Document and Script property stores without manual deletion errors.

---

## PART 3: ZERO-TRUST MERGE GATE (RULE 40)

Before merging any Apps Script or Frontend changes:
1. Run syntax verification: `node -c sheets/Code_1_Wrapper.js` (Must return 0 errors).
2. Test exclusively inside the Sandbox test workbook (`TITAN Sandbox Workbook`).
3. Confirm Custom Menu visibility, Sentinel 5-minute ticks in `System_Log`, and execution success in Apps Script dashboard.
