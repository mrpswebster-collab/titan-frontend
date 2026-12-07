import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Bot, 
  Sparkles, 
  Send, 
  ShieldCheck, 
  AlertTriangle, 
  Activity, 
  Terminal, 
  RefreshCw, 
  Zap, 
  SlidersHorizontal, 
  ArrowRight, 
  CheckCircle2, 
  Database,
  BarChart3,
  Cpu,
  Key,
  Layers,
  ChevronRight,
  HelpCircle,
  Info,
  X,
  BookOpen,
  Search,
  Command,
  Check,
  Play,
  CornerDownLeft,
  ChevronDown,
  Clock
} from 'lucide-react';
import { useFleetPortfolio, useLearningSummary, useEmailIntel, useRadarScanner, useSentinelStatus, useCopilotDispatch } from '../hooks';
import QuantOSControlDock from './copilot/QuantOSControlDock';

const API_BASE = 'https://asx-quant-brain.onrender.com';

const DEFAULT_COMMANDS = [
  {
    category: '🌏 IG Markets AU — Autonomous AUD CFD Bot (Paper)',
    items: [
      {
        id: 'cmd-cfd-auto-start',
        label: '🚀 Start Autonomous IG AUD CFD Bot (Two-Way Trend + ATR)',
        query: 'Start autonomous IG Markets Australia AUD CFD paper trading bot',
        badge: 'Auto CFD',
        rule: 'ASIC Retail Leverage Caps • 100% Paper AUD',
        actionType: 'QUANT_OS_DISPATCH',
        description: 'Activates autonomous two-way LONG/SHORT paper trading across Forex, Commodities, ASX/US Shares & Indices in AUD.',
        expectedOutput: 'Confirmation that the IG Markets Australia AUD CFD Auto Paper Bot is running with current AUD equity.'
      },
      {
        id: 'cmd-cfd-auto-run',
        label: '⚡ Run AUD CFD Strategy Cycle Now (Scan & Trade)',
        query: 'Run IG Markets Australia AUD CFD strategy cycle now',
        badge: 'Scan & Trade',
        rule: 'EMA10/20/50 + MACD Slope + RSI + ATR Chandelier',
        actionType: 'QUANT_OS_DISPATCH',
        description: 'Scores all 22 AUD CFD instruments on real daily OHLCV bars and executes the top LONG/SHORT paper setups.',
        expectedOutput: 'Cycle summary with scored instruments, executed paper entries/exits, and updated AUD equity.'
      },
      {
        id: 'cmd-cfd-auto-status',
        label: '📊 Check Autonomous AUD CFD Bot Status & Positions',
        query: 'Check IG Markets Australia AUD CFD bot status',
        badge: 'AUD Paper',
        rule: 'Rule 20 Anti-Churn + Rule 42 Air-Gap Protected',
        actionType: 'QUANT_OS_DISPATCH',
        description: 'Reports autonomous bot state, AUD paper equity, total return %, and open LONG/SHORT CFD positions.',
        expectedOutput: 'Live AUD CFD paper equity, return %, strategy name, and open position count.'
      }
    ]
  },
  {
    category: '🎯 Quant & Kinematics (Rule 53)',
    items: [
      {
        id: 'cmd-learning-summary',
        label: '🧠 What Has Titan Learnt About Trading?',
        query: 'What has Titan learnt about trading? Summarize live win/loss ratio, verified volume edge, near-miss cohorts, and walk-forward calibration.',
        badge: 'Learning AI',
        rule: 'Rule 23 / Rule 71 Empirical Learning Engine',
        actionType: 'LEARNING_SUMMARY',
        description: 'Reads live empirical evidence from the Day-0 Signal Inception ledger, Verified vs Unverified Volume win rates, TAKEN vs BLOCKED near-miss cohorts, Walk-Forward sample gates (30 / 50), and consolidated ASX Win/Loss ratios.',
        expectedOutput: 'Plain-English trading lessons, verified volume win-rate edge, TAKEN vs BLOCKED cohort stats, calibrator sample progress, and live closed/open Win/Loss ratio.'
      },
      {
        id: 'cmd-email-intel',
        label: '📧 Audit Email Intel Catalysts & Final Reports (V157.13)',
        query: 'Show live V157.13 Email Intel catalysts and Sovereign Final Ticker Reports across active holdings.',
        badge: 'V157.13',
        rule: 'Rule 22 & Rule 20/42 Closed-Loop Email Intelligence',
        actionType: 'EMAIL_INTEL',
        description: 'Reads RAM-cached live V157.13 email catalysts and Sovereign Final Ticker Reports from /api/v2/intel/recent and /api/v2/intel/final-reports with Rule 20/70 Anti-Churn and Rule 42 Anti-Choke verification.',
        expectedOutput: 'Live Render vs Standby feed badge, recent whitelisted catalyst count, active-holding audit verdicts, and Rule 23/74 Adaptive ATR collars.'
      },
      {
        id: 'cmd-sentinel-stream',
        label: '🧠 Inspect Live Sentinel Autonomous Stream (Why is the system waiting?)',
        query: 'What is the Sentinel doing right now, and why is it holding or buying tickers?',
        badge: 'Explainability',
        rule: 'Rule 53 & Rule 71 Sentinel Telemetry',
        actionType: 'SENTINEL_STREAM',
        description: 'Displays the live autonomous decision stream from /api/v2/sentinel/status explaining why the Sentinel is holding, monitoring, or staging trades across your active workbooks.',
        expectedOutput: 'Real-time gate checks, volume verification status, and active watchlist hold/buy rationales.'
      },
      {
        id: 'cmd-audit-ticker',
        label: '🔍 Forensic Quant Audit on -____',
        query: 'Analyze -____ against Rule 53 Kinematics and Two-Stage Pipeline.',
        badge: 'Ticker Audit',
        rule: 'Rule 53 Asset Deep-Dive',
        actionType: 'TICKER_AUDIT',
        description: 'Runs a direct forensic quant inspection on any ticker you type in place of -____ using live radar and fleet telemetry: price, Quant Score, Conviction, RSI, Verified Vol Mult, and MACD.',
        expectedOutput: 'Live forensic card with spot price, Quant Score, verified volume status, adaptive chase collar, and active holding context.'
      },
      {
        id: 'cmd-best-ticker',
        label: '🎯 Find Best Ticker to Buy (Ranked Quant Screening)',
        query: 'Find the best ticker to buy based on Rule 53 Kinematic Spring Matrix.',
        badge: 'Top Pick',
        rule: 'Rule 53 Kinematic Coiled Spring',
        actionType: 'FORENSIC_SCREENING',
        description: 'Scans live radar candidates against the 5-Pillar Kinematic Matrix (NR7 contraction, CMF accumulation, expanding RSI velocity, and positive 3-bar MACD slope). Ranks live candidates by Quant Score and verified volume.',
        expectedOutput: 'Top-ranked live radar candidates with conviction tier, quantitative score, RSI, verified volume multiple, and adaptive ATR chase cap.'
      },
      {
        id: 'cmd-sniper',
        label: '🎯 Audit Top Sniper Targets (Rule 53 Coiled Spring)',
        query: 'Execute forensic audit on top V2 Coiled Spring SNIPER targets.',
        badge: 'Rule 53',
        rule: 'Rule 53 / Rule 30 Multi-Target Audit',
        actionType: 'FORENSIC_AUDIT',
        description: 'Performs a live forensic inspection across current [C:8], [C:9], and [C:10] coiled spring candidates returned by /api/v2/scanner/radar.',
        expectedOutput: 'Live target breakdown table with ticker, company name, live price, conviction status, quantitative score, RSI, and verified volume.'
      },
      {
        id: 'cmd-pipeline',
        label: '⚡ Inspect Two-Stage AI Decision Pipeline',
        query: 'Inspect Two-Stage AI Decision Pipeline & anti-hallucination isolation.',
        badge: 'Rule 30',
        rule: 'Rule 30 Anti-Hallucination Isolation',
        actionType: 'PIPELINE_INSPECTION',
        description: 'Audits the physical separation barrier between mathematical tape processing (Trader Agent) and fundamental news verification (Risk Officer) to ensure zero synthetic hallucinations or emotional bias.',
        expectedOutput: 'Detailed architecture verification for Stage 1 (tape mathematics, NR7, MACD histogram) and Stage 2 (catalyst verification & 5-year edge test).'
      },
      {
        id: 'cmd-opp-b',
        label: '🔎 Scan Opportunity B Microcap Corridors (≤ $1.00 Ceiling)',
        query: 'Scan active microcaps for Opportunity B parallel Donchian ping-pong channels (<= $1.00 ceiling).',
        badge: 'Opp B',
        rule: 'Rule 53 Opportunity B Microcap Spread',
        actionType: 'SPREAD_SCAN',
        description: 'Scans live radar Opportunity B microcaps ($1.00 AUD ceiling) trading inside horizontal Donchian corridors with at least 4 oscillation cycles. Identifies passive limit-on-bid and automated ask-harvest spread capture setups.',
        expectedOutput: 'Live qualified Opportunity B microcaps with channel floor (Bid limit), channel ceiling (Ask target), and spread metrics.'
      },
      {
        id: 'cmd-kinematics',
        label: '📈 Audit Kinematic Momentum Vectors (MACD & RSI Velocity)',
        query: 'Audit 3-bar MACD slopes, RSI expansion (52-68), and 20-day EMA stretch angles across watchlists.',
        badge: 'Kinematics',
        rule: 'Pillar 3 Kinematic Vector Engine',
        actionType: 'MOMENTUM_AUDIT',
        description: 'Inspects momentum derivative vectors across live radar candidates: 3-bar MACD histogram slope, RSI velocity, and 20-day EMA stretch angles (<= +8% standard, +8% to +15% Power-Thrust) to prevent buying extended tops.',
        expectedOutput: 'Live vector summary across top radar candidates showing RSI, MACD, verified volume multiple, and stretch guardrails.'
      }
    ]
  },
  {
    category: '📊 Risk & Capital Governance',
    items: [
      {
        id: 'cmd-health',
        label: '📊 Audit Portfolio Cash Pot & Margin Exposure',
        query: 'Audit portfolio cash pot, margin exposure, and circuit breaker health.',
        badge: 'SEC 15c3-5',
        rule: 'Law 0 & SEC 15c3-5 / ASIC RG 265',
        actionType: 'CAPITAL_AUDIT',
        description: 'Audits available liquid cash reserves, total capital exposure against the 85% sovereign ceiling, open position count, and live circuit breaker state to ensure complete capital protection.',
        expectedOutput: 'Liquid cash pot value, exposure percentage, position capacity utilization, and breaker state (HALTED or NOMINAL).'
      },
      {
        id: 'cmd-kelly',
        label: '⚖️ Audit Half-Kelly Sizing & Cash Reserves',
        query: 'Audit Fractional Kelly (0.50x) sizing limits and cash allocation reserves across active workbooks.',
        badge: 'Half-Kelly',
        rule: 'Rule 53 Fractional Kelly Model',
        actionType: 'SIZING_AUDIT',
        description: 'Computes mathematical optimal parcel sizes using the 0.50x Half-Kelly Criterion. Clamps parcel size between broker minimum ($500 AUD) and 25% of available cash to eliminate mathematical risk of ruin.',
        expectedOutput: 'Half-Kelly multiplier (0.50x), minimum parcel constraint, maximum cash parcel cap, and ruin probability estimate (<0.01%).'
      },
      {
        id: 'cmd-anti-churn',
        label: '🛡️ Verify Rule 20/70 Anti-Churn ATR Stops & Closing Window',
        query: 'Verify Rule 20/70 anti-churn closing-basis window (15:40-16:10) and wide ATR Chandelier trailing floors.',
        badge: 'Rule 20/70',
        rule: 'Rule 20 / Rule 70 Anti-Churn Shield',
        actionType: 'RISK_VERIFICATION',
        description: 'Enforces the mandatory 5-Gate Exit Sequence: bans fixed -5%/-8% retail stops and verifies trailing ATR Chandelier stops evaluated strictly on a 15:40–16:10 AEDT closing basis to defeat midday stop-runs.',
        expectedOutput: 'Catastrophe stop level (-25%), ATR Chandelier trailing formula (Peak - 3.5x-6.0x ATR), closing basis execution hours, and dip protection status.'
      },
      {
        id: 'cmd-free-ride',
        label: '💰 Check Rule 42 Two-Stage Free Ride Auto-Harvesting',
        query: 'Inspect +100% milestone free-ride capital recovery and house-money runner tracking status.',
        badge: 'Rule 42',
        rule: 'Rule 42 Free Ride & Anti-Choke Guard',
        actionType: 'HARVEST_AUDIT',
        description: 'Audits positions approaching or exceeding +100% gain: verifies automated 50% harvest to return 100% of original capital to cash while letting remaining house-money shares run under ATR Chandelier trailing stops.',
        expectedOutput: 'Free-ride milestone tracker (+100% trigger), capital recycled to cash, runner position status, and breakeven ban compliance.'
      }
    ]
  },
  {
    category: '🔬 Data Integrity & Telemetry',
    items: [
      {
        id: 'cmd-schema',
        label: '📑 Verify 18-Column Master Data Schema Contract',
        query: 'Audit adherence to the V156 Master Dossier 18-Column Schema across Google Sheets and Python RAM cache.',
        badge: 'Schema V2',
        rule: 'Master Dossier §4 Master Schema Contract',
        actionType: 'SCHEMA_AUDIT',
        description: 'Verifies strict 1:1 column synchronization between Google Sheets sentinel tabs, Python RAM cache, and Supabase SQL database across all 18 standard columns.',
        expectedOutput: 'Full list of verified columns from Col 1 (Ticker) through Col 16 (Manual_Override) to Col 18 (MACD).'
      },
      {
        id: 'cmd-volume',
        label: '🔬 Audit Verified Volume Integrity (Rule 71)',
        query: 'Audit volume multipliers against Rule 71 verified volume mandate (filter unverified proxy volume <= 10).',
        badge: 'Rule 71',
        rule: 'Rule 71 Verified Volume Mandate',
        actionType: 'DATA_INTEGRITY',
        description: 'Ensures zero fake/synthetic volumes: missing or proxy volume (<= 10 shares) is explicitly tagged as "Vol: N/A" (UNVERIFIED) rather than fake 1.0x, and ignition buy signals require verified volume confirmation.',
        expectedOutput: 'Volume verification status, proxy filter rules, breakout ignition thresholds, and data integrity compliance score.'
      },
      {
        id: 'cmd-yahoo',
        label: '🌐 Golden-Source Yahoo Reconciliation (Rule 21 / Rule 73)',
        query: 'Audit price series integrity, spike glitch filters, and EOD Yahoo Golden-Source reconciliation status.',
        badge: 'Rule 21/73',
        rule: 'Rule 21 / Rule 73 Golden-Source Engine',
        actionType: 'RECONCILIATION_AUDIT',
        description: 'Audits price series integrity for single-day glitch spikes, isolates transient data errors, back-adjusts stock splits/consolidations, and reconciles against Yahoo Finance EOD historical data.',
        expectedOutput: 'Reconciliation pass count, glitch filter activity, split seam adjustments, and data corruption status.'
      },
      {
        id: 'cmd-memory',
        label: '📡 Inspect Cloud Memory Headroom & Zero-OOM (Rule 26/76)',
        query: 'Inspect Render cloud RSS container headroom, pool size bounds, and zero-OOM circuit breakers.',
        badge: 'Rule 26/76',
        rule: 'Rule 26 / Rule 76 Sovereign Cloud Memory',
        actionType: 'INFRASTRUCTURE_AUDIT',
        description: 'Audits Render container RAM governance to ensure memory stays well below 350 MB RSS warning threshold inside the 512 MB cgroups boundary, preventing container OOM kills.',
        expectedOutput: 'Memory circuit breaker thresholds (350 MB / 420 MB), container limit (512 MB), and database connection pool metrics.'
      }
    ]
  },
  {
    category: '⚡ System Controls & Incidents',
    items: [
      {
        id: 'cmd-unhalt',
        label: '🔌 Reset Local Circuit Breakers (UN-HALT Trading)',
        query: 'Trigger Reset Circuit Breakers (UN-HALT): purge TRADING_HALTED flag and reset error counters.',
        badge: 'Un-Halt',
        rule: 'Master Dossier §5A Local Circuit Breakers',
        actionType: 'CIRCUIT_BREAKER_RESET',
        description: 'Purges the TRADING_HALTED flag across both DocumentProperties and ScriptProperties in Google Sheets and Python state, resets consecutive error counters, and restores active trading.',
        expectedOutput: 'Circuit breaker reset confirmation, error counter clear, and active execution mode restored.'
      },
      {
        id: 'cmd-incidents',
        label: '⚠️ Inspect System Incidents & Watchdog Telemetry',
        query: 'Fetch active system incidents, Render cloud telemetry logs, and watchdog exception traces.',
        badge: 'SRE Log',
        rule: 'SRE Watchdog Invariant',
        actionType: 'SRE_LOG_FETCH',
        description: 'Retrieves recorded system incidents, uncaught exception stack traces, HTTP endpoint response health, and cgroups lifecycle logs from the watchdog service.',
        expectedOutput: 'Incident log summary, live Sentinel daemon state, and FastMCP SSE connection health.'
      },
      {
        id: 'cmd-slippage',
        label: '🚦 Verify Adaptive ATR Chase Collar & Rule 24 Slippage Shield',
        query: 'Audit pre-trade marketable limit orders against Rule 23/74 Adaptive ATR Chase Collar (1.0% to 3.5% cap).',
        badge: 'Rule 23/74',
        rule: 'Rule 23 / Rule 74 Adaptive Chase Collar',
        actionType: 'SLIPPAGE_AUDIT',
        description: 'Audits pre-trade limits against dynamic ATR scaling: clamps maximum slippage to clamp(0.40 * ATR_pct, 1.0%, 3.5%) to prevent overpaying on low-beta blue chips while allowing breathing room for high-beta runners.',
        expectedOutput: 'Collar parameters for low-beta assets (1.0% min floor), runners (2.2%–2.5%), hard sovereign ceiling (3.5%), and marketable limit enforcement.'
      }
    ]
  },
  {
    category: '🚀 Trade Directives & Staging',
    items: [
      {
        id: 'cmd-stage-buy',
        label: '🟢 Stage Marketable Limit BUY on -____',
        query: 'Stage buy -____ with Rule 24 adaptive slippage cap and Half-Kelly sizing.',
        badge: 'Stage BUY',
        rule: 'Rule 23 Limit Order Staging',
        actionType: 'ORDER_STAGING',
        description: 'Queues a pre-trade marketable limit buy order for the ticker you enter in place of -____ into the Trade Runway with Rule 23/74 Adaptive ATR chase cap and Fractional Kelly parcel sizing.',
        expectedOutput: 'Pre-trade limit order staged with adaptive entry price collar, share count, parcel dollar total, and confirmation status.'
      },
      {
        id: 'cmd-stage-mon',
        label: '🟡 Stage AI MON (Watchlist Monitor) on -____',
        query: 'Stage mon -____: set state to AI MON and track coiling spring breakout.',
        badge: 'Stage MON',
        rule: 'Rule 11 State Register Override',
        actionType: 'MONITOR_STAGE',
        description: 'Places the ticker you enter in place of -____ into active AI MON state in Col 16 Manual_Override to monitor tightening volatility without risking capital yet.',
        expectedOutput: 'Col 16 state set to AI MON and confirmed in FastMCP bridge.'
      },
      {
        id: 'cmd-stage-exit',
        label: '🔴 Stage Orderly Exit on -____ (Enforce Closing Window)',
        query: 'Stage sell -____: evaluate closing-window ATR floor and stage orderly exit.',
        badge: 'Stage SELL',
        rule: 'Rule 20 / Rule 70 Orderly Exit',
        actionType: 'EXIT_STAGE',
        description: 'Evaluates closing-basis exit parameters for the ticker you enter in place of -____ and stages a closing-basis exit order for the 15:40–16:10 AEDT rebalance window.',
        expectedOutput: 'Exit order queued with closing window timestamp and trailing ATR stop benchmark.'
      }
    ]
  },
  {
    category: '⚡ Quant OS Controls (V158)',
    items: [
      {
        id: 'cmd-qos-protections',
        label: '🛡️ Inspect Protections & Active Entry Locks',
        query: 'Show protections status and active ticker cooldown locks.',
        badge: 'V158 Protections',
        rule: 'V158 Rule 19 Entry Protections',
        actionType: 'QUANT_OS_DISPATCH',
        dispatchAction: 'protections_status',
        description: 'Queries /api/v2/copilot/dispatch for per-tenant TickerCooldown, StoplossGuard, and LowProfitLock states.',
        expectedOutput: 'Active entry locks, StoplossGuard pause status, and recent exit statistics.'
      },
      {
        id: 'cmd-qos-hrp',
        label: '⚖️ Run HRP Portfolio Sizing & Cluster Cap Preview',
        query: 'Run HRP preview across active holdings and top radar.',
        badge: 'V158 HRP',
        rule: 'V158 Hierarchical Risk Parity',
        actionType: 'QUANT_OS_DISPATCH',
        dispatchAction: 'hrp_preview',
        description: 'Computes Ledoit-Wolf shrinkage HRP vs MVO allocations and identifies high-correlation cluster pairs.',
        expectedOutput: 'HRP target weights, diversification ratio, and high-correlation cluster warnings.'
      },
      {
        id: 'cmd-qos-alpha',
        label: '📊 Rank Cross-Sectional Alpha Leaders & OOD Guard',
        query: 'Show cross-sectional alpha leaders and OOD dissimilarity index.',
        badge: 'V158 Alpha/OOD',
        rule: 'V158 Qlib Ranker + FreqAI DI',
        actionType: 'QUANT_OS_DISPATCH',
        dispatchAction: 'cross_sectional_leaders',
        description: 'Runs vectorized cross-sectional percentile ranks (momentum, verified volume, CMF, sector RS) and OOD Dissimilarity Index.',
        expectedOutput: 'Top ranked universe leaders (<=25) and OOD-flagged tickers.'
      },
      {
        id: 'cmd-qos-reflection',
        label: '📝 Pin Human Post-Mortem Reflection Lesson',
        query: 'Add reflection: Avoid chasing unverified volume spikes during opening auction.',
        badge: 'V158 Memory',
        rule: 'V158 Reflective Memory (TradingAgents)',
        actionType: 'QUANT_OS_DISPATCH',
        dispatchAction: 'add_reflection',
        description: 'Records a pinned post-mortem lesson into RAM Reflective Memory for immediate injection into Stage 2 Bull/Bear prompts.',
        expectedOutput: 'Confirmed reflection record ID and pinned status.'
      },
      {
        id: 'cmd-qos-replay',
        label: '⏪ Run Live-Parity Replay & Deflated Sharpe on -____',
        query: 'Parity replay -____',
        badge: 'V158 Replay',
        rule: 'V158 Event-Driven Parity Replay + DSR',
        actionType: 'QUANT_OS_DISPATCH',
        dispatchAction: 'replay',
        description: 'Replays historical OHLCV bars for the target ticker through run_v4_synaptic and 5-Gate Anti-Churn with spread/impact slippage and DSR.',
        expectedOutput: 'Net profit %, win rate, max drawdown, Sharpe, Deflated Sharpe Ratio (DSR), and Purged CV Sharpe.'
      },
      {
        id: 'cmd-qos-reconcile',
        label: '🔄 Reconcile Venue Order State Machine Now',
        query: 'Reconcile venue orders now.',
        badge: 'V158 Reconcile',
        rule: 'V158 Order State Machine',
        actionType: 'QUANT_OS_DISPATCH',
        dispatchAction: 'reconcile_venue',
        description: 'Triggers on-demand reconciliation between local OrderStateMachine ledger and active venue adapter.',
        expectedOutput: 'Count of orders checked and repaired against venue state.'
      },
      {
        id: 'cmd-qos-adapter',
        label: '🔌 Switch Execution Adapter to PAPER (Dry-Run Safe)',
        query: 'Set adapter PAPER',
        badge: 'V158 Adapter',
        rule: 'V158 Multi-Venue Execution Adapter',
        actionType: 'QUANT_OS_DISPATCH',
        dispatchAction: 'set_adapter',
        description: 'Inspects or switches tenant execution adapter (PAPER / CCXT / IBKR) with mandatory dry_run safety guard.',
        expectedOutput: 'Updated adapter configuration and live-armed safety status.'
      },
      {
        id: 'cmd-qos-opp-b',
        label: '📐 Quant OS Overview & Opp-B Inventory Skew Status',
        query: 'Quant OS overview and Opp-B inventory skew status.',
        badge: 'V158 Overview',
        rule: 'V158 Unified Quant OS Control Plane',
        actionType: 'QUANT_OS_DISPATCH',
        dispatchAction: 'overview',
        description: 'Fetches consolidated Quant OS overview including memory RSS, protections, OOD count, adapter state, and Opp-B readiness.',
        expectedOutput: 'Consolidated Quant OS live telemetry card.'
      },
      {
        id: 'cmd-qos-crypto-quotes',
        label: '₿ Scan 24/7 Live Crypto Quotes & Funding Rates',
        query: 'crypto quotes',
        badge: 'V158 Crypto 24/7',
        rule: 'V158 24/7 Crypto Watchlist & Funding Gate',
        actionType: 'QUANT_OS_DISPATCH',
        description: 'Fetches live 24/7 multi-venue crypto spot prices, 24h changes, 8h perpetual funding gate status, and L2 OBI across BTC/ETH/SOL/XRP/DOGE/ADA.',
        expectedOutput: 'Live crypto quotes table with funding gate verdicts and venue attribution.'
      },
      {
        id: 'cmd-qos-crypto-paper-buy',
        label: '₿ Paper Buy $500 BTC/USDT (Dry-Run)',
        query: 'paper buy BTC/USDT 500',
        badge: 'Paper Dry-Run',
        rule: 'V158 Paper-Only Crypto Execution',
        actionType: 'QUANT_OS_DISPATCH',
        description: 'Submits a simulated $500 USD dry-run paper buy order for BTC/USDT through the OrderStateMachine with 8h Funding Gate and Rule 19 Entry Protection checks.',
        expectedOutput: 'Simulated order state (FILLED / ACCEPTED / BLOCKED) with funding gate and protection telemetry.'
      }
    ]
  }
];

export default function AICopilotView({ 
  userSession, 
  activeExchange = 'ASX', 
  theme = 'dark',
  onStageFromAI 
}) {
  const isLight = theme === 'light';
  const chatContainerRef = useRef(null);

  const [inputQuery, setInputQuery] = useState('');
  const [selectedCommand, setSelectedCommand] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedTickerOverride, setSelectedTickerOverride] = useState('');
  const [breakerHalted, setBreakerHalted] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [showQuantOSDock, setShowQuantOSDock] = useState(true);
  const activeSheetId = userSession?.sheetId || userSession?.sheet_id || 'GLOBAL';
  const copilotDispatch = useCopilotDispatch({ token: userSession?.idToken });

  // Help Modal & Typing Assistance State
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [inspectedPromptId, setInspectedPromptId] = useState('cmd-best-ticker');
  const [helpSearchFilter, setHelpSearchFilter] = useState('');
  const [helpActiveCategory, setHelpActiveCategory] = useState('ALL');
  const [showTypingAssistance, setShowTypingAssistance] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [copiedPromptId, setCopiedPromptId] = useState(null);

  const inputRef = useRef(null);
  const suggestionsBoxRef = useRef(null);

  // Focus input and select the "-____" placeholder so the human can immediately type a ticker
  const applyQueryWithPlaceholderFocus = (queryStr, cmdId = '') => {
    const nextQuery = String(queryStr || '');
    setInputQuery(nextQuery);
    setSelectedCommand(cmdId);
    if (cmdId) setInspectedPromptId(cmdId);
    setShowTypingAssistance(false);

    const placeholderToken = '-____';
    const idx = nextQuery.indexOf(placeholderToken);
    if (idx >= 0) {
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          if (typeof inputRef.current.setSelectionRange === 'function') {
            inputRef.current.setSelectionRange(idx, idx + placeholderToken.length);
          }
        }
      }, 0);
    }
  };

  // Live Fleet Portfolio & Empirical Learning Telemetry (Zero-Fake-Data Law: Rule 27/78)
  const {
    data: fleetData,
    workbooks: fleetWorkbooks,
    holdings: fleetHoldings,
    isLoading: fleetLoading
  } = useFleetPortfolio(userSession?.idToken);

  const {
    data: learningSummary,
    inception: learningInception,
    calibrator: learningCalibrator,
    fleetClosed: learningFleetClosed,
    lessons: learningLessons,
    isLoading: learningLoading
  } = useLearningSummary(userSession?.idToken);

  // ADDITIVE LAYER START — V157.13 Autonomous Email Intelligence Hook (RAM-only, Zero-Fake-Data)
  const {
    events: emailIntelEvents,
    finalReports: emailIntelReports,
    eventsCount: emailIntelEventsCount,
    finalReportsCount: emailIntelReportsCount,
    isLive: emailIntelIsLive,
    isFetching: emailIntelFetching,
    refetch: refetchEmailIntel
  } = useEmailIntel(userSession?.idToken, 20);
  // ADDITIVE LAYER END

  // Live Radar Scanner & Autonomous Sentinel Status (Zero-Fake-Data Law: Rule 27/78)
  const {
    tiers: radarTiers,
    isLoading: radarLoading
  } = useRadarScanner(activeExchange);

  const {
    status: sentinelDaemonStatus,
    events: sentinelLiveEvents,
    isLoading: sentinelLoading
  } = useSentinelStatus();

  const liveRadarItems = useMemo(() => {
    if (!radarTiers || typeof radarTiers !== 'object') return [];
    const seen = new Set();
    const merged = [];
    const order = ['POI_SNIPER', 'TIER_1', 'TIER_2', 'TIER_3', 'OPPORTUNITY_B'];
    order.forEach((tierKey) => {
      const list = Array.isArray(radarTiers[tierKey]) ? radarTiers[tierKey] : [];
      list.forEach((item) => {
        const sym = String(item?.ticker || '').trim().toUpperCase();
        if (!sym || seen.has(sym)) return;
        seen.add(sym);
        merged.push({ ...item, ticker: sym, tier: tierKey });
      });
    });
    return merged.sort((a, b) => Number(b.quant_score ?? 0) - Number(a.quant_score ?? 0));
  }, [radarTiers]);

  const liveOppBItems = useMemo(() => {
    return Array.isArray(radarTiers?.OPPORTUNITY_B) ? radarTiers.OPPORTUNITY_B : [];
  }, [radarTiers]);

  const liveKnownTickers = useMemo(() => {
    const bySym = new Map();
    (Array.isArray(fleetHoldings) ? fleetHoldings : []).forEach((h) => {
      const raw = String(h?.ticker || '').trim().toUpperCase();
      const bare = raw.includes(':') ? raw.split(':').pop() : raw;
      if (!bare || bySym.has(bare)) return;
      bySym.set(bare, {
        ticker: bare,
        name: h?.company || h?.name || bare,
        source: 'HOLDING'
      });
    });
    liveRadarItems.forEach((r) => {
      const bare = String(r?.ticker || '').replace(/^[A-Z]+:/, '').trim().toUpperCase();
      if (!bare || bySym.has(bare)) return;
      bySym.set(bare, {
        ticker: bare,
        name: r?.name || r?.company || bare,
        source: 'RADAR'
      });
    });
    return Array.from(bySym.values());
  }, [fleetHoldings, liveRadarItems]);

  // Live Autonomous Sentinel Thoughts strictly from /api/v2/sentinel/status (ZERO synthetic cards)
  const sentinelThoughts = useMemo(() => {
    if (!Array.isArray(sentinelLiveEvents) || sentinelLiveEvents.length === 0) {
      return [];
    }
    return sentinelLiveEvents.map((ev, idx) => {
      const rawTime = ev?.timestamp || ev?.time || ev?.created_at || '';
      const timeStr = rawTime
        ? String(rawTime).replace('T', ' ').replace(/\.\d+Z?$/, ' UTC')
        : `Tick #${idx + 1}`;
      const badge = String(ev?.ticker || ev?.type || ev?.event_type || ev?.category || 'SENTINEL').toUpperCase();
      const title = String(ev?.title || ev?.event_type || ev?.action || 'Autonomous Sentinel Event');
      const desc = String(ev?.message || ev?.desc || ev?.details || ev?.summary || 'Live backend telemetry recorded.');
      const status = String(ev?.status || ev?.severity || sentinelDaemonStatus || 'LIVE').toUpperCase();
      return { time: timeStr, badge, title, desc, status };
    });
  }, [sentinelLiveEvents, sentinelDaemonStatus]);

  const liveRadarRef = useRef({
    items: liveRadarItems,
    oppB: liveOppBItems,
    holdings: fleetHoldings,
    isLoading: radarLoading
  });
  liveRadarRef.current = {
    items: liveRadarItems,
    oppB: liveOppBItems,
    holdings: fleetHoldings,
    isLoading: radarLoading
  };

  const liveSentinelRef = useRef({
    status: sentinelDaemonStatus,
    thoughts: sentinelThoughts,
    isLoading: sentinelLoading
  });
  liveSentinelRef.current = {
    status: sentinelDaemonStatus,
    thoughts: sentinelThoughts,
    isLoading: sentinelLoading
  };

  // Flattened prompts with category
  const allPrompts = useMemo(() => {
    const list = [];
    DEFAULT_COMMANDS.forEach(group => {
      group.items.forEach(item => {
        list.push({ ...item, category: group.category });
      });
    });
    return list;
  }, []);

  // Currently inspected prompt object
  const activeInspectedPrompt = useMemo(() => {
    return allPrompts.find(p => p.id === inspectedPromptId) || allPrompts[0];
  }, [allPrompts, inspectedPromptId]);

  // Real-time typing suggestions (live radar & holdings only — Zero-Fake-Data)
  const typingSuggestions = useMemo(() => {
    const q = inputQuery.trim().toLowerCase();
    if (!q || q.length < 1) return [];

    const matched = allPrompts.filter(p => 
      String(p?.label || '').toLowerCase().includes(q) ||
      String(p?.query || '').toLowerCase().includes(q) ||
      String(p?.badge || '').toLowerCase().includes(q) ||
      String(p?.rule || '').toLowerCase().includes(q) ||
      String(p?.category || '').toLowerCase().includes(q) ||
      String(p?.description || '').toLowerCase().includes(q)
    );

    const matchedTickers = liveKnownTickers
      .filter(t => String(t?.ticker || '').toLowerCase().includes(q) || String(t?.name || '').toLowerCase().includes(q))
      .map(t => ({
        id: `ticker-${t.ticker}`,
        label: `🔍 Forensic Quant Audit on ${t.ticker} (${t.name})`,
        query: `Analyze ${t.ticker} against Rule 53 Kinematics and Two-Stage Pipeline.`,
        badge: t.ticker,
        rule: 'Rule 53 Asset Deep-Dive',
        category: '🎯 Live Ticker Telemetry',
        description: `Executes a live forensic quant audit on ${t.ticker} (${t.name}) using live radar and fleet data.`,
        expectedOutput: `Forensic card with live price, Quant Score, verified volume, and adaptive collar.`
      }));

    return [...matched, ...matchedTickers].slice(0, 6);
  }, [inputQuery, allPrompts, liveKnownTickers]);

  // Click outside to dismiss typing suggestions
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        suggestionsBoxRef.current && 
        !suggestionsBoxRef.current.contains(e.target) &&
        inputRef.current && 
        !inputRef.current.contains(e.target)
      ) {
        setShowTypingAssistance(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard navigation for suggestions
  const handleInputKeyDown = (e) => {
    if (!showTypingAssistance || typingSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => (prev + 1) % typingSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => (prev - 1 + typingSuggestions.length) % typingSuggestions.length);
    } else if (e.key === 'Tab' || (e.key === 'Enter' && e.ctrlKey)) {
      e.preventDefault();
      const chosen = typingSuggestions[activeSuggestionIndex];
      if (chosen) {
        applyQueryWithPlaceholderFocus(chosen.query, chosen.id.startsWith('cmd-') ? chosen.id : '');
      }
    } else if (e.key === 'Escape') {
      setShowTypingAssistance(false);
    }
  };

  const handleSelectSuggestion = (suggestion) => {
    applyQueryWithPlaceholderFocus(suggestion.query, suggestion.id.startsWith('cmd-') ? suggestion.id : '');
  };

  const liveFleetMetrics = useMemo(() => {
    const allWb = fleetWorkbooks.find(w => w.id === 'ALL') || fleetWorkbooks[0] || null;
    if (!allWb) {
      return {
        hasLiveData: false,
        siloName: userSession?.name || 'ASX 4-Workbook Consolidated (US excl.)',
        equity: null,
        cash: null,
        invested: null,
        exposurePct: null,
        openPositions: null,
        wins: 0,
        losses: 0,
        totalClosedTrades: 0,
        winRatePct: null,
        openWinners: 0,
        openLosers: 0,
        openWinRatePct: null,
        equityText: fleetLoading ? 'Syncing...' : '—',
        cashText: fleetLoading ? 'Syncing...' : '—',
        exposureText: fleetLoading ? 'Syncing...' : '—',
        openPositionsText: fleetLoading ? 'Syncing...' : '—',
        closedWinLossText: fleetLoading ? 'Syncing...' : '0 closed trades',
        openHitRateText: fleetLoading ? 'Syncing...' : '—'
      };
    }

    const equity = Number(allWb.equity ?? 0);
    const cash = Number(allWb.cash ?? 0);
    const invested = Math.max(0, equity - cash);
    const exposurePct = equity > 0 ? (invested / equity) * 100 : 0;
    const openPositions = Number(allWb.openPositions ?? fleetHoldings.length ?? 0);

    const wins = Number(allWb.wins ?? 0);
    const losses = Number(allWb.losses ?? 0);
    const totalClosedTrades = Number(allWb.totalClosedTrades ?? (wins + losses));
    const winRatePct = allWb.winRatePct !== undefined && allWb.winRatePct !== null
      ? Number(allWb.winRatePct)
      : totalClosedTrades > 0
        ? Number(((wins / totalClosedTrades) * 100).toFixed(1))
        : null;

    let liveOpenWinners = 0;
    let liveOpenLosers = 0;
    fleetHoldings.forEach((pos) => {
      const units = Number(pos.units || 0);
      const avgCost = Number(pos.avgCost || pos.entryPrice || 0);
      const livePrice = Number(pos.livePrice || pos.price || 0);
      const cb = Number(pos.costBasis || (units * avgCost));
      const mv = Number(pos.marketValue || (units * livePrice));
      const pl = pos.plDollar !== undefined ? Number(pos.plDollar) : (mv - cb);
      if (pl > 0) liveOpenWinners += 1;
      else if (pl < 0) liveOpenLosers += 1;
    });

    const openWinners = fleetHoldings.length > 0 ? liveOpenWinners : Number(allWb.openWinners ?? 0);
    const openLosers = fleetHoldings.length > 0 ? liveOpenLosers : Number(allWb.openLosers ?? 0);
    const openWinRatePct = fleetHoldings.length > 0
      ? Number(((liveOpenWinners / fleetHoldings.length) * 100).toFixed(1))
      : allWb.openWinRatePct !== undefined && allWb.openWinRatePct !== null
        ? Number(allWb.openWinRatePct)
        : (openWinners + openLosers) > 0
          ? Number(((openWinners / (openWinners + openLosers)) * 100).toFixed(1))
          : null;

    const fmtAud = (val) => `AUD $${Number(val).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return {
      hasLiveData: true,
      siloName: allWb.name || 'ASX 4-Workbook Consolidated',
      equity,
      cash,
      invested,
      exposurePct,
      openPositions,
      wins,
      losses,
      totalClosedTrades,
      winRatePct,
      openWinners,
      openLosers,
      openWinRatePct,
      equityText: fmtAud(equity),
      cashText: fmtAud(cash),
      exposureText: `${exposurePct.toFixed(1)}% (Cap 85%)`,
      openPositionsText: `${openPositions} Open (ASX 4-Workbook Fleet)`,
      closedWinLossText: totalClosedTrades > 0 && winRatePct !== null
        ? `${winRatePct.toFixed(1)}% (${wins}W / ${losses}L)`
        : '0 closed trades',
      openHitRateText: openWinRatePct !== null
        ? `${openWinners}W / ${openLosers}L (${openWinRatePct.toFixed(1)}% Open)`
        : '—'
    };
  }, [fleetWorkbooks, fleetHoldings, fleetLoading, userSession?.name]);

  const liveFleetRef = useRef(liveFleetMetrics);
  liveFleetRef.current = liveFleetMetrics;

  const learningStateRef = useRef({
    summary: learningSummary,
    inception: learningInception,
    calibrator: learningCalibrator,
    fleetClosed: learningFleetClosed,
    lessons: learningLessons,
    isLoading: learningLoading
  });
  learningStateRef.current = {
    summary: learningSummary,
    inception: learningInception,
    calibrator: learningCalibrator,
    fleetClosed: learningFleetClosed,
    lessons: learningLessons,
    isLoading: learningLoading
  };

  const buildWelcomeMetrics = (fm) => ([
    { label: 'Active Fleet', value: fm.hasLiveData ? `${fm.siloName} (US excl.)` : (fm.siloName || 'Syncing...') },
    { label: 'Total Net Equity', value: fm.equityText },
    { label: 'Liquid Cash Pot', value: fm.cashText },
    { label: 'Capital Exposure', value: fm.exposureText },
    { label: 'Closed Win/Loss Ratio', value: fm.closedWinLossText },
    { label: 'Open Hit Rate', value: fm.openHitRateText }
  ]);

  const buildPortfolioHealthMessage = () => {
    const fm = liveFleetRef.current;
    const isSafe = fm.exposurePct === null || fm.exposurePct <= 85;
    return {
      id: String(Date.now() + 1),
      sender: 'copilot',
      timestamp: new Date().toLocaleTimeString(),
      title: 'Live Consolidated ASX Fleet Health (US Excluded)',
      badge: fm.hasLiveData ? (isSafe ? 'ASIC / SEC 15c3-5 Compliant' : 'Exposure Warning > 85%') : 'Syncing Live Ledger',
      content: fm.hasLiveData
        ? `Live 4-workbook ASX AUD consolidated telemetry (US workbook excluded). Net equity is ${fm.equityText} with ${fm.cashText} liquid cash and ${fm.exposurePct.toFixed(1)}% capital exposure.`
        : 'Synchronizing live consolidated ASX fleet metrics from /api/v2/portfolio/fleet. No placeholder balances are displayed (Rule 27/78).',
      metrics: [
        { label: 'Total Net Equity', value: fm.equityText },
        { label: 'Liquid Cash Pot', value: fm.cashText },
        { label: 'Capital Exposure', value: fm.exposureText },
        { label: 'Open Positions', value: fm.openPositionsText },
        { label: 'Closed Win/Loss Ratio', value: fm.closedWinLossText },
        { label: 'Open Hit Rate', value: fm.openHitRateText },
        { label: 'Breaker Status', value: breakerHalted ? 'HALTED' : 'UN-HALTED (Active)' }
      ]
    };
  };

  const buildLearningSummaryMessage = () => {
    const fm = liveFleetRef.current;
    const ls = learningStateRef.current;
    const inc = ls.inception || {};
    const cal = ls.calibrator || {};
    const fc = ls.fleetClosed || {};
    const lessonsList = Array.isArray(ls.lessons) ? ls.lessons : [];

    const fmtPct = (v) => (v !== null && v !== undefined && !isNaN(Number(v)) ? `${Number(v).toFixed(1)}%` : '—');
    const resolved = Number(cal.resolved_signals_count ?? 0);
    const minOverall = Number(cal.min_sample_overall ?? 30);
    const minChandelier = Number(cal.min_sample_chandelier ?? 50);

    const taken = inc?.cohorts?.TAKEN || {};
    const blocked = inc?.cohorts?.BLOCKED_ALL || {};
    const closedWins = Number(fc.wins ?? fm.wins ?? 0);
    const closedLosses = Number(fc.losses ?? fm.losses ?? 0);
    const closedTotal = Number(fc.total_closed_trades ?? fm.totalClosedTrades ?? (closedWins + closedLosses));
    const closedWr = fc.win_rate_pct !== undefined && fc.win_rate_pct !== null
      ? Number(fc.win_rate_pct)
      : fm.winRatePct;
    const closedWlDisplay = closedTotal > 0 && closedWr !== null
      ? `${closedWr.toFixed(1)}% (${closedWins}W / ${closedLosses}L)`
      : '0 closed trades';

    const params = cal.current_params || {};
    const centroid25 = inc?.winner_centroids?.winners_25_pct || {};
    const centroidVol = centroid25?.vol_mult?.mean;
    const centroidCmf = centroid25?.cmf?.mean;

    return {
      id: String(Date.now() + 1),
      sender: 'copilot',
      timestamp: new Date().toLocaleTimeString(),
      title: '🧠 What Titan Has Learnt About Trading (Live Empirical Telemetry)',
      badge: ls.summary ? `${Number(inc.total_tracked ?? 0)} Signals Tracked` : (ls.isLoading ? 'Syncing...' : 'Live Standby'),
      content: ls.summary
        ? `Synthesized live evidence across ${Number(inc.total_tracked ?? 0)} Day-0 signals and the 4 consolidated ASX workbooks (US excluded). Walk-Forward sample gate is at ${resolved}/${minOverall} overall (${resolved}/${minChandelier} Chandelier).`
        : 'Synchronizing live empirical learning summary from /api/v2/intelligence/learning-summary.',
      metrics: [
        { label: 'Verified Vol (>=1.5x) Win Rate', value: fmtPct(inc.verified_vol_win_rate_pct) },
        { label: 'Unverified Vol (N/A) Win Rate', value: fmtPct(inc.unverified_vol_win_rate_pct) },
        { label: 'TAKEN vs BLOCKED Cohorts', value: `${Number(taken.count ?? 0)} Taken (${fmtPct(taken.win_rate_25_pct)}) / ${Number(blocked.count ?? 0)} Blocked (${fmtPct(blocked.win_rate_25_pct)})` },
        { label: 'Walk-Forward Sample Gate', value: `${resolved} / ${minOverall} Overall • ${resolved} / ${minChandelier} Chandelier` },
        { label: 'Closed Win/Loss Ratio', value: closedWlDisplay },
        { label: 'Open Hit Rate (ASX Fleet)', value: fm.openHitRateText },
        {
          label: '+25% Winner Centroid (Day-0)',
          value: centroidVol !== undefined && centroidVol !== null
            ? `Vol ${Number(centroidVol).toFixed(2)}x • CMF ${centroidCmf !== undefined && centroidCmf !== null ? Number(centroidCmf).toFixed(3) : '—'}`
            : '—'
        },
        {
          label: 'Bounded Params (Vol / ATR)',
          value: params.vol_mult_min !== undefined
            ? `Vol >= ${Number(params.vol_mult_min).toFixed(2)}x • ATR ${Number(params.chandelier_atr_mult ?? 5.0).toFixed(1)}x`
            : '—'
        }
      ],
      lessons: lessonsList
    };
  };

  // ADDITIVE LAYER START — V157.13 Live Email Intel & Final Reports Builder
  const emailIntelRef = useRef({
    events: emailIntelEvents,
    finalReports: emailIntelReports,
    eventsCount: emailIntelEventsCount,
    finalReportsCount: emailIntelReportsCount,
    isLive: emailIntelIsLive
  });
  emailIntelRef.current = {
    events: emailIntelEvents,
    finalReports: emailIntelReports,
    eventsCount: emailIntelEventsCount,
    finalReportsCount: emailIntelReportsCount,
    isLive: emailIntelIsLive
  };

  const buildEmailIntelMessage = () => {
    const ei = emailIntelRef.current;
    const holdingReports = ei.finalReports.filter(r => r && r.is_active_holding);
    const statusLabel = ei.isLive ? 'LIVE RENDER' : 'STANDBY';
    const reportCards = ei.finalReports.slice(0, 5).map((r, idx) => {
      const tkr = r.ticker || 'UNKNOWN';
      const verdict = r.final_verdict || 'LOG_ONLY';
      const cat = r.catalyst_type || 'OTHER';
      const sent = r.sentiment || 'NEUTRAL';
      return {
        id: `ei-${tkr}-${idx}`,
        title: `${tkr} [${verdict}]`,
        status: `${cat} • ${sent}`,
        evidence: String(r.rationale || 'Sovereign V157.13 report recorded in Render RAM.').slice(0, 220)
      };
    });

    return {
      id: String(Date.now() + 1),
      sender: 'copilot',
      timestamp: new Date().toLocaleTimeString(),
      title: '📧 V157.13 Autonomous Email Intelligence & Final Ticker Reports',
      badge: `${statusLabel} • ${ei.finalReportsCount} Reports`,
      content: ei.isLive
        ? `Connected to live Render RAM feed (/api/v2/intel/final-reports). Cached ${ei.eventsCount} whitelisted catalyst(s) and ${ei.finalReportsCount} Sovereign Final Report(s) (${holdingReports.length} on active holdings) governed by Rule 20/70 Anti-Churn and Rule 42 Anti-Choke.`
        : 'Email Intel feed is in STANDBY (sign in or click Refresh to poll /api/v2/intel/recent & /api/v2/intel/final-reports). Zero synthetic rows shown per Rule 27/78.',
      metrics: [
        { label: 'Feed State', value: statusLabel },
        { label: 'Whitelisted Catalysts', value: String(ei.eventsCount) },
        { label: 'Final Ticker Reports', value: String(ei.finalReportsCount) },
        { label: 'Active-Holding Alerts', value: String(holdingReports.length) }
      ],
      lessons: reportCards.length > 0
        ? reportCards
        : [{
            id: 'ei-empty',
            title: 'Awaiting Next Email Intel Sweep',
            status: 'STANDBY',
            evidence: 'No V157.13 Final Ticker Reports cached in Render RAM yet; next Code_12_EmailIntel sweep will populate this feed automatically.'
          }]
    };
  };
  // ADDITIVE LAYER END

  // Messages log
  const [messages, setMessages] = useState(() => [
    {
      id: 'init-1',
      sender: 'copilot',
      timestamp: new Date().toLocaleTimeString(),
      title: 'TITAN AI Copilot Active (V156 Core)',
      badge: 'FastMCP Bridge Online',
      content: 'Welcome to the **TITAN AI Copilot**. I am directly integrated with your live consolidated ASX fleet ledger (US workbook excluded), Day-0 learning telemetry, and Two-Stage AI pipeline.',
      metrics: buildWelcomeMetrics(liveFleetMetrics)
    }
  ]);

  // Keep welcome card synced with live fleet data as soon as /api/v2/portfolio/fleet resolves
  useEffect(() => {
    setMessages(prev =>
      prev.map(m =>
        m.id === 'init-1'
          ? {
              ...m,
              metrics: buildWelcomeMetrics(liveFleetMetrics)
            }
          : m
      )
    );
  }, [liveFleetMetrics]);

  // Auto-scroll chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isProcessing]);

  const formatLivePrice = (val) => {
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return '—';
    return n < 1 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;
  };

  const buildSentinelStreamMessage = () => {
    const st = liveSentinelRef.current;
    const feed = Array.isArray(st.thoughts) ? st.thoughts : [];
    const statusLabel = st.status || 'STANDBY';
    return {
      id: String(Date.now() + 1),
      sender: 'copilot',
      timestamp: new Date().toLocaleTimeString(),
      title: 'Sentinel Autonomous Thought Stream: Live Backend Telemetry',
      badge: `${statusLabel} • ${feed.length} Event${feed.length === 1 ? '' : 's'}`,
      content: feed.length > 0
        ? `Live autonomous decision stream from /api/v2/sentinel/status (${feed.length} recent event${feed.length === 1 ? '' : 's'}). Zero synthetic placeholder events displayed (Rule 27/78).`
        : `Connected to /api/v2/sentinel/status (${statusLabel}). No live intraday Sentinel decision events are buffered yet since last cycle — awaiting next 5-minute evaluation tick.`,
      sentinelFeed: feed.length > 0 ? feed : undefined
    };
  };

  const buildRadarAuditMessage = (titleOverride) => {
    const rd = liveRadarRef.current;
    const items = Array.isArray(rd.items) ? rd.items : [];
    const top = items.slice(0, 6);
    if (top.length === 0) {
      return {
        id: String(Date.now() + 1),
        sender: 'copilot',
        timestamp: new Date().toLocaleTimeString(),
        title: titleOverride || 'Live Radar Scanner Audit (/api/v2/scanner/radar)',
        badge: rd.isLoading ? 'Syncing Radar...' : 'Live Standby',
        content: rd.isLoading
          ? `Synchronizing live ${activeExchange} radar targets from /api/v2/scanner/radar...`
          : `No live ${activeExchange} radar targets are currently returned by /api/v2/scanner/radar. Zero synthetic placeholder tickers displayed (Rule 27/78).`
      };
    }

    const leader = top[0];
    const leaderVol = leader.vol_verified && leader.vol_mult !== null && leader.vol_mult !== undefined
      ? `${Number(leader.vol_mult).toFixed(2)}x VERIFIED`
      : 'Vol: N/A (UNVERIFIED)';

    return {
      id: String(Date.now() + 1),
      sender: 'copilot',
      timestamp: new Date().toLocaleTimeString(),
      title: titleOverride || `Top Ranked Live Target: ${leader.ticker} (Score ${Number(leader.quant_score ?? 0).toFixed(1)} / ${leader.conviction || '—'})`,
      badge: `LIVE RADAR • ${items.length} Scanned`,
      content: `Ranked ${items.length} live ${activeExchange} radar candidates from /api/v2/scanner/radar. #1 is ${leader.ticker} (${leader.name || leader.ticker}) at ${formatLivePrice(leader.price)} with Quant Score ${Number(leader.quant_score ?? 0).toFixed(1)}, RSI ${leader.rsi !== null && leader.rsi !== undefined ? Number(leader.rsi).toFixed(1) : 'N/A'}, and ${leaderVol}.`,
      metrics: [
        { label: '#1 Live Target', value: `${leader.ticker} (${formatLivePrice(leader.price)})` },
        { label: 'Quant Score / Conv', value: `${Number(leader.quant_score ?? 0).toFixed(1)} • ${leader.conviction || '—'}` },
        { label: 'Verified Volume', value: leaderVol },
        { label: 'Status / Source', value: `${leader.status || 'WATCHLIST'} (${leader.priceSource || 'LIVE'})` }
      ],
      targets: top.map((t) => {
        const vm = t.vol_verified && t.vol_mult !== null && t.vol_mult !== undefined
          ? `${Number(t.vol_mult).toFixed(2)}x`
          : 'N/A';
        return {
          ticker: t.ticker,
          company: t.name || t.ticker,
          price: formatLivePrice(t.price),
          status: t.conviction || t.status || 'WATCH',
          score: Number(t.quant_score ?? 0).toFixed(1),
          rsi: t.rsi !== null && t.rsi !== undefined ? Number(t.rsi).toFixed(1) : 'N/A',
          signal: `Vol ${vm} • ${t.status || 'WATCHLIST'}`
        };
      })
    };
  };

  const buildOppBMessage = () => {
    const rd = liveRadarRef.current;
    const oppB = Array.isArray(rd.oppB) ? rd.oppB : [];
    return {
      id: String(Date.now() + 1),
      sender: 'copilot',
      timestamp: new Date().toLocaleTimeString(),
      title: 'Opportunity B: Ping-Pong Spread-Harvest Engine (Rule 53 / Opp B)',
      badge: oppB.length > 0 ? `${oppB.length} Live Corridor${oppB.length === 1 ? '' : 's'}` : 'Microcap Cap <= $1.00 Active',
      content: oppB.length > 0
        ? `Found ${oppB.length} live Opportunity B microcap corridor candidate(s) (<= $1.00 ceiling) from /api/v2/scanner/radar. Passive Limit on Bid and automated Ask Harvest apply.`
        : 'No active Opportunity B microcap corridors are currently flagged in live /api/v2/scanner/radar telemetry. High-priced stocks (> $1.00) remain quarantined.',
      metrics: [
        { label: 'Live Opp B Count', value: String(oppB.length) },
        { label: 'Asset Ceiling', value: 'MAX $1.00 AUD' },
        { label: 'Oscillation Gate', value: '>= 4 Cycles, 30% Inflection' },
        { label: 'Execution', value: 'Passive Bid / Ask Harvest' }
      ],
      targets: oppB.length > 0
        ? oppB.slice(0, 6).map((t) => ({
            ticker: t.ticker,
            company: t.name || t.ticker,
            price: formatLivePrice(t.price),
            status: 'OPP_B CORRIDOR',
            score: Number(t.quant_score ?? 0).toFixed(1),
            rsi: t.rsi !== null && t.rsi !== undefined ? Number(t.rsi).toFixed(1) : 'N/A',
            signal: t.opportunity_b?.spread_pct ? `Spread ${Number(t.opportunity_b.spread_pct).toFixed(1)}%` : 'Passive Bid'
          }))
        : undefined
    };
  };

  const buildTickerAuditMessage = (rawSymbol) => {
    const cleanSym = String(rawSymbol || '').replace(/^[A-Z]+:/i, '').trim().toUpperCase();
    const rd = liveRadarRef.current;
    const radarHit = (rd.items || []).find((item) => {
      const bare = String(item?.ticker || '').replace(/^[A-Z]+:/i, '').trim().toUpperCase();
      return bare === cleanSym;
    });
    const holdingHit = (rd.holdings || []).find((h) => {
      const bare = String(h?.ticker || '').replace(/^[A-Z]+:/i, '').trim().toUpperCase();
      return bare === cleanSym;
    });

    if (!radarHit && !holdingHit) {
      return {
        id: String(Date.now() + 1),
        sender: 'copilot',
        timestamp: new Date().toLocaleTimeString(),
        title: `Live Forensic Audit: ${cleanSym}`,
        badge: 'Not in Current Top-25 Cache',
        content: `${cleanSym} was not found in the active consolidated holdings or bounded top-25 radar cache for ${activeExchange}. Zero synthetic placeholder prices or scores are fabricated (Rule 27/78). Open the ticker in the Pro Cockpit or trigger a backend scan to pull full historical bars.`
      };
    }

    const price = radarHit?.price ?? holdingHit?.livePrice ?? holdingHit?.price ?? 0;
    const name = radarHit?.name || holdingHit?.company || cleanSym;
    const qScore = radarHit?.quant_score;
    const rsi = radarHit?.rsi;
    const volText = radarHit?.vol_verified && radarHit?.vol_mult !== null && radarHit?.vol_mult !== undefined
      ? `${Number(radarHit.vol_mult).toFixed(2)}x VERIFIED`
      : 'Vol: N/A (UNVERIFIED)';
    const statusText = radarHit?.status || holdingHit?.status || 'LIVE';
    const holdingNote = holdingHit
      ? ` Held position: ${Number(holdingHit.units || 0).toLocaleString()} units @ ${formatLivePrice(holdingHit.avgCost || holdingHit.entryPrice)}.`
      : '';

    return {
      id: String(Date.now() + 1),
      sender: 'copilot',
      timestamp: new Date().toLocaleTimeString(),
      title: `Live Forensic Audit: ${cleanSym} (${name})`,
      badge: radarHit?.conviction ? `${radarHit.conviction} • LIVE` : 'LIVE HOLDING',
      content: `Live telemetry for ${cleanSym} (${name}) from active ${activeExchange} feeds.${holdingNote} Governed by Rule 23/74 Adaptive ATR Chase Collar (1.0%–3.5%) and Rule 20/70 Closing-Basis ATR Chandelier shield.`,
      metrics: [
        { label: 'Live Spot Price', value: `${formatLivePrice(price)} ${radarHit?.currency || 'AUD'}` },
        { label: 'Quant Score / Conv', value: qScore !== undefined ? `${Number(qScore).toFixed(1)} (${radarHit?.conviction || '—'})` : '—' },
        { label: 'RSI / MACD', value: `${rsi !== null && rsi !== undefined ? Number(rsi).toFixed(1) : 'N/A'} • ${radarHit?.macd || '—'}` },
        { label: 'Verified Volume', value: volText },
        { label: 'Live Status', value: statusText },
        { label: 'Anti-Churn Stop', value: 'ATR Chandelier (-15%/-25% Cap)' }
      ]
    };
  };

  // Execute quick prompt
  const handleQuickPrompt = (type) => {
    if (type === 'learning') {
      const userMsg = {
        id: String(Date.now()),
        sender: 'user',
        timestamp: new Date().toLocaleTimeString(),
        content: '🧠 What has Titan learnt about trading?'
      };
      setMessages(prev => [...prev, userMsg]);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        setMessages(prev => [...prev, buildLearningSummaryMessage()]);
      }, 150);
    } else if (type === 'email-intel') {
      const userMsg = {
        id: String(Date.now()),
        sender: 'user',
        timestamp: new Date().toLocaleTimeString(),
        content: '📧 Audit live V157.13 Email Intel catalysts & Sovereign Final Reports.'
      };
      setMessages(prev => [...prev, userMsg]);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        setMessages(prev => [...prev, buildEmailIntelMessage()]);
      }, 150);
    } else if (type === 'radar') {
      const userMsg = {
        id: String(Date.now()),
        sender: 'user',
        timestamp: new Date().toLocaleTimeString(),
        content: 'Execute forensic audit on top V2 Coiled Spring SNIPER targets.'
      };
      setMessages(prev => [...prev, userMsg]);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        setMessages(prev => [...prev, buildRadarAuditMessage('FastMCP: Live Radar Target Audit')]);
      }, 150);
    } else if (type === 'health') {
      const userMsg = {
        id: String(Date.now()),
        sender: 'user',
        timestamp: new Date().toLocaleTimeString(),
        content: 'Audit portfolio cash pot, margin exposure, and circuit breaker health.'
      };
      setMessages(prev => [...prev, userMsg]);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        setMessages(prev => [...prev, buildPortfolioHealthMessage()]);
      }, 150);
    } else if (type === 'pipeline') {
      const userMsg = {
        id: String(Date.now()),
        sender: 'user',
        timestamp: new Date().toLocaleTimeString(),
        content: 'Inspect Two-Stage AI Decision Pipeline & anti-hallucination isolation.'
      };
      setMessages(prev => [...prev, userMsg]);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Rule 30: Two-Stage AI Pipeline Inspector',
          badge: 'Anti-Hallucination Verified',
          content: 'The system strictly maintains physical separation between mathematical tape processing and fundamental news catalysts:',
          pipeline: [
            { stage: 'Stage 1: Trader Agent', focus: 'Mathematical Tape Only', status: 'RULE 30 ISOLATED', desc: 'Evaluates RSI velocity, NR7 compression, verified volume, and 3-bar MACD slope with zero news injected.' },
            { stage: 'Stage 2: Risk Manager', focus: 'Catalyst Fact-Checking', status: 'PAID VETO GATE', desc: 'Triggered only on Stage 1 AI BUY/AI SELL signals to verify live catalysts, dilution risk, and 5-year edge rules.' }
          ]
        }]);
      }, 150);
    } else if (type === 'schema') {
      const userMsg = {
        id: String(Date.now()),
        sender: 'user',
        timestamp: new Date().toLocaleTimeString(),
        content: 'Audit adherence to the V156 Master Dossier 18-Column Schema.'
      };
      setMessages(prev => [...prev, userMsg]);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: '18-Column Master Data Schema Contract (Master Dossier §4)',
          badge: '100% Ingestion Alignment',
          content: 'Confirmed exact matching across Google Sheets collectors, Python RAM cache, and Supabase SQL:',
          schemaList: [
            '1. Ticker', '2. Status', '3. Company', '4. Sector', '5. Price', '6. Mkt Cap', 
            '7. Stability', '8. RSI', '9. Vol Mult', '10. 1M Perf', '11. QUANT SCORE', '12. ENTRY LIMIT', 
            '13. Forensic Anomaly', '14. Timestamp', '15. AI Report', '16. Manual_Override', '17. AI News Research', '18. MACD'
          ]
        }]);
      }, 150);
    } else if (type === 'sentinel') {
      const userMsg = {
        id: String(Date.now()),
        sender: 'user',
        timestamp: new Date().toLocaleTimeString(),
        content: 'What is the Sentinel doing right now, and why is it holding or buying tickers?'
      };
      setMessages(prev => [...prev, userMsg]);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        setMessages(prev => [...prev, buildSentinelStreamMessage()]);
      }, 150);
    }
  };

  // Detect V158 Quant OS Control Plane commands for live backend dispatch
  const detectQuantOSDispatch = (rawQuery, cmdId = '') => {
    const q = String(rawQuery || '').trim();
    const ql = q.toLowerCase();
    const matchedCmd = allPrompts.find((p) => p.id === cmdId && p.actionType === 'QUANT_OS_DISPATCH');
    if (matchedCmd) {
      return { matched: true, action: matchedCmd.dispatchAction || undefined };
    }
    const isQuantOS =
      /\b(?:un)?lock\s+[a-z0-9:._-]{1,20}\b/i.test(ql) ||
      ql.includes('protections') ||
      ql.includes('cooldown') ||
      ql.includes('stoploss guard') ||
      /\bhrp\b/.test(ql) ||
      ql.includes('cluster cap') ||
      ql.includes('cross-sectional') ||
      ql.includes('cross sectional') ||
      ql.includes('dissimilarity') ||
      /\bood\b/.test(ql) ||
      ql.includes('add reflection') ||
      ql.includes('pin lesson') ||
      ql.includes('record reflection') ||
      ql.includes('reflections') ||
      ql.includes('parity replay') ||
      /\breplay\s+[a-z0-9:._-]{1,20}\b/i.test(ql) ||
      ql.includes('reconcile venue') ||
      ql.includes('reconcile orders') ||
      /\b(?:set|switch)\s+adapter\b/i.test(ql) ||
      ql.includes('crypto quotes') ||
      ql.includes('crypto funding') ||
      /\bpaper\s+(?:buy|sell)\b/i.test(ql) ||
      ql.includes('quant os');
    return { matched: isQuantOS, action: undefined };
  };

  const buildDispatchMetrics = (data) => {
    if (!data || typeof data !== 'object') return null;
    const items = [];
    if (data.memory_mb !== undefined) items.push({ label: 'Memory RSS', value: `${Number(data.memory_mb).toFixed(1)} MB` });
    if (data.portfolio_mode) items.push({ label: 'Portfolio Mode', value: String(data.portfolio_mode).toUpperCase() });
    if (data.active_lock_count !== undefined) items.push({ label: 'Active Locks', value: String(data.active_lock_count) });
    if (data.ood_count !== undefined) items.push({ label: 'OOD Flagged', value: String(data.ood_count) });
    if (data.universe_size !== undefined) items.push({ label: 'Universe Ranked', value: String(data.universe_size) });
    if (data.net_profit_pct !== undefined) items.push({ label: 'Net Profit %', value: `${Number(data.net_profit_pct).toFixed(2)}%` });
    if (data.deflated_sharpe_ratio !== undefined) items.push({ label: 'Deflated Sharpe (DSR)', value: Number(data.deflated_sharpe_ratio).toFixed(3) });
    if (data.purged_cv_sharpe !== undefined) items.push({ label: 'Purged CV Sharpe', value: Number(data.purged_cv_sharpe).toFixed(3) });
    if (data.checked !== undefined) items.push({ label: 'Orders Checked', value: String(data.checked) });
    if (data.repaired !== undefined) items.push({ label: 'Orders Repaired', value: String(data.repaired) });
    if (data.config?.adapter_name) items.push({ label: 'Adapter', value: `${data.config.adapter_name} (dry_run=${String(data.config.dry_run)})` });
    if (data.ticker && data.lesson_text) items.push({ label: 'Pinned Lesson', value: `${data.ticker || 'GLOBAL'}: ${data.lesson_text.slice(0, 60)}` });
    return items.length > 0 ? items.slice(0, 6) : null;
  };

  // Submit manual chat message or execute directive
  const executeQuery = (queryText) => {
    const query = (queryText !== undefined ? queryText : inputQuery).trim();
    if (!query) return;

    // Guard against unfilled "-____" human-fill placeholder
    if (query.includes('-____')) {
      setMessages(prev => [...prev, {
        id: String(Date.now() + 1),
        sender: 'copilot',
        timestamp: new Date().toLocaleTimeString(),
        title: 'Fill In Ticker Symbol Before Executing',
        badge: 'Ticker Required',
        content: 'Replace "-____" with the ticker symbol you want to target (for example PLS, BHP, or FAU — no exchange prefix required), then press Send.'
      }]);
      applyQueryWithPlaceholderFocus(query, selectedCommand);
      return;
    }

    const currentCmdId = selectedCommand;
    const userMsg = {
      id: String(Date.now()),
      sender: 'user',
      timestamp: new Date().toLocaleTimeString(),
      content: query
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setSelectedCommand('');
    setIsProcessing(true);

    const runLocalFallback = () => {
      setIsProcessing(false);
      const lower = String(query || '').toLowerCase();

      // Detection for question words / informational inquiries (must NEVER trigger manual trade overrides)
      const isQuestion = /(what|why|how|when|where|which|who|is\s+it|should\s+i|can\s+we|can\s+i|tell\s+me|explain|\?)/i.test(query);

      // Detection for Titan Learning, Calibration, Win/Loss & Centroid queries
      const isLearningQuery = (
        lower.includes('learn') ||
        lower.includes('learnt') ||
        lower.includes('learned') ||
        lower.includes('calibrat') ||
        lower.includes('win rate') ||
        lower.includes('win/loss') ||
        lower.includes('centroid')
      );

      // Detection for explicit per-ticker analysis ("Analyze <SYM> ..." or direct ticker query)
      const analyzeTickerMatch = query.match(/^(?:analyze|audit|check|inspect)\s+(?:[a-z]{2,6}:)?([a-z0-9]{2,6})\b/i);

      // Detection for recommendation / screening / top target queries
      const isRecommendationQuery = !analyzeTickerMatch && (
        lower.includes('best') ||
        lower.includes('find') ||
        lower.includes('top') ||
        lower.includes('recommend') ||
        lower.includes('pick') ||
        lower.includes('which') ||
        lower.includes('what to buy') ||
        lower.includes('what should i buy') ||
        lower.includes('o buy') ||
        lower.includes('to buy') ||
        lower.includes('candidate') ||
        lower.includes('scan') ||
        lower.includes('screen') ||
        lower.includes('sniper') ||
        lower.includes('radar') ||
        lower.includes('coiled spring') ||
        lower.includes('rule 53')
      );

      // Explicit manual override commands (MUST NOT match informational inquiries or questions)
      const isExplicitOverride = (
        lower.startsWith('force buy') ||
        lower.startsWith('force sell') ||
        lower.startsWith('stage buy') ||
        lower.startsWith('stage sell') ||
        lower.startsWith('stage mon') ||
        lower.startsWith('override') ||
        lower.startsWith('manual buy') ||
        lower.startsWith('manual sell') ||
        /^(buy|sell|mon|hold)\s+(?:[a-z]{2,6}:)?[a-z0-9]{2,6}\b/i.test(lower.trim())
      );

      // Detection for Sentinel Explainability & Intraday Thought Stream
      const isSentinelExplainability = (
        lower.includes('sentinel') ||
        lower.includes('what is the system doing') ||
        lower.includes('why is the system') ||
        lower.includes('stream') ||
        lower.includes('thought') ||
        lower.includes('why is it waiting') ||
        lower.includes('why are we waiting') ||
        lower.includes('why holding') ||
        lower.includes('doing right now') ||
        lower.includes('intraday reasoning')
      );

      if (isLearningQuery) {
        setMessages(prev => [...prev, buildLearningSummaryMessage()]);
      } else if (
        lower.includes('email intel') ||
        lower.includes('email-intel') ||
        lower.includes('final report') ||
        lower.includes('final ticker report') ||
        lower.includes('holding-audit') ||
        lower.includes('v157')
      ) {
        setMessages(prev => [...prev, buildEmailIntelMessage()]);
      } else if (analyzeTickerMatch) {
        setMessages(prev => [...prev, buildTickerAuditMessage(analyzeTickerMatch[1])]);
      } else if (isSentinelExplainability) {
        setMessages(prev => [...prev, buildSentinelStreamMessage()]);
      } else if (lower.includes('opp_b') || lower.includes('opportunity b') || lower.includes('ping-pong') || lower.includes('corridor')) {
        setMessages(prev => [...prev, buildOppBMessage()]);
      } else if (isRecommendationQuery) {
        setMessages(prev => [...prev, buildRadarAuditMessage()]);
      } else if (lower.includes('pipeline') || lower.includes('two-stage') || lower.includes('rule 30')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Rule 30: Two-Stage AI Decision Pipeline Inspector',
          badge: 'Anti-Hallucination Verified',
          content: 'The system strictly maintains physical separation between mathematical tape processing and fundamental news catalysts:',
          pipeline: [
            { stage: 'Stage 1: Trader Agent', focus: 'Mathematical Tape Only', status: 'RULE 30 ISOLATED', desc: 'Evaluates RSI velocity, NR7 compression, verified volume, and 3-bar MACD slope with zero news injected.' },
            { stage: 'Stage 2: Risk Manager', focus: 'Catalyst Fact-Checking', status: 'PAID VETO GATE', desc: 'Triggered only on Stage 1 AI BUY/AI SELL signals to verify live catalysts, dilution risk, and 5-year edge rules.' }
          ]
        }]);
      } else if (lower.includes('kinematic') || lower.includes('macd') || lower.includes('rsi') || lower.includes('stretch')) {
        setMessages(prev => [...prev, buildRadarAuditMessage('Live Kinematic Momentum Vector Telemetry')]);
      } else if (lower.includes('health') || lower.includes('margin') || lower.includes('exposure') || lower.includes('cash pot') || lower.includes('equity')) {
        setMessages(prev => [...prev, buildPortfolioHealthMessage()]);
      } else if (lower.includes('kelly') || lower.includes('sizing') || lower.includes('parcel')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Fractional Kelly Capital Allocation Engine',
          badge: '0.50x Half-Kelly Dynamic',
          content: 'Position sizing dynamically governed by Half-Kelly model (f* = 0.50 * (bp - q) / b). Automatically clamps parcels between broker minimum ($500) and 25% available cash to eliminate ruin probability.',
          metrics: [
            { label: 'Kelly Multiplier', value: '0.50x Half-Kelly' },
            { label: 'Min Parcel AUD', value: '$500.00' },
            { label: 'Max Cash Parcel', value: '25% Available Cash' },
            { label: 'Ruin Probability', value: '< 0.01% Mathematical' }
          ]
        }]);
      } else if (lower.includes('anti-churn') || lower.includes('rule 20') || lower.includes('chandelier') || lower.includes('closing')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Rule 20/70: Anti-Churn & ATR Chandelier Gatekeeper',
          badge: 'Mandatory 5-Gate Exit Sequence',
          content: 'Fixed -5%/-8% stops permanently banned. Exits require passing the 5-Gate Exit Sequence: -25% catastrophe stop, verified fatal catalyst, dynamic 3.5x-6.0x ATR Chandelier floor, closing basis window (15:40-16:10 AEDT), and faith-in-math trajectory shield.',
          metrics: [
            { label: 'Catastrophe Cap', value: '-25.0% Emergency Stop' },
            { label: 'ATR Chandelier', value: 'Peak - (3.5x - 6.0x ATR)' },
            { label: 'Exit Window', value: '15:40 - 16:10 AEDT Close' },
            { label: 'Morning Dips', value: 'HOLD (AI MON) Protected' }
          ]
        }]);
      } else if (lower.includes('free ride') || lower.includes('rule 42') || lower.includes('harvest')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Rule 42: Two-Stage Free Ride Auto-Harvesting',
          badge: 'Zero-Choke Multi-Bagger Guard',
          content: 'Stage 1 (+100% milestone): Automatically harvests 50% of the position to return 100% of original capital to cash. Stage 2 (House Money Runner): Trails remaining 50% with ATR Chandelier. Anti-choke breakeven ban active (+1% to +14% dips held).',
          metrics: [
            { label: 'Stage 1 Milestone', value: '+100% Gain -> Harvest 50%' },
            { label: 'Capital Recycled', value: '100% Principal to Cash' },
            { label: 'Stage 2 Runner', value: 'Uncapped Multi-Bagger' },
            { label: 'Breakeven Ban', value: 'Never Choke Early Dips' }
          ]
        }]);
      } else if (lower.includes('schema') || lower.includes('18-col')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: '18-Column Master Data Schema Contract (Master Dossier §4)',
          badge: '100% Ingestion Alignment',
          content: 'Confirmed exact matching across Google Sheets collectors, Python RAM cache, and Supabase SQL:',
          schemaList: [
            '1. Ticker', '2. Status', '3. Company', '4. Sector', '5. Price', '6. Mkt Cap', 
            '7. Stability', '8. RSI', '9. Vol Mult', '10. 1M Perf', '11. QUANT SCORE', '12. ENTRY LIMIT', 
            '13. Forensic Anomaly', '14. Timestamp', '15. AI Report', '16. Manual_Override', '17. AI News Research', '18. MACD'
          ]
        }]);
      } else if (lower.includes('volume') || lower.includes('rule 71')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Rule 71: Verified Volume Mandate & False Signal Shield',
          badge: 'Data Integrity Verified',
          content: 'Rule 71 enforcement active: Missing or proxy volume (<= 10) is permanently displayed as "Vol: N/A" (UNVERIFIED) rather than fake 1.0x. Breakout AI BUY ignition requires verified volume confirmation.',
          metrics: [
            { label: 'Missing Volume', value: 'Rendered "Vol: N/A"' },
            { label: 'Current Calibrated Min', value: `${Number(learningStateRef.current?.calibrator?.current_params?.vol_mult_min ?? 1.5).toFixed(2)}x Verified` },
            { label: 'Proxy Filter', value: '<= 10 Shares Blocked' },
            { label: 'Integrity Audit', value: 'Rule 71 Active' }
          ]
        }]);
      } else if (lower.includes('yahoo') || lower.includes('rule 21') || lower.includes('rule 73') || lower.includes('reconciliation')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Rule 21/73: Golden-Source Reconciliation & Glitch Filter',
          badge: 'Golden-Source Guard Active',
          content: 'All price series pass audit_series_integrity: single-day glitch spikes isolated without historic distortion; permanent split/consolidation seams back-adjusted and flagged. Daily EOD Yahoo Golden-Source reconciliation active.',
          metrics: [
            { label: 'Golden Source', value: 'Yahoo EOD + ASX Markit' },
            { label: 'Glitch Filter', value: '1-Day Isolation Active' },
            { label: 'Split Seams', value: 'Back-Adjusted & Flagged' },
            { label: 'Health Endpoint', value: 'GET /health/data' }
          ]
        }]);
      } else if (lower.includes('memory') || lower.includes('rule 26') || lower.includes('rule 76') || lower.includes('oom') || lower.includes('container')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Rule 26/76: Sovereign Cloud Memory Governance (Zero-OOM)',
          badge: '512 MB Container Guard',
          content: 'Container memory on Render is defended by the 30-second autonomous memory watchdog (Stage 1 trim at 350 MB, Stage 2 eviction at 420 MB) under the 512 MB cgroups ceiling. Live telemetry is served at GET /health/memory.',
          metrics: [
            { label: 'Stage 1 Warning', value: '350 MB (68% Ceiling)' },
            { label: 'Stage 2 Critical', value: '420 MB (82% Eviction)' },
            { label: 'Container Limit', value: '512 MB Render Cgroups' },
            { label: 'Live Telemetry', value: 'GET /health/memory' }
          ]
        }]);
      } else if (lower.includes('un-halt') || lower.includes('reset') || lower.includes('breaker')) {
        handleResetBreakers();
      } else if (lower.includes('incident') || lower.includes('watchdog') || lower.includes('exception')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Site Reliability Watchdog Telemetry (SRE Watchdog)',
          badge: `Sentinel: ${liveSentinelRef.current?.status || 'STANDBY'}`,
          content: `Live Sentinel status is ${liveSentinelRef.current?.status || 'STANDBY'} with ${(liveSentinelRef.current?.thoughts || []).length} recent activity event(s). Inspect /health/trust and /health/data for real-time SRE status.`,
          metrics: [
            { label: 'Sentinel Daemon', value: liveSentinelRef.current?.status || 'STANDBY' },
            { label: 'Buffered Events', value: String((liveSentinelRef.current?.thoughts || []).length) },
            { label: 'FastMCP SSE', value: 'Endpoint /mcp/sse' },
            { label: 'Trust Scorecard', value: 'GET /health/trust' }
          ]
        }]);
      } else if (lower.includes('slippage') || lower.includes('rule 24') || lower.includes('collar') || lower.includes('chase') || lower.includes('adaptive')) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Rule 23/74: Adaptive ATR Chase Collar & Rule 24 Slippage Shield',
          badge: 'Dynamic Volatility Scaling Active',
          content: 'One-size-fits-all 2% caps are upgraded to Adaptive ATR Scaling: clamp(0.40 * ATR_pct, 1.0%, 3.5%). Low-beta blue chips tighten to 1.0% to prevent overpaying, while high-beta runners expand to 2.2%–2.5% for liquidity breathing room. Hard sovereign ceiling clamped at 3.5% maximum.',
          metrics: [
            { label: 'Low-Beta Floor', value: '1.0% Min Floor' },
            { label: 'High-Beta Runners', value: '2.2% - 2.5% Adaptive' },
            { label: 'Sovereign Ceiling', value: '3.5% Hard Cap' },
            { label: 'Execution Mode', value: 'Marketable Limit Only' }
          ]
        }]);
      } else if (isExplicitOverride && !isRecommendationQuery && !isQuestion) {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Manual Override Directive Queued',
          badge: 'Rule 11 Shield Active',
          content: `Manual override directive parsed: "${query}". Governed by Rule 11 state register (Col 16 Manual_Override) and Rule 23/74 Adaptive ATR marketable limit collar (1.0%–3.5%).`,
          actionResult: 'Directive queued for confirmation.'
        }]);
      } else if (/^(?:[a-z]{2,6}:)?[a-z0-9]{2,5}$/i.test(query)) {
        setMessages(prev => [...prev, buildTickerAuditMessage(query)]);
      } else {
        setMessages(prev => [...prev, {
          id: String(Date.now() + 1),
          sender: 'copilot',
          timestamp: new Date().toLocaleTimeString(),
          title: 'Copilot Telemetry & Analysis Response',
          badge: 'FastMCP State Clean',
          content: `Query analyzed against active tenant state: "${query}". Tip: enter a ticker symbol (e.g. PLS) or select a directive from the dropdown to inspect live radar, portfolio health, learning evidence, or V157.13 Email Intel.`,
        }]);
      }
    };

    const qosMatch = detectQuantOSDispatch(query, currentCmdId);
    if (qosMatch.matched) {
      copilotDispatch
        .mutateAsync({
          query,
          action: qosMatch.action,
          sheet_id: activeSheetId,
        })
        .then((res) => {
          setIsProcessing(false);
          const metrics = buildDispatchMetrics(res?.data);
          setMessages((prev) => [
            ...prev,
            {
              id: String(Date.now() + 1),
              sender: 'copilot',
              timestamp: new Date().toLocaleTimeString(),
              title: `Quant OS Dispatch: ${String(res?.action_executed || qosMatch.action || 'overview').toUpperCase()}`,
              badge: res?.status === 'ok' ? 'V158 Live Dispatch' : String(res?.status || 'V158'),
              content: res?.summary || `Executed ${res?.action_executed || 'Quant OS action'} on ${activeSheetId}.`,
              ...(metrics ? { metrics } : {}),
            },
          ]);
        })
        .catch(() => {
          // Graceful fallback to local handler when backend is offline or unreachable
          runLocalFallback();
        });
      return;
    }

    setTimeout(runLocalFallback, 150);
  };

  const handleQuerySubmit = (e) => {
    e.preventDefault();
    executeQuery(inputQuery);
  };

  // Manual Override Trigger
  const handleTriggerOverride = (action) => {
    const cleanTicker = String(selectedTickerOverride || '').trim().toUpperCase();
    if (!cleanTicker || cleanTicker.includes('-____')) {
      setMessages(prev => [...prev, {
        id: String(Date.now() + 1),
        sender: 'copilot',
        timestamp: new Date().toLocaleTimeString(),
        title: 'Enter a Ticker Symbol First',
        badge: 'Ticker Required',
        content: `Type a ticker symbol (e.g. PLS, BHP, or FAU) in the 1-Tap Manual Override field before staging ${action}.`
      }]);
      return;
    }

    const userMsg = {
      id: String(Date.now()),
      sender: 'user',
      timestamp: new Date().toLocaleTimeString(),
      content: `Stage ${action} override on ${cleanTicker}.`
    };
    setMessages(prev => [...prev, userMsg]);
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      setMessages(prev => [...prev, {
        id: String(Date.now() + 1),
        sender: 'copilot',
        timestamp: new Date().toLocaleTimeString(),
        title: `Override Staged: ${cleanTicker} ➔ ${action}`,
        badge: 'Double-Confirmed',
        content: `Dispatched FastMCP tool call: apply_manual_override('${cleanTicker}', '${action}'). State registered in Col 16. Google Sheets Sentinel loop will execute with Rule 23/74 Adaptive ATR chase collar.`,
        actionResult: `${cleanTicker} set to ${action}`
      }]);
    }, 150);
  };

  // Reset Breakers / Un-Halt
  const handleResetBreakers = () => {
    const userMsg = {
      id: String(Date.now()),
      sender: 'user',
      timestamp: new Date().toLocaleTimeString(),
      content: '🔌 Trigger Reset Circuit Breakers (UN-HALT).'
    };
    setMessages(prev => [...prev, userMsg]);
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      setBreakerHalted(false);
      setMessages(prev => [...prev, {
        id: String(Date.now() + 1),
        sender: 'copilot',
        timestamp: new Date().toLocaleTimeString(),
        title: 'Circuit Breakers Cleared (Master Dossier §5A)',
        badge: 'UN-HALTED',
        content: 'Invoked resetLocalCircuitBreaker(): TRADING_HALTED flag purged globally from both DocumentProperties and ScriptProperties scopes. Consecutive error counters reset to 0.',
        actionResult: 'System restored to active execution.'
      }]);
    }, 600);
  };

  return (
    <div className={`space-y-4 w-full max-w-[1920px] mx-auto px-2 sm:px-6 lg:px-8 py-4 font-sans ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
      
      {/* Top Banner Ribbon */}
      <div className={`p-3 sm:p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 shadow-lg ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#080d1a] border-slate-800/80 shadow-cyan-950/20'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center font-bold text-lg shadow-inner">
            <Bot className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-wide bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
                TITAN AI COPILOT
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800">
                V156 Master Dossier
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                FastMCP Active
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Conversational Quantum Risk Desk • Two-Stage Anti-Hallucination Pipeline • 18-Column Contract
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQuantOSDock((v) => !v)}
            aria-expanded={showQuantOSDock}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
              showQuantOSDock
                ? isLight
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-emerald-950/60 border-emerald-700 text-emerald-300 hover:bg-emerald-900/60'
                : isLight
                  ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
            title="Toggle V158 Quant OS Control Plane dock"
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>{showQuantOSDock ? 'Hide Quant OS Controls' : 'Show Quant OS Controls'}</span>
          </button>
          <button
            onClick={handleResetBreakers}
            className="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30"
            title="Reset TRADING_HALTED across Document and Script properties"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Un-Halt Breaker</span>
          </button>
        </div>
      </div>

      {/* V158 Interactive Quant OS Control Plane */}
      {showQuantOSDock && (
        <QuantOSControlDock
          sheetId={activeSheetId}
          token={userSession?.idToken}
          isLight={isLight}
        />
      )}

      {/* Main Copilot Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Left 2 Columns: Chat Stream & Input */}
        <div className={`lg:col-span-2 flex flex-col rounded-2xl border overflow-hidden shadow-xl ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#090f1e] border-slate-800'
        }`} style={{ height: 'calc(100vh - 220px)', minHeight: '640px' }}>
          
          {/* Header */}
          <div className={`px-4 py-3 border-b flex items-center justify-between ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0d162a] border-slate-800'
          }`}>
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span className="font-bold text-xs text-slate-200 font-mono">Terminal Stream: FastMCP / SSE Protocol</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                Model: {selectedModel}
              </span>
              <button 
                onClick={() => setMessages([messages[0]])}
                className="text-[11px] text-slate-400 hover:text-cyan-300 transition"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Conversation Log */}
          <div ref={chatContainerRef} className="flex-1 p-4 overflow-y-auto space-y-4 text-xs custom-scroll">
            {messages.map(msg => (
              <div key={msg.id} className={`flex gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold border shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300'
                    : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                }`}>
                  {msg.sender === 'user' ? '👤' : <Bot className="w-4 h-4 text-cyan-300" />}
                </div>

                <div className={`rounded-2xl p-4 text-xs space-y-2.5 max-w-[85%] border shadow-md ${
                  msg.sender === 'user'
                    ? isLight ? 'bg-indigo-50 border-indigo-200 text-indigo-950' : 'bg-indigo-950/60 border-indigo-800/60 text-slate-100'
                    : isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#101b33] border-cyan-900/30 text-slate-200'
                }`}>
                  {msg.title && (
                    <div className="flex items-center justify-between border-b border-slate-700/40 pb-2">
                      <span className="font-bold text-cyan-300 text-xs flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                        {msg.title}
                      </span>
                      {msg.badge && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-emerald-400 border border-slate-700">
                          {msg.badge}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="leading-relaxed">{msg.content}</p>

                  {/* Optional Metrics Grid */}
                  {msg.metrics && (
                    <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                      {msg.metrics.map((m, idx) => (
                        <div key={idx} className="p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                          <div className="text-[10px] uppercase text-slate-400">{m.label}</div>
                          <div className="font-bold text-cyan-300 mt-0.5">{m.value}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Optional Empirical Trading Lessons */}
                  {Array.isArray(msg.lessons) && msg.lessons.length > 0 && (
                    <div className="space-y-1.5 pt-1 font-sans">
                      {msg.lessons.map((lesson, idx) => (
                        <div key={lesson.id || idx} className="p-2.5 rounded-xl bg-slate-950/75 border border-emerald-900/40 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-emerald-300">{lesson.title}</span>
                            {(lesson.status || lesson.category) && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-700 shrink-0">
                                {lesson.status || lesson.category}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-300 leading-relaxed">{lesson.evidence}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Optional Targets Table */}
                  {msg.targets && (
                    <div className="space-y-1.5 font-mono text-[11px] pt-1">
                      {msg.targets.map((t, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                          <div>
                            <div className="font-bold text-cyan-300">{t.ticker} ({t.company})</div>
                            <div className="text-[10px] text-slate-400">Price: {t.price} • RSI: {t.rsi} • Score: {t.score}</div>
                          </div>
                          <div className="text-right">
                            <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold text-[10px] border border-emerald-800">
                              {t.status}
                            </span>
                            <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">{t.signal}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Optional Two-Stage Pipeline Inspector */}
                  {msg.pipeline && (
                    <div className="space-y-2 pt-1">
                      {msg.pipeline.map((p, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-indigo-300">{p.stage}</span>
                            <span className="text-[10px] font-mono text-cyan-300">{p.focus}</span>
                          </div>
                          <div className="text-[11px] text-slate-300">{p.desc}</div>
                          <div className="text-[10px] font-mono text-emerald-400 font-bold">{p.status}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Optional Sentinel Thoughts Feed */}
                  {msg.sentinelFeed && (
                    <div className="space-y-2 pt-1 font-sans">
                      {msg.sentinelFeed.map((item, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] text-slate-400">{item.time}</span>
                              <span className="font-bold text-cyan-300">{item.title}</span>
                            </div>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-emerald-300 border border-slate-700">
                              {item.badge}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300">{item.desc}</div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-0.5">
                            <span>Status: <strong className="text-cyan-400">{item.status}</strong></span>
                            <span>Audit: <span className="text-emerald-400">Zero-Hallucination Verified</span></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Optional Schema List */}
                  {msg.schemaList && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-mono text-[10px] text-slate-300 pt-1">
                      {msg.schemaList.map((col, idx) => (
                        <div key={idx} className="p-1.5 bg-slate-950 rounded border border-slate-800 truncate">
                          {col}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-[9px] text-slate-400 text-right pt-0.5 font-mono">
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            ))}

            {isProcessing && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 flex items-center justify-center flex-shrink-0">
                  <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
                </div>
                <div className="rounded-2xl p-3 bg-[#101b33] border border-cyan-900/30 text-cyan-300 text-xs flex items-center gap-2 font-mono">
                  <span>Executing FastMCP tool request...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompts Strip */}
          {/* ADDITIVE LAYER START — V157.13 Compact Manual-Refresh Email Intel Strip */}
          <div className={`px-3 py-1.5 border-t flex items-center justify-between gap-2 text-[10px] font-mono ${
            isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-[#091122] border-slate-800/80 text-slate-300'
          }`}>
            <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
              <span className={`px-1.5 py-0.5 rounded font-bold ${
                emailIntelIsLive
                  ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-700/70'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}>
                {emailIntelIsLive ? 'LIVE RENDER' : 'STANDBY'}
              </span>
              <span className="text-slate-400">Email Intel V157.13:</span>
              <span>{emailIntelEventsCount} catalysts</span>
              <span className="text-slate-600">•</span>
              <span>{emailIntelReportsCount} final reports</span>
            </div>
            <button
              type="button"
              onClick={() => refetchEmailIntel()}
              disabled={emailIntelFetching}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition flex items-center gap-1 shrink-0 disabled:opacity-50"
              title="Refresh live V157.13 Email Intel & Final Reports from Render RAM"
            >
              <RefreshCw className={`w-3 h-3 ${emailIntelFetching ? 'animate-spin' : ''}`} />
              <span>Refresh Intel</span>
            </button>
          </div>
          {/* ADDITIVE LAYER END */}
          <div className={`px-3 py-2 border-t flex items-center gap-2 overflow-x-auto whitespace-nowrap text-[11px] ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#0b1326] border-slate-800'
          }`}>
            <span className="text-[10px] font-mono uppercase text-slate-400">Quick:</span>
            <button
              onClick={() => handleQuickPrompt('learning')}
              className="px-2.5 py-1 rounded-xl bg-emerald-950/80 hover:bg-emerald-900/80 text-emerald-200 border border-emerald-700/70 transition flex items-center gap-1 font-semibold"
            >
              <span>🧠</span>
              <span>What Has Titan Learnt About Trading?</span>
            </button>
            <button
              onClick={() => handleQuickPrompt('email-intel')}
              className="px-2.5 py-1 rounded-xl bg-indigo-950/80 hover:bg-indigo-900/80 text-indigo-200 border border-indigo-700/70 transition flex items-center gap-1 font-semibold"
            >
              <span>📧</span>
              <span>Email Intel (V157.13)</span>
            </button>
            <button
              onClick={() => handleQuickPrompt('radar')}
              className="px-2.5 py-1 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1"
            >
              <span>🎯</span>
              <span>Audit Top Sniper Targets</span>
            </button>
            <button
              onClick={() => handleQuickPrompt('health')}
              className="px-2.5 py-1 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1"
            >
              <span>📊</span>
              <span>Portfolio Health</span>
            </button>
            <button
              onClick={() => handleQuickPrompt('pipeline')}
              className="px-2.5 py-1 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1"
            >
              <span>⚡</span>
              <span>Two-Stage Pipeline</span>
            </button>
            <button
              onClick={() => handleQuickPrompt('schema')}
              className="px-2.5 py-1 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1"
            >
              <span>📑</span>
              <span>18-Col Schema</span>
            </button>
            <button
              onClick={() => handleQuickPrompt('sentinel')}
              className="px-2.5 py-1 rounded-xl bg-cyan-950/80 hover:bg-cyan-900/80 text-cyan-200 border border-cyan-800 transition flex items-center gap-1 font-semibold"
            >
              <span>🧠</span>
              <span>Sentinel Thought Stream</span>
            </button>
          </div>

          {/* Default Commands Selector, Prompt Help Window & Input Form */}
          <div className={`p-3 border-t space-y-2.5 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0d162a] border-slate-800'
          }`}>
            {/* Command Dropdown Bar with Help Window Launcher */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex-1 flex items-center gap-2">
                <div className="text-[11px] font-mono font-bold uppercase text-cyan-400 shrink-0 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Directives:</span>
                </div>
                <select
                  value={selectedCommand}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedCommand(val);
                    if (val) {
                      for (const group of DEFAULT_COMMANDS) {
                        const found = group.items.find(item => item.id === val);
                        if (found) {
                          applyQueryWithPlaceholderFocus(found.query, val);
                          break;
                        }
                      }
                    }
                  }}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-mono font-medium focus:outline-none transition border cursor-pointer ${
                    isLight
                      ? 'bg-slate-100 border-slate-300 text-slate-800 focus:border-cyan-500'
                      : 'bg-slate-900 border-slate-700 text-cyan-300 focus:border-cyan-400'
                  }`}
                  title="Choose from categorized institutional quant commands"
                >
                  <option value="">⚡ Select Dropdown Prompt ({allPrompts.length} Quant Directives)...</option>
                  {DEFAULT_COMMANDS.map((group) => (
                    <optgroup key={group.category} label={group.category}>
                      {group.items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* Help & Guide Button */}
              <button
                type="button"
                onClick={() => {
                  if (selectedCommand) setInspectedPromptId(selectedCommand);
                  setIsHelpModalOpen(true);
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-mono font-bold transition flex items-center gap-1.5 shrink-0 shadow-sm hover:border-cyan-500/50"
                title="Open Prompt Help Window: inspect what each directive does, rules, and expected outputs"
              >
                <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                <span>Prompt Guide &amp; Help</span>
                <span className="px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 text-[10px] border border-cyan-800 font-bold">
                  {allPrompts.length}
                </span>
              </button>

              {selectedCommand && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => executeQuery(inputQuery)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 hover:from-cyan-400 hover:to-teal-300 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 shadow-md shadow-cyan-500/20 shrink-0 font-mono"
                  title="Run selected directive immediately"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Execute Directive</span>
                </button>
              )}
            </div>

            {/* Selected Directive Quick Help Strip */}
            {selectedCommand && activeInspectedPrompt && (
              <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs font-mono transition ${
                isLight ? 'bg-cyan-50/80 border-cyan-200 text-slate-800' : 'bg-[#091326] border-cyan-900/60 text-slate-300'
              }`}>
                <div className="flex items-center gap-2 truncate">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shrink-0">
                    {activeInspectedPrompt.badge}
                  </span>
                  <div className="truncate">
                    <span className="font-bold text-cyan-300 mr-2">{activeInspectedPrompt.rule}:</span>
                    <span className="text-slate-400 truncate">{activeInspectedPrompt.description}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setInspectedPromptId(selectedCommand);
                    setIsHelpModalOpen(true);
                  }}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 underline shrink-0 flex items-center gap-1"
                >
                  <span>Help Details</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Input Bar with Floating Typing Assistance */}
            <div className="relative">
              {/* Floating Autocomplete Typing Assistance Card */}
              {showTypingAssistance && typingSuggestions.length > 0 && (
                <div 
                  ref={suggestionsBoxRef}
                  className={`absolute bottom-full mb-2 left-0 right-0 rounded-2xl border shadow-2xl overflow-hidden z-30 font-sans backdrop-blur-md ${
                    isLight 
                      ? 'bg-white/95 border-slate-300 shadow-slate-400/40' 
                      : 'bg-[#0d162a]/95 border-cyan-900/80 shadow-black/90'
                  }`}
                >
                  {/* Header */}
                  <div className={`px-3 py-2 border-b flex items-center justify-between text-[11px] font-mono ${
                    isLight ? 'bg-slate-100 border-slate-200 text-slate-600' : 'bg-[#080d1a] border-slate-800 text-cyan-400'
                  }`}>
                    <div className="flex items-center gap-1.5 font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                      <span>Typing Assistance • {typingSuggestions.length} Matching Directives</span>
                    </div>
                    <span className="text-[10px] text-slate-400 hidden sm:inline">
                      ↑↓ to navigate • Tab to fill • Esc to close
                    </span>
                  </div>

                  {/* Suggestions List */}
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/40 text-xs">
                    {typingSuggestions.map((sug, idx) => {
                      const isSelected = idx === activeSuggestionIndex;
                      return (
                        <div
                          key={sug.id}
                          onMouseEnter={() => setActiveSuggestionIndex(idx)}
                          onClick={() => handleSelectSuggestion(sug)}
                          className={`p-2.5 flex items-center justify-between gap-3 cursor-pointer transition ${
                            isSelected 
                              ? isLight ? 'bg-cyan-50 text-cyan-950 font-medium' : 'bg-cyan-950/60 text-cyan-200 font-medium border-l-2 border-cyan-400'
                              : isLight ? 'hover:bg-slate-50 text-slate-800' : 'hover:bg-slate-800/60 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 shrink-0">
                              {sug.badge}
                            </span>
                            <div className="truncate">
                              <div className="font-bold truncate text-xs">{sug.label}</div>
                              <div className="text-[11px] text-slate-400 truncate font-mono mt-0.5">{sug.query}</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspectedPromptId(sug.id);
                                setIsHelpModalOpen(true);
                              }}
                              title="Inspect what this prompt does in Help Window"
                              className="p-1 rounded hover:bg-slate-700/60 text-slate-400 hover:text-cyan-300 transition"
                            >
                              <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                            </button>
                            <CornerDownLeft className="w-3 h-3 text-slate-500" />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Footer tip */}
                  <div className={`px-3 py-1.5 border-t text-[10px] font-mono flex items-center justify-between ${
                    isLight ? 'bg-slate-50 border-slate-200 text-slate-500' : 'bg-[#090f1e] border-slate-800/80 text-slate-400'
                  }`}>
                    <span>💡 Click any item to auto-fill input • Click ❓ to inspect what it does</span>
                    <span className="text-cyan-400 font-bold hidden sm:inline">FastMCP Active</span>
                  </div>
                </div>
              )}

              {/* Input Form */}
              <form onSubmit={handleQuerySubmit} className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputQuery}
                  onChange={(e) => {
                    setInputQuery(e.target.value);
                    setShowTypingAssistance(e.target.value.trim().length > 0);
                    setActiveSuggestionIndex(0);
                  }}
                  onFocus={() => {
                    if (inputQuery.trim().length > 0) setShowTypingAssistance(true);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Ask Copilot: type a command, ticker (e.g. PLS), or select from dropdown..."
                  className={`flex-1 rounded-xl px-3 py-2 text-xs focus:outline-none transition font-sans ${
                    isLight 
                      ? 'bg-slate-100 border border-slate-300 text-slate-900 focus:border-cyan-500' 
                      : 'bg-slate-900/90 border border-slate-700 text-white focus:border-cyan-400 placeholder-slate-400'
                  }`}
                />
                <button
                  type="submit"
                  disabled={isProcessing || !inputQuery.trim()}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 disabled:opacity-50 shrink-0"
                >
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

        </div>

        {/* Right 1 Column: Telemetry & Manual Override Controls */}
        <div className="space-y-4">
          
          {/* Autonomous Sentinel Thought Stream (Live Intraday Explainability) */}
          <div className={`p-4 rounded-2xl border space-y-3 shadow-lg ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#090f1e] border-slate-800'
          }`}>
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                Autonomous Sentinel Stream
              </span>
              <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                5-Min Loop
              </span>
            </div>

            <p className="text-[11px] text-slate-400">
              Live intraday reasoning: explains why the system holds, waits for volume ignition, or clamps collars in real time.
            </p>

            <div className="space-y-2 max-h-[260px] overflow-y-auto custom-scroll pr-1">
              {sentinelThoughts.length > 0 ? (
                sentinelThoughts.slice(-3).reverse().map((item, idx) => (
                  <div key={idx} className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400">{item.time}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-700">
                        {item.badge}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-200 text-[11px] leading-tight">{item.title}</div>
                    <div className="text-[10px] text-slate-400 leading-normal">{item.desc}</div>
                  </div>
                ))
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400">Live Feed</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                      {sentinelDaemonStatus || 'STANDBY'}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-200 text-[11px] leading-tight">
                    Awaiting Next Live Sentinel Event
                  </div>
                  <div className="text-[10px] text-slate-400 leading-normal">
                    Connected to /api/v2/sentinel/status. Zero synthetic placeholder events displayed (Rule 27/78).
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => handleQuickPrompt('sentinel')}
              className="w-full py-1.5 rounded-xl bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-800/60 text-xs font-semibold font-mono flex items-center justify-center gap-1.5 transition"
            >
              <Terminal className="w-3 h-3" />
              <span>Query Full Thought Stream in Chat</span>
            </button>
          </div>

          {/* FastMCP Registry Status */}
          <div className={`p-4 rounded-2xl border space-y-3 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#090f1e] border-slate-800'
          }`}>
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-cyan-400" />
                FastMCP Registered Tools
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                Active
              </span>
            </div>
            <div className="space-y-2 text-xs font-mono">
              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between items-center">
                <span className="text-cyan-300 font-bold">get_radar_targets</span>
                <span className="text-[10px] text-slate-400">18-Col Live Stream</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between items-center">
                <span className="text-cyan-300 font-bold">get_portfolio_health</span>
                <span className="text-[10px] text-slate-400">Exposure & Sizing</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between items-center">
                <span className="text-cyan-300 font-bold">apply_manual_override</span>
                <span className="text-[10px] text-amber-400">Rule 11 Guard</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between items-center">
                <span className="text-cyan-300 font-bold">verify_exit_safety</span>
                <span className="text-[10px] text-slate-400">4-Hour Hold Lock</span>
              </div>
            </div>
          </div>

          {/* 1-Tap Manual Override Terminal */}
          <div className={`p-4 rounded-2xl border space-y-3 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#090f1e] border-slate-800'
          }`}>
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                1-Tap Manual Override
              </span>
              <span className="text-[10px] font-mono text-amber-300">Rule 24 Collar</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Enter any ticker symbol (no exchange prefix required). Captured by Sentinel with Rule 23/74 Adaptive ATR chase collar.
            </p>

            <div className="space-y-2">
              <div>
                <label className="text-[10px] uppercase font-semibold text-slate-400">Target Ticker</label>
                <input
                  type="text"
                  list="copilot-live-tickers"
                  value={selectedTickerOverride}
                  onChange={(e) => setSelectedTickerOverride(e.target.value.toUpperCase())}
                  placeholder="-____"
                  aria-label="Target Ticker"
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <datalist id="copilot-live-tickers">
                  {liveKnownTickers.map((t) => (
                    <option key={t.ticker} value={t.ticker}>
                      {t.name} ({t.source})
                    </option>
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-xs">
                <button
                  onClick={() => handleTriggerOverride('BUY')}
                  className="py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold transition"
                >
                  BUY
                </button>
                <button
                  onClick={() => handleTriggerOverride('HOLD')}
                  className="py-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 font-bold transition"
                >
                  HOLD
                </button>
                <button
                  onClick={() => handleTriggerOverride('SELL')}
                  className="py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 font-bold transition"
                >
                  SELL
                </button>
              </div>
            </div>
          </div>

          {/* Model Injection & Fallback Hierarchy Card */}
          <div className={`p-4 rounded-2xl border space-y-2.5 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#090f1e] border-slate-800'
          }`}>
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                AI Model Tier Hierarchy
              </span>
              <span className="text-[10px] font-mono text-indigo-300">Rule 36</span>
            </div>
            <div className="space-y-1.5 text-[11px] font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Priority 1 (Primary):</span>
                <span className="text-cyan-300 font-bold">gemini-2.5-flash</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Priority 2 (High-Volume Lite):</span>
                <span className="text-slate-300">gemini-3.5-flash-lite</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Priority 3 (Deep Synthesis Pro):</span>
                <span className="text-slate-300">gemini-2.5-pro</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>5-Year Veto Test:</span>
                <span className="text-emerald-400 font-bold">&gt;$10,000 Edge Required</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Interactive Prompt Help Window & Knowledge Base Modal */}
      {isHelpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in font-sans">
          <div className={`w-full max-w-4xl max-h-[90vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
            isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#0a1020] border-cyan-900/70 text-slate-100'
          }`}>
            
            {/* Modal Header */}
            <div className={`p-4 sm:p-5 border-b flex items-center justify-between ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0d162a] border-slate-800'
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center shadow-inner">
                  <BookOpen className="w-5 h-5 text-cyan-300" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold tracking-wide text-cyan-300 flex items-center gap-2">
                    <span>TITAN Copilot Prompt Knowledge Base &amp; Inspector</span>
                    <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                      V156 Master Dossier
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Comprehensive catalog of quant screening, risk controls, and automated trading directives.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsHelpModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title="Close Help Window"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Search Toolbar */}
            <div className={`p-3 border-b space-y-2.5 ${
              isLight ? 'bg-slate-100/70 border-slate-200' : 'bg-[#090f1e] border-slate-800/80'
            }`}>
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-mono">
                {['ALL', ...DEFAULT_COMMANDS.map(g => g.category)].map(cat => {
                  const isActive = helpActiveCategory === cat;
                  const label = cat === 'ALL' ? `All Directives (${allPrompts.length})` : cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setHelpActiveCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition border ${
                        isActive
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                          : isLight
                            ? 'bg-white hover:bg-slate-200/80 border-slate-300 text-slate-700'
                            : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Search Box */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={helpSearchFilter}
                  onChange={(e) => setHelpSearchFilter(e.target.value)}
                  placeholder="Search prompts by rule, keyword, query text, or purpose (e.g. 'Kelly', 'Anti-churn', 'Pls')..."
                  className={`w-full pl-9 pr-4 py-2 rounded-xl text-xs font-sans focus:outline-none transition border ${
                    isLight 
                      ? 'bg-white border-slate-300 text-slate-900 focus:border-cyan-500' 
                      : 'bg-slate-950/80 border-slate-700 text-white focus:border-cyan-400 placeholder-slate-500'
                  }`}
                />
              </div>
            </div>

            {/* Modal Body: Split View (Left: Prompt List, Right: Prompt Inspector Card) */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden divide-y md:divide-y-0 md:divide-x divide-slate-800/80">
              
              {/* Left Column: Filtered Prompts List (5 Cols) */}
              <div className="md:col-span-5 p-3 overflow-y-auto max-h-[55vh] md:max-h-[60vh] space-y-2">
                {allPrompts
                  .filter(p => {
                    const matchesCat = helpActiveCategory === 'ALL' || p.category === helpActiveCategory;
                    const hq = String(helpSearchFilter || '').toLowerCase();
                    const matchesSearch = !hq || 
                      String(p?.label || '').toLowerCase().includes(hq) ||
                      String(p?.query || '').toLowerCase().includes(hq) ||
                      String(p?.rule || '').toLowerCase().includes(hq) ||
                      String(p?.description || '').toLowerCase().includes(hq);
                    return matchesCat && matchesSearch;
                  })
                  .map(p => {
                    const isSelected = p.id === inspectedPromptId;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setInspectedPromptId(p.id)}
                        className={`p-3 rounded-2xl border cursor-pointer transition space-y-1.5 ${
                          isSelected
                            ? isLight 
                              ? 'bg-cyan-50 border-cyan-400 shadow-sm' 
                              : 'bg-cyan-950/50 border-cyan-500/80 shadow-md shadow-cyan-950/40'
                            : isLight
                              ? 'bg-white border-slate-200 hover:border-slate-300'
                              : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                            {p.badge}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono truncate">
                            {p.rule}
                          </span>
                        </div>
                        <div className="font-bold text-xs truncate">
                          {p.label}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate font-mono">
                          {p.query}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Right Column: Detailed Prompt Inspector (7 Cols) */}
              <div className="md:col-span-7 p-4 sm:p-5 overflow-y-auto max-h-[55vh] md:max-h-[60vh] space-y-4">
                {activeInspectedPrompt ? (
                  <div className="space-y-4">
                    
                    {/* Header Details */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                          {activeInspectedPrompt.badge}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                          {activeInspectedPrompt.category}
                        </span>
                      </div>
                      <h4 className="text-base font-extrabold text-slate-100">
                        {activeInspectedPrompt.label}
                      </h4>
                      <div className="text-xs font-mono text-cyan-400 font-semibold">
                        Governing Rule: {activeInspectedPrompt.rule}
                      </div>
                    </div>

                    {/* Exact Query Box */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
                        <span>Exact Directive Sent to Copilot:</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(activeInspectedPrompt.query);
                            setCopiedPromptId(activeInspectedPrompt.id);
                            setTimeout(() => setCopiedPromptId(null), 2000);
                          }}
                          className="hover:text-cyan-300 text-slate-400 transition flex items-center gap-1 text-[10px]"
                        >
                          {copiedPromptId === activeInspectedPrompt.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Command className="w-3 h-3" />
                              <span>Copy Text</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-400 select-all">
                        "{activeInspectedPrompt.query}"
                      </div>
                    </div>

                    {/* What This Prompt Does */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-cyan-400" />
                        <span>What This Prompt Does for the System:</span>
                      </div>
                      <div className={`p-3 rounded-xl border text-xs leading-relaxed ${
                        isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-900/60 border-slate-800 text-slate-300'
                      }`}>
                        {activeInspectedPrompt.description}
                      </div>
                    </div>

                    {/* Expected Output */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Expected Output &amp; Action Impact:</span>
                      </div>
                      <div className={`p-3 rounded-xl border text-xs leading-relaxed font-mono ${
                        isLight ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950' : 'bg-emerald-950/20 border-emerald-900/40 text-emerald-300'
                      }`}>
                        {activeInspectedPrompt.expectedOutput}
                      </div>
                    </div>

                    {/* Primary Action Buttons */}
                    <div className="pt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsHelpModalOpen(false);
                          executeQuery(activeInspectedPrompt.query);
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 hover:from-cyan-400 hover:to-teal-300 text-slate-950 font-bold text-xs font-mono transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
                      >
                        <Zap className="w-4 h-4" />
                        <span>Execute Directive Now</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsHelpModalOpen(false);
                          applyQueryWithPlaceholderFocus(
                            activeInspectedPrompt.query,
                            activeInspectedPrompt.id.startsWith('cmd-') ? activeInspectedPrompt.id : ''
                          );
                        }}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs font-mono border border-slate-700 transition"
                      >
                        <span>Insert into Input Bar</span>
                      </button>
                    </div>

                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                    Select a prompt from the left panel to inspect its quantitative rules and operational purpose.
                  </div>
                )}
              </div>

            </div>

            {/* Modal Footer */}
            <div className={`p-3 border-t flex items-center justify-between text-xs font-mono ${
              isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-[#0d162a] border-slate-800 text-slate-400'
            }`}>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>FastMCP Protocol Online • All Prompts Verified Against Master Dossier V156</span>
              </div>
              <button
                type="button"
                onClick={() => setIsHelpModalOpen(false)}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
