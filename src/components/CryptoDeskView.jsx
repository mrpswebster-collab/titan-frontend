import React, { useEffect, useMemo, useState } from 'react';
import {
  Coins,
  Bot,
  Play,
  Square,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Search,
  LayoutGrid,
  List,
  Sliders,
  Activity,
  Zap,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Layers,
} from 'lucide-react';
import {
  useCryptoQuotes,
  useCryptoAutoStatus,
  useUpdateCryptoAutoConfig,
  useRunCryptoAutoCycle,
  useResetCryptoAutoAccount,
  usePlaceCryptoPaperOrder,
} from '../hooks';

const CRYPTO_EXCHANGES = ['binance', 'kraken', 'bybit'];
const DEFAULT_UNIVERSE =
  'BTC/USDT,ETH/USDT,SOL/USDT,XRP/USDT,DOGE/USDT,ADA/USDT,AVAX/USDT,LINK/USDT';
const NOTIONAL_PRESETS = [100, 250, 500, 1000, 2500];

const COIN_ACCENTS = {
  BTC: { bg: 'bg-amber-500/20', border: 'border-amber-500/40', text: 'text-amber-400', hex: '#f59e0b' },
  ETH: { bg: 'bg-indigo-500/20', border: 'border-indigo-500/40', text: 'text-indigo-400', hex: '#6366f1' },
  SOL: { bg: 'bg-fuchsia-500/20', border: 'border-fuchsia-500/40', text: 'text-fuchsia-400', hex: '#d946ef' },
  XRP: { bg: 'bg-sky-500/20', border: 'border-sky-500/40', text: 'text-sky-400', hex: '#0ea5e9' },
  DOGE: { bg: 'bg-yellow-500/20', border: 'border-yellow-500/40', text: 'text-yellow-400', hex: '#eab308' },
  ADA: { bg: 'bg-blue-500/20', border: 'border-blue-500/40', text: 'text-blue-400', hex: '#3b82f6' },
  AVAX: { bg: 'bg-rose-500/20', border: 'border-rose-500/40', text: 'text-rose-400', hex: '#f43f5e' },
  LINK: { bg: 'bg-cyan-500/20', border: 'border-cyan-500/40', text: 'text-cyan-400', hex: '#06b6d4' },
};

const FALLBACK_SLICE_COLORS = ['#10b981', '#06b6d4', '#f59e0b', '#8b5cf6', '#ec4899', '#3b82f6', '#f97316', '#14b8a6'];

function baseAsset(symbol) {
  return String(symbol || '').toUpperCase().split('/')[0] || 'COIN';
}

function getCoinAccent(symbol) {
  const base = baseAsset(symbol);
  return (
    COIN_ACCENTS[base] || {
      bg: 'bg-emerald-500/20',
      border: 'border-emerald-500/40',
      text: 'text-emerald-400',
      hex: '#10b981',
    }
  );
}

function fmtUsd(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtCompactUsd(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(1)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
  return `$${num.toFixed(0)}`;
}

function fmtSignedUsd(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  const sign = num > 0 ? '+' : num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtPrice(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 100) return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (num >= 1) return `$${num.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 4 })}`;
  return `$${num.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function fmtFundingPct(rate) {
  if (rate === null || rate === undefined || rate === '') return '—';
  const num = Number(rate);
  if (!Number.isFinite(num)) return '—';
  const pct = num * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(4)}%`;
}

/**
 * Lightweight inline SVG Donut showing Cash vs Open Crypto Position Weights.
 */
function AllocationDonut({ cashUsd, positions, totalEquity, isLight }) {
  const total = Number(totalEquity) > 0 ? Number(totalEquity) : 0;
  const segments = useMemo(() => {
    if (total <= 0) return [];
    const list = [];
    const cash = Math.max(0, Number(cashUsd) || 0);
    if (cash > 0) {
      list.push({
        label: 'Paper Cash',
        value: cash,
        pct: (cash / total) * 100,
        color: isLight ? '#94a3b8' : '#334155',
      });
    }
    positions.forEach((pos, idx) => {
      const val = Math.max(0, Number(pos.market_value_usd) || 0);
      if (val > 0) {
        const accent = getCoinAccent(pos.symbol);
        list.push({
          label: baseAsset(pos.symbol),
          value: val,
          pct: (val / total) * 100,
          color: accent.hex || FALLBACK_SLICE_COLORS[idx % FALLBACK_SLICE_COLORS.length],
        });
      }
    });
    return list;
  }, [cashUsd, positions, total, isLight]);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="relative w-28 h-28 shrink-0">
        <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90" aria-label="Crypto Portfolio Allocation Chart">
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="transparent"
            stroke={isLight ? '#e2e8f0' : '#1e293b'}
            strokeWidth="14"
          />
          {segments.map((seg) => {
            const dash = (seg.pct / 100) * circumference;
            const el = (
              <circle
                key={seg.label}
                cx="55"
                cy="55"
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className={`text-[9px] font-mono uppercase ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            Deployed
          </span>
          <span className="text-xs font-black font-mono">
            {total > 0 ? `${Math.max(0, 100 - Math.round(((Number(cashUsd) || 0) / total) * 100))}%` : '0%'}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-1.5 font-mono text-[11px]">
        {segments.length === 0 ? (
          <p className={isLight ? 'text-slate-500' : 'text-slate-400'}>
            Awaiting live paper portfolio balance...
          </p>
        ) : (
          segments.map((seg) => (
            <div key={seg.label} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-bold truncate">{seg.label}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>{fmtUsd(seg.value)}</span>
                <span className="font-bold w-11 text-right">{seg.pct.toFixed(1)}%</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function CryptoDeskView({
  userSession,
  theme = 'dark',
  initialSheetId = 'GLOBAL',
}) {
  const isLight = theme === 'light';
  const token = userSession?.idToken;
  const [sheetId, setSheetId] = useState(initialSheetId);

  // Live UTC clock
  const [utcNow, setUtcNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setUtcNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Backend Queries & Mutations
  const autoStatusQuery = useCryptoAutoStatus(sheetId, { token });
  const updateConfig = useUpdateCryptoAutoConfig({ token });
  const runCycle = useRunCryptoAutoCycle({ token });
  const resetAccount = useResetCryptoAutoAccount({ token });
  const placeCryptoOrder = usePlaceCryptoPaperOrder({ token });

  const autoData = autoStatusQuery.data;
  const cfg = autoData?.config || {};
  const pf = autoData?.portfolio || {};
  const positions = Array.isArray(autoData?.positions) ? autoData.positions : [];
  const trades = Array.isArray(autoData?.recent_trades) ? autoData.recent_trades : [];
  const signals = Array.isArray(autoData?.last_signals) ? autoData.last_signals : [];
  const isRunning = Boolean(cfg.enabled);

  // Sync live quotes strictly with the configured crypto universe
  const activeUniverseCsv = useMemo(() => {
    if (Array.isArray(cfg.symbols) && cfg.symbols.length > 0) {
      return cfg.symbols.join(',');
    }
    return DEFAULT_UNIVERSE;
  }, [cfg.symbols]);

  const quotesQuery = useCryptoQuotes(activeUniverseCsv, { token });
  const quotes = Array.isArray(quotesQuery.data?.quotes) ? quotesQuery.data.quotes : [];

  // Map signals & open positions by canonical symbol for visual card overlays
  const signalMap = useMemo(() => {
    const m = {};
    signals.forEach((s) => {
      if (s?.symbol) m[String(s.symbol).toUpperCase()] = s;
    });
    return m;
  }, [signals]);

  const positionMap = useMemo(() => {
    const m = {};
    positions.forEach((p) => {
      if (p?.symbol) m[String(p.symbol).toUpperCase()] = p;
    });
    return m;
  }, [positions]);

  // UI Filter & View State
  const [searchTerm, setSearchTerm] = useState('');
  const [marketFilter, setMarketFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('CARDS'); // 'CARDS' | 'TABLE'
  const [ledgerTab, setLedgerTab] = useState('positions'); // 'positions' | 'signals' | 'trades' | 'settings'
  const [notice, setNotice] = useState(null);

  // 1-Click Paper Trade Ticket State
  const [selectedSymbol, setSelectedSymbol] = useState('BTC/USDT');
  const [orderSide, setOrderSide] = useState('BUY');
  const [orderNotional, setOrderNotional] = useState('500');
  const [orderLimitPrice, setOrderLimitPrice] = useState('');
  const [orderExchange, setOrderExchange] = useState('binance');
  const [orderResult, setOrderResult] = useState(null);

  // Auto-Trader Settings Form State
  const [symbolsText, setSymbolsText] = useState(DEFAULT_UNIVERSE);
  const [autoNotional, setAutoNotional] = useState('1000');
  const [maxPositions, setMaxPositions] = useState('4');
  const [minScore, setMinScore] = useState('65');
  const [takeProfitPct, setTakeProfitPct] = useState('12');
  const [pollSeconds, setPollSeconds] = useState('300');
  const [autoExchange, setAutoExchange] = useState('binance');

  useEffect(() => {
    if (!autoData?.config) return;
    if (Array.isArray(autoData.config.symbols) && autoData.config.symbols.length > 0) {
      setSymbolsText(autoData.config.symbols.join(','));
    }
    if (autoData.config.order_notional_usd != null) setAutoNotional(String(autoData.config.order_notional_usd));
    if (autoData.config.max_positions != null) setMaxPositions(String(autoData.config.max_positions));
    if (autoData.config.min_entry_score != null) setMinScore(String(autoData.config.min_entry_score));
    if (autoData.config.take_profit_pct != null) setTakeProfitPct(String(autoData.config.take_profit_pct));
    if (autoData.config.poll_interval_seconds != null) setPollSeconds(String(autoData.config.poll_interval_seconds));
    if (autoData.config.exchange_id) setAutoExchange(String(autoData.config.exchange_id));
  }, [autoData?.config]);

  const selectedQuote = useMemo(
    () => quotes.find((q) => String(q.symbol || '').toUpperCase() === selectedSymbol.toUpperCase()) || null,
    [quotes, selectedSymbol]
  );

  const filteredQuotes = useMemo(() => {
    const q = searchTerm.trim().toUpperCase();
    return quotes.filter((item) => {
      const sym = String(item.symbol || '').toUpperCase();
      if (q && !sym.includes(q)) return false;
      const chg = Number(item.change_24h_pct);
      const hasChg = item.change_24h_pct !== null && item.change_24h_pct !== undefined && Number.isFinite(chg);
      const gateAllowed = item.funding_gate?.allowed !== false;
      if (marketFilter === 'GAINERS') return hasChg && chg > 0;
      if (marketFilter === 'LOSERS') return hasChg && chg < 0;
      if (marketFilter === 'PASS') return gateAllowed;
      if (marketFilter === 'BLOCKED') return !gateAllowed;
      if (marketFilter === 'HELD') return Boolean(positionMap[sym]);
      return true;
    });
  }, [quotes, searchTerm, marketFilter, positionMap]);

  // Handlers
  const handleSelectCoin = (quote, preferredSide = null) => {
    if (!quote?.symbol) return;
    const sym = String(quote.symbol).toUpperCase();
    setSelectedSymbol(sym);
    if (preferredSide) setOrderSide(preferredSide);
    if (quote.price !== null && quote.price !== undefined && Number.isFinite(Number(quote.price))) {
      setOrderLimitPrice(String(quote.price));
    } else {
      setOrderLimitPrice('');
    }
    setOrderResult(null);
  };

  const handleStagePositionSell = (pos) => {
    const sym = String(pos.symbol || '').toUpperCase();
    setSelectedSymbol(sym);
    setOrderSide('SELL');
    if (Number(pos.market_value_usd) > 0) {
      setOrderNotional(String(Math.round(Number(pos.market_value_usd))));
    }
    if (Number(pos.last_price) > 0) {
      setOrderLimitPrice(String(pos.last_price));
    }
    setOrderResult(null);
  };

  const handleSubmitPaperOrder = async (e) => {
    e.preventDefault();
    const cleanSymbol = selectedSymbol.trim().toUpperCase();
    const notionalVal = Number(orderNotional);
    if (!cleanSymbol || !Number.isFinite(notionalVal) || notionalVal <= 0) return;

    setOrderResult(null);
    try {
      const limitVal =
        orderLimitPrice !== '' && Number.isFinite(Number(orderLimitPrice)) && Number(orderLimitPrice) > 0
          ? Number(orderLimitPrice)
          : null;
      const res = await placeCryptoOrder.mutateAsync({
        symbol: cleanSymbol,
        side: orderSide,
        notional_usd: notionalVal,
        limit_price: limitVal,
        sheet_id: sheetId,
        exchange_id: orderExchange,
      });
      setOrderResult({ ok: true, payload: res });
    } catch (err) {
      setOrderResult({ ok: false, error: err?.message || 'Paper order submission failed.' });
    }
  };

  const handleToggleAuto = async () => {
    setNotice(null);
    try {
      const nextEnabled = !isRunning;
      await updateConfig.mutateAsync({ sheet_id: sheetId, enabled: nextEnabled });
      setNotice({
        type: 'ok',
        text: nextEnabled
          ? '24/7 Crypto Auto Paper Trader STARTED (strictly PAPER mode).'
          : '24/7 Crypto Auto Paper Trader STOPPED.',
      });
    } catch (err) {
      setNotice({ type: 'err', text: err?.message || 'Failed to toggle crypto auto trader.' });
    }
  };

  const handleRunCycle = async () => {
    setNotice(null);
    try {
      const res = await runCycle.mutateAsync({ sheet_id: sheetId, force: true });
      setNotice({
        type: res?.status === 'ok' ? 'ok' : 'warn',
        text: `Cycle complete (${res?.status || 'ok'}): ${res?.executed_trades_count ?? 0} trade(s), ${res?.signals_evaluated ?? 0} signal(s) evaluated.`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: err?.message || 'Manual crypto cycle failed.' });
    }
  };

  const handleReset = async () => {
    setNotice(null);
    try {
      await resetAccount.mutateAsync({ sheet_id: sheetId });
      setNotice({ type: 'ok', text: 'Crypto paper account reset to starting cash.' });
    } catch (err) {
      setNotice({ type: 'err', text: err?.message || 'Failed to reset paper account.' });
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setNotice(null);
    try {
      const symList = symbolsText
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
        .slice(0, 25);
      await updateConfig.mutateAsync({
        sheet_id: sheetId,
        exchange_id: autoExchange,
        symbols: symList.length > 0 ? symList : undefined,
        order_notional_usd: Number(autoNotional) || 1000,
        max_positions: Number(maxPositions) || 4,
        min_entry_score: Number(minScore) || 65,
        take_profit_pct: Number(takeProfitPct) || 12,
        poll_interval_seconds: Number(pollSeconds) || 300,
      });
      setNotice({ type: 'ok', text: '24/7 Crypto Auto Paper Trader configuration saved.' });
    } catch (err) {
      setNotice({ type: 'err', text: err?.message || 'Failed to save crypto settings.' });
    }
  };

  // Styling tokens
  const surface = isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
    : 'bg-[#0c1320] border-slate-800/90 text-slate-100';
  const subSurface = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900'
    : 'bg-[#090f1a] border-slate-800/80 text-slate-100';
  const inputClass = isLight
    ? 'bg-white border-slate-300 text-slate-900 focus:border-amber-500'
    : 'bg-[#070c14] border-slate-700 text-slate-100 focus:border-amber-400';
  const muted = isLight ? 'text-slate-500' : 'text-slate-400';

  const estPrice =
    orderLimitPrice !== '' && Number(orderLimitPrice) > 0
      ? Number(orderLimitPrice)
      : Number(selectedQuote?.price) > 0
        ? Number(selectedQuote.price)
        : 0;
  const estQty = estPrice > 0 && Number(orderNotional) > 0 ? Number(orderNotional) / estPrice : 0;
  const maxPosLimit = Math.max(1, Number(cfg.max_positions) || 4);
  const openPosCount = Number(pf.open_positions_count ?? positions.length) || 0;
  const minEntryThreshold = Number(cfg.min_entry_score) || 65;

  return (
    <main
      aria-label="Dedicated 24/7 Crypto Command Desk"
      className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 flex-1"
    >
      {/* 1. DEDICATED CRYPTO HERO COMMAND BAR (100% SEPARATED FROM STOCK MARKET TICKERS) */}
      <section className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
              <Coins className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  TITAN CRYPTO <span className="text-amber-400">24/7</span> DESK
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  ALWAYS OPEN · 24/7
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                    isRunning
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                      : isLight
                        ? 'bg-slate-100 text-slate-600 border-slate-300'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  <Bot className="w-3 h-3" />
                  {isRunning ? 'AUTO ENGINE RUNNING' : 'AUTO ENGINE STOPPED'}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  PAPER / DRY-RUN ONLY
                </span>
              </div>
              <p className={`text-xs mt-1 ${muted}`}>
                Dedicated digital-asset workspace — strictly isolated from ASX / NYSE / LSE / TSX equity tickers. Live multi-venue spot feeds, 8h perpetual funding gate, L2 OBI depth &amp; autonomous V4 paper execution.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* UTC Clock */}
            <div
              className={`px-3 py-1.5 rounded-xl border font-mono text-[11px] flex items-center gap-1.5 ${subSurface}`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>{utcNow.toISOString().replace('T', ' ').slice(0, 19)} UTC</span>
            </div>

            {/* Paper Vault Selector */}
            <select
              aria-label="Crypto Paper Vault"
              value={sheetId}
              onChange={(e) => setSheetId(e.target.value)}
              className={`px-2.5 py-1.5 rounded-xl border font-mono text-[11px] font-bold focus:outline-none ${inputClass}`}
              title="Isolated Crypto Paper Ledger Vault"
            >
              <option value="GLOBAL">Vault: GLOBAL</option>
              <option value="CRYPTO_DESK">Vault: CRYPTO_DESK</option>
            </select>

            <button
              type="button"
              onClick={handleToggleAuto}
              disabled={updateConfig.isPending}
              className={`px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold text-white flex items-center gap-1.5 transition shadow-sm disabled:opacity-50 ${
                isRunning ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {isRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isRunning ? 'Stop Auto' : 'Start Auto'}</span>
            </button>

            <button
              type="button"
              onClick={handleRunCycle}
              disabled={runCycle.isPending}
              className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50 ${
                isLight
                  ? 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
                  : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-100'
              }`}
            >
              <Zap className={`w-3.5 h-3.5 text-amber-400 ${runCycle.isPending ? 'animate-pulse' : ''}`} />
              <span>{runCycle.isPending ? 'Scanning...' : 'Run Cycle'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                quotesQuery.refetch();
                autoStatusQuery.refetch();
              }}
              disabled={quotesQuery.isFetching || autoStatusQuery.isFetching}
              aria-label="Refresh Crypto Desk"
              className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50 ${
                isLight
                  ? 'bg-white border-slate-300 hover:bg-slate-100 text-slate-700'
                  : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  quotesQuery.isFetching || autoStatusQuery.isFetching ? 'animate-spin' : ''
                }`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={resetAccount.isPending}
              title="Reset crypto paper account to starting cash"
              className={`px-2.5 py-1.5 rounded-xl border font-mono text-xs flex items-center gap-1 transition disabled:opacity-50 ${
                isLight
                  ? 'bg-white border-slate-300 hover:bg-slate-100 text-slate-600'
                  : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-300'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {(notice || autoData?.last_error) && (
          <div
            role="status"
            className={`mt-3 px-3 py-2 rounded-xl border font-mono text-xs flex items-center gap-2 ${
              notice?.type === 'err' || (!notice && autoData?.last_error)
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
            }`}
          >
            {notice?.type === 'err' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{notice?.text || autoData?.last_error}</span>
          </div>
        )}
      </section>

      {/* 2. VISUAL KPI STRIP (6 CARDS) */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className={`rounded-2xl border p-3.5 ${surface}`}>
          <span className={`text-[10px] font-mono uppercase tracking-wider ${muted}`}>Total Crypto Equity</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-lg font-black font-mono">{fmtUsd(pf.total_equity_usd)}</span>
            {pf.total_return_pct != null && (
              <span
                className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
                  Number(pf.total_return_pct) >= 0
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-rose-500/15 text-rose-400'
                }`}
              >
                {Number(pf.total_return_pct) >= 0 ? '+' : ''}
                {pf.total_return_pct}%
              </span>
            )}
          </div>
          <div className={`text-[10px] font-mono mt-1 ${muted}`}>
            Start: {fmtUsd(pf.starting_cash_usd)}
          </div>
        </div>

        <div className={`rounded-2xl border p-3.5 ${surface}`}>
          <span className={`text-[10px] font-mono uppercase tracking-wider ${muted}`}>Paper Cash / Deployed</span>
          <div className="mt-1 text-lg font-black font-mono">{fmtUsd(pf.cash_usd)}</div>
          <div className="mt-2 h-1.5 rounded-full bg-slate-800/70 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
              style={{
                width: `${
                  Number(pf.total_equity_usd) > 0
                    ? Math.min(100, Math.max(0, (Number(pf.positions_value_usd || 0) / Number(pf.total_equity_usd)) * 100))
                    : 0
                }%`,
              }}
            />
          </div>
          <div className={`text-[10px] font-mono mt-1 ${muted}`}>
            In Crypto: {fmtUsd(pf.positions_value_usd)}
          </div>
        </div>

        <div className={`rounded-2xl border p-3.5 ${surface}`}>
          <span className={`text-[10px] font-mono uppercase tracking-wider ${muted}`}>Unrealized P&amp;L</span>
          <div
            className={`mt-1 text-lg font-black font-mono ${
              Number(pf.unrealized_pnl_usd) > 0
                ? 'text-emerald-400'
                : Number(pf.unrealized_pnl_usd) < 0
                  ? 'text-rose-400'
                  : ''
            }`}
          >
            {fmtSignedUsd(pf.unrealized_pnl_usd)}
          </div>
          <div className={`text-[10px] font-mono mt-1 ${muted}`}>
            Mark-to-market live spot
          </div>
        </div>

        <div className={`rounded-2xl border p-3.5 ${surface}`}>
          <span className={`text-[10px] font-mono uppercase tracking-wider ${muted}`}>Realized P&amp;L</span>
          <div
            className={`mt-1 text-lg font-black font-mono ${
              Number(pf.realized_pnl_usd) > 0
                ? 'text-emerald-400'
                : Number(pf.realized_pnl_usd) < 0
                  ? 'text-rose-400'
                  : ''
            }`}
          >
            {fmtSignedUsd(pf.realized_pnl_usd)}
          </div>
          <div className={`text-[10px] font-mono mt-1 ${muted}`}>
            Win Rate: {pf.win_rate_pct != null ? `${pf.win_rate_pct}%` : '—'} ({pf.closed_trades_count ?? 0} closed)
          </div>
        </div>

        <div className={`rounded-2xl border p-3.5 ${surface}`}>
          <span className={`text-[10px] font-mono uppercase tracking-wider ${muted}`}>Position Slots</span>
          <div className="mt-1 text-lg font-black font-mono">
            {openPosCount} / {maxPosLimit}
          </div>
          <div className="mt-2 flex items-center gap-1">
            {Array.from({ length: Math.min(maxPosLimit, 10) }).map((_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${
                  i < openPosCount
                    ? 'bg-amber-400'
                    : isLight
                      ? 'bg-slate-200'
                      : 'bg-slate-800'
                }`}
              />
            ))}
          </div>
          <div className={`text-[10px] font-mono mt-1 ${muted}`}>
            Order size: {fmtUsd(cfg.order_notional_usd)}
          </div>
        </div>

        <div className={`rounded-2xl border p-3.5 ${surface}`}>
          <span className={`text-[10px] font-mono uppercase tracking-wider ${muted}`}>Auto Scanner Pulse</span>
          <div className="mt-1 text-lg font-black font-mono">
            #{autoData?.cycle_count ?? 0}
          </div>
          <div className={`text-[10px] font-mono mt-1 uppercase ${muted}`}>
            {cfg.exchange_id || 'binance'} · {cfg.poll_interval_seconds ?? 300}s · TP +{cfg.take_profit_pct ?? 12}%
          </div>
        </div>
      </section>

      {/* 3. MAIN WORKSPACE: LEFT 8 COLS (VISUAL CRYPTO MARKET GRID) + RIGHT 4 COLS (INSPECTOR & PAPER TICKET) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: LIVE 24/7 CRYPTO MARKET BOARD */}
        <div className={`xl:col-span-8 rounded-2xl border overflow-hidden ${surface}`}>
          {/* Filter & Search Toolbar */}
          <div
            className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
              isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800/80 bg-[#090f1a]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-400" />
              <h3 className="font-bold text-sm font-mono uppercase tracking-wide">
                Live 24/7 Crypto Universe ({filteredQuotes.length})
              </h3>
              {quotesQuery.data?.timestamp_utc && (
                <span className={`hidden sm:inline font-mono text-[10px] ${muted}`}>
                  · Feed {String(quotesQuery.data.timestamp_utc).replace('T', ' ').slice(11, 19)} UTC
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${muted}`} />
                <input
                  type="text"
                  aria-label="Filter Crypto Symbols"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter BTC, ETH, SOL..."
                  className={`pl-8 pr-2.5 py-1 rounded-lg border font-mono text-xs w-40 sm:w-44 focus:outline-none ${inputClass}`}
                />
              </div>

              <div className="flex items-center gap-1 font-mono text-[10px]">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'GAINERS', label: 'Gainers' },
                  { id: 'LOSERS', label: 'Losers' },
                  { id: 'PASS', label: 'Funding OK' },
                  { id: 'HELD', label: `Held (${positions.length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setMarketFilter(f.id)}
                    className={`px-2 py-1 rounded-lg font-bold border transition ${
                      marketFilter === f.id
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : isLight
                          ? 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div
                className={`flex items-center p-0.5 rounded-lg border ${
                  isLight ? 'bg-white border-slate-300' : 'bg-slate-950 border-slate-800'
                }`}
              >
                <button
                  type="button"
                  aria-label="Card View"
                  onClick={() => setViewMode('CARDS')}
                  className={`p-1 rounded-md transition ${
                    viewMode === 'CARDS'
                      ? 'bg-amber-500 text-slate-950'
                      : muted
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Table View"
                  onClick={() => setViewMode('TABLE')}
                  className={`p-1 rounded-md transition ${
                    viewMode === 'TABLE'
                      ? 'bg-amber-500 text-slate-950'
                      : muted
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Market Content */}
          <div className="p-4">
            {quotesQuery.isLoading ? (
              <div className={`py-12 text-center font-mono text-xs ${muted}`}>
                Loading live 24/7 crypto spot, L2 order book &amp; perpetual funding feeds...
              </div>
            ) : quotesQuery.isError ? (
              <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 font-mono text-xs text-rose-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Unable to load live crypto quotes: {quotesQuery.error?.message || 'Feed unavailable.'}</span>
              </div>
            ) : filteredQuotes.length === 0 ? (
              <div className={`py-10 text-center font-mono text-xs ${muted}`}>
                No live crypto assets match the current filter.
              </div>
            ) : viewMode === 'CARDS' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredQuotes.map((q) => {
                  const sym = String(q.symbol || '').toUpperCase();
                  const accent = getCoinAccent(sym);
                  const chg = Number(q.change_24h_pct);
                  const hasChg = q.change_24h_pct !== null && q.change_24h_pct !== undefined && Number.isFinite(chg);
                  const obiNum = Number(q.obi);
                  const hasObi = q.obi !== null && q.obi !== undefined && Number.isFinite(obiNum);
                  const obiBidPct = hasObi ? Math.round(((Math.max(-1, Math.min(1, obiNum)) + 1) / 2) * 100) : 50;
                  const fundingNum = Number(q.funding_rate_8h);
                  const hasFunding =
                    q.funding_rate_8h !== null && q.funding_rate_8h !== undefined && Number.isFinite(fundingNum);
                  const gateAllowed = q.funding_gate?.allowed !== false;
                  const isElevated = gateAllowed && hasFunding && Math.abs(fundingNum) >= 0.0005;
                  const gateLabel = !gateAllowed ? 'BLOCKED' : isElevated ? 'CAUTION' : 'PASS';
                  const isSelected = selectedSymbol.toUpperCase() === sym;
                  const heldPos = positionMap[sym];
                  const sig = signalMap[sym];

                  return (
                    <div
                      key={sym}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${sym}`}
                      onClick={() => handleSelectCoin(q)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectCoin(q);
                        }
                      }}
                      className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                        isSelected
                          ? isLight
                            ? 'border-amber-500 bg-amber-50/60 ring-1 ring-amber-400/50'
                            : 'border-amber-400/80 bg-amber-500/10 ring-1 ring-amber-400/30'
                          : isLight
                            ? 'border-slate-200 bg-white hover:border-amber-400/60 hover:shadow-md'
                            : 'border-slate-800 bg-[#090f1a] hover:border-slate-600'
                      }`}
                    >
                      {/* Top Row: Coin Avatar + Symbol + 24h Badge */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center font-mono font-black text-xs shrink-0 ${accent.bg} ${accent.border} ${accent.text}`}
                          >
                            {baseAsset(sym).slice(0, 4)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-black font-mono text-sm truncate">{sym}</span>
                              {heldPos && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                  HELD
                                </span>
                              )}
                            </div>
                            <span className={`text-[10px] font-mono uppercase ${muted}`}>
                              {q.vendor || 'spot'} · Vol {fmtCompactUsd(q.volume_24h)}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-black font-mono text-sm">{fmtPrice(q.price)}</div>
                          <div
                            className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-bold ${
                              !hasChg
                                ? muted
                                : chg >= 0
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                            }`}
                          >
                            {hasChg &&
                              (chg >= 0 ? (
                                <ArrowUpRight className="w-3 h-3" />
                              ) : (
                                <ArrowDownRight className="w-3 h-3" />
                              ))}
                            <span>{hasChg ? `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%` : '—'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Middle Visuals: L2 Order Book Imbalance Tug-of-War Bar */}
                      <div className="mt-3 space-y-1">
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className={muted}>L2 Book Pressure (OBI)</span>
                          <span
                            className={`font-bold ${
                              !hasObi
                                ? muted
                                : obiNum > 0.1
                                  ? 'text-emerald-400'
                                  : obiNum < -0.1
                                    ? 'text-rose-400'
                                    : muted
                            }`}
                          >
                            {hasObi ? `${obiNum >= 0 ? '+' : ''}${obiNum.toFixed(2)}` : '—'}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden flex bg-slate-800/80">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{ width: `${obiBidPct}%` }}
                          />
                          <div
                            className="h-full bg-rose-500 transition-all"
                            style={{ width: `${100 - obiBidPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Funding Gate + V4 Signal Score */}
                      <div className="mt-3 pt-2.5 border-t border-slate-800/50 flex items-center justify-between gap-2 font-mono text-[10px]">
                        <div className="flex items-center gap-1.5">
                          <span className={muted}>8h Fund:</span>
                          <span className="font-semibold">{fmtFundingPct(q.funding_rate_8h)}</span>
                          <span
                            title={q.funding_gate?.reason || gateLabel}
                            className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${
                              !gateAllowed
                                ? 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                                : isElevated
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                            }`}
                          >
                            {gateLabel}
                          </span>
                        </div>

                        {sig?.quant_score != null ? (
                          <span
                            className={`px-1.5 py-0.5 rounded font-bold ${
                              Number(sig.quant_score) >= minEntryThreshold
                                ? 'bg-amber-500/20 text-amber-300'
                                : isLight
                                  ? 'bg-slate-100 text-slate-600'
                                  : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            V4: {sig.quant_score}
                          </span>
                        ) : (
                          <span className={muted}>
                            {q.spread_bps != null ? `${Number(q.spread_bps).toFixed(1)} bps` : 'Live'}
                          </span>
                        )}
                      </div>

                      {/* Held Position Strip (if open) */}
                      {heldPos && (
                        <div
                          className={`mt-2 px-2 py-1 rounded-lg font-mono text-[10px] flex items-center justify-between ${
                            Number(heldPos.unrealized_pnl_usd) >= 0
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          <span>Pos: {fmtUsd(heldPos.market_value_usd)}</span>
                          <span className="font-bold">
                            {fmtSignedUsd(heldPos.unrealized_pnl_usd)} ({Number(heldPos.unrealized_pnl_pct) >= 0 ? '+' : ''}
                            {heldPos.unrealized_pnl_pct}%)
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs" aria-label="Live 24/7 Crypto Market Table">
                  <thead className={isLight ? 'bg-slate-100 text-slate-600' : 'bg-slate-950/70 text-slate-400'}>
                    <tr>
                      <th className="px-3 py-2">Asset</th>
                      <th className="px-3 py-2 text-right">Spot Price</th>
                      <th className="px-3 py-2 text-right">24h %</th>
                      <th className="px-3 py-2">8h Funding</th>
                      <th className="px-3 py-2 text-right">L2 OBI</th>
                      <th className="px-3 py-2 text-right">V4 Score</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className={isLight ? 'divide-y divide-slate-200' : 'divide-y divide-slate-800/50'}>
                    {filteredQuotes.map((q) => {
                      const sym = String(q.symbol || '').toUpperCase();
                      const chg = Number(q.change_24h_pct);
                      const hasChg = q.change_24h_pct !== null && q.change_24h_pct !== undefined && Number.isFinite(chg);
                      const obiNum = Number(q.obi);
                      const hasObi = q.obi !== null && q.obi !== undefined && Number.isFinite(obiNum);
                      const gateAllowed = q.funding_gate?.allowed !== false;
                      const sig = signalMap[sym];
                      const isSelected = selectedSymbol.toUpperCase() === sym;

                      return (
                        <tr
                          key={sym}
                          className={
                            isSelected
                              ? isLight
                                ? 'bg-amber-50'
                                : 'bg-amber-500/10'
                              : ''
                          }
                        >
                          <td className="px-3 py-2 font-bold">{sym}</td>
                          <td className="px-3 py-2 text-right font-semibold">{fmtPrice(q.price)}</td>
                          <td
                            className={`px-3 py-2 text-right font-bold ${
                              !hasChg ? muted : chg >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {hasChg ? `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%` : '—'}
                          </td>
                          <td className="px-3 py-2">
                            <span className="mr-1.5">{fmtFundingPct(q.funding_rate_8h)}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                gateAllowed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                              }`}
                            >
                              {gateAllowed ? 'PASS' : 'BLOCKED'}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right">
                            {hasObi ? `${obiNum >= 0 ? '+' : ''}${obiNum.toFixed(2)}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right">{sig?.quant_score ?? '—'}</td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => handleSelectCoin(q)}
                              className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold transition ${
                                isSelected
                                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                                  : isLight
                                    ? 'bg-white border-slate-300 text-slate-700 hover:border-amber-500'
                                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-amber-400'
                              }`}
                            >
                              {isSelected ? 'Selected' : 'Trade'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: 1-CLICK CRYPTO PAPER TRADE TICKET & ASSET SPOTLIGHT */}
        <aside className={`xl:col-span-4 rounded-2xl border overflow-hidden ${surface}`}>
          <div
            className={`px-4 py-3 border-b flex items-center justify-between ${
              isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800/80 bg-[#090f1a]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <h3 className="font-bold text-sm font-mono uppercase tracking-wide">
                Crypto Paper Trade Ticket
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
              DRY-RUN
            </span>
          </div>

          <form onSubmit={handleSubmitPaperOrder} className="p-4 space-y-4">
            {/* Selected Asset Spotlight */}
            <div className={`p-3 rounded-xl border ${subSurface}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center font-mono font-black text-xs ${
                      getCoinAccent(selectedSymbol).bg
                    } ${getCoinAccent(selectedSymbol).border} ${getCoinAccent(selectedSymbol).text}`}
                  >
                    {baseAsset(selectedSymbol).slice(0, 4)}
                  </div>
                  <div>
                    <div className="font-black font-mono text-sm">{selectedSymbol || 'BTC/USDT'}</div>
                    <div className={`text-[10px] font-mono ${muted}`}>
                      {selectedQuote?.vendor ? `${selectedQuote.vendor.toUpperCase()} LIVE` : '24/7 SPOT'}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="font-black text-base">{fmtPrice(selectedQuote?.price)}</div>
                  <div className={`text-[10px] ${muted}`}>
                    Spread: {selectedQuote?.spread_bps != null ? `${Number(selectedQuote.spread_bps).toFixed(1)} bps` : '—'}
                  </div>
                </div>
              </div>
              {selectedQuote?.funding_gate && (
                <div
                  className={`mt-2 pt-2 border-t border-slate-800/50 font-mono text-[10px] flex items-center justify-between ${
                    selectedQuote.funding_gate.allowed !== false ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  <span>8h Funding Gate: {selectedQuote.funding_gate.allowed !== false ? 'PASS' : 'BLOCKED'}</span>
                  <span className="truncate max-w-[180px]">{selectedQuote.funding_gate.reason}</span>
                </div>
              )}
            </div>

            {/* Buy / Sell Segmented Toggle */}
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Crypto Ticket Side">
              <button
                type="button"
                onClick={() => setOrderSide('BUY')}
                aria-pressed={orderSide === 'BUY'}
                className={`py-2 rounded-xl font-mono text-xs font-black border transition flex items-center justify-center gap-1.5 ${
                  orderSide === 'BUY'
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                    : isLight
                      ? 'bg-white border-slate-300 text-slate-600'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>BUY</span>
              </button>
              <button
                type="button"
                onClick={() => setOrderSide('SELL')}
                aria-pressed={orderSide === 'SELL'}
                className={`py-2 rounded-xl font-mono text-xs font-black border transition flex items-center justify-center gap-1.5 ${
                  orderSide === 'SELL'
                    ? 'bg-rose-600 text-white border-rose-500 shadow-sm'
                    : isLight
                      ? 'bg-white border-slate-300 text-slate-600'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                <span>SELL</span>
              </button>
            </div>

            {/* Symbol & Exchange */}
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className={`block text-[10px] font-mono uppercase ${muted}`}>Crypto Pair</span>
                <input
                  type="text"
                  aria-label="Crypto Ticket Symbol"
                  value={selectedSymbol}
                  onChange={(e) => setSelectedSymbol(e.target.value.toUpperCase())}
                  placeholder="BTC/USDT"
                  className={`w-full px-2.5 py-2 rounded-xl border font-mono text-xs font-bold focus:outline-none ${inputClass}`}
                />
              </label>

              <label className="space-y-1">
                <span className={`block text-[10px] font-mono uppercase ${muted}`}>Venue</span>
                <select
                  aria-label="Crypto Ticket Exchange"
                  value={orderExchange}
                  onChange={(e) => setOrderExchange(e.target.value)}
                  className={`w-full px-2.5 py-2 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
                >
                  {CRYPTO_EXCHANGES.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Notional USD + Quick Chips */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono uppercase ${muted}`}>Order Size (USD)</span>
                {estQty > 0 && (
                  <span className={`text-[10px] font-mono ${muted}`}>
                    Est. {estQty.toFixed(6)} {baseAsset(selectedSymbol)}
                  </span>
                )}
              </div>
              <input
                type="number"
                min="10"
                step="10"
                aria-label="Crypto Ticket Notional USD"
                value={orderNotional}
                onChange={(e) => setOrderNotional(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border font-mono text-sm font-bold focus:outline-none ${inputClass}`}
              />
              <div className="grid grid-cols-5 gap-1">
                {NOTIONAL_PRESETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setOrderNotional(String(amt))}
                    className={`py-1 rounded-lg border font-mono text-[10px] font-bold transition ${
                      Number(orderNotional) === amt
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    ${amt >= 1000 ? `${amt / 1000}k` : amt}
                  </button>
                ))}
              </div>
            </div>

            {/* Limit Price */}
            <label className="block space-y-1">
              <span className={`block text-[10px] font-mono uppercase ${muted}`}>
                Limit Price (Optional — blank uses live spot)
              </span>
              <input
                type="number"
                step="any"
                min="0"
                aria-label="Crypto Ticket Limit Price"
                placeholder="Live spot"
                value={orderLimitPrice}
                onChange={(e) => setOrderLimitPrice(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
              />
            </label>

            <button
              type="submit"
              disabled={placeCryptoOrder.isPending || !selectedSymbol.trim() || !(Number(orderNotional) > 0)}
              className={`w-full py-2.5 rounded-xl font-mono text-xs font-black text-white transition shadow-md disabled:opacity-50 ${
                orderSide === 'BUY'
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              {placeCryptoOrder.isPending
                ? 'Submitting Paper Order...'
                : `Submit Paper ${orderSide} ${selectedSymbol || 'CRYPTO'}`}
            </button>

            {orderResult && (
              <div
                role="status"
                className={`p-3 rounded-xl border font-mono text-[11px] space-y-1 ${
                  !orderResult.ok ||
                  String(orderResult.payload?.status || '').toUpperCase() === 'BLOCKED' ||
                  String(orderResult.payload?.order?.state || '').toUpperCase() === 'BLOCKED'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                }`}
              >
                {!orderResult.ok ? (
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>BLOCKED: {orderResult.error}</span>
                  </div>
                ) : (
                  <>
                    <div className="font-bold">
                      Order State:{' '}
                      {String(
                        orderResult.payload?.order?.state ||
                          orderResult.payload?.status ||
                          'ACCEPTED'
                      ).toUpperCase()}
                    </div>
                    <div>
                      {orderResult.payload?.message ||
                        orderResult.payload?.funding_gate?.reason ||
                        orderResult.payload?.protection?.reason ||
                        'Paper order recorded.'}
                    </div>
                  </>
                )}
              </div>
            )}
          </form>
        </aside>
      </section>

      {/* 4. VISUAL ANALYTICS ROW: PORTFOLIO EXPOSURE DONUT + V4 QUANT SIGNAL RADAR */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Portfolio Exposure Donut */}
        <div className={`rounded-2xl border p-4 ${surface}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              <h3 className="font-bold text-xs font-mono uppercase tracking-wide">
                Crypto Capital Allocation
              </h3>
            </div>
            <span className={`font-mono text-[10px] ${muted}`}>Vault: {sheetId}</span>
          </div>
          <AllocationDonut
            cashUsd={pf.cash_usd}
            positions={positions}
            totalEquity={pf.total_equity_usd}
            isLight={isLight}
          />
        </div>

        {/* V4 Quant Signal Radar Bars */}
        <div className={`rounded-2xl border p-4 ${surface}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-emerald-400" />
              <h3 className="font-bold text-xs font-mono uppercase tracking-wide">
                V4 Synaptic Signal Strength (Entry Threshold: {minEntryThreshold})
              </h3>
            </div>
            <span className={`font-mono text-[10px] ${muted}`}>
              {signals.length} evaluated
            </span>
          </div>

          {signals.length === 0 ? (
            <div className={`py-6 text-center font-mono text-xs ${muted}`}>
              No V4 crypto signals evaluated yet. Click &ldquo;Run Cycle&rdquo; or &ldquo;Start Auto&rdquo; to score live pairs.
            </div>
          ) : (
            <div className="space-y-2">
              {signals.slice(0, 8).map((sig) => {
                const score = Math.max(0, Math.min(100, Number(sig.quant_score) || 0));
                const meets = score >= minEntryThreshold;
                return (
                  <div key={sig.symbol} className="space-y-1 font-mono text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold w-20">{sig.symbol}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            sig.action === 'BUY'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : sig.action === 'SELL'
                                ? 'bg-rose-500/20 text-rose-400'
                                : isLight
                                  ? 'bg-slate-100 text-slate-600'
                                  : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {sig.action || 'HOLD'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={muted}>RSI {sig.rsi ?? '—'}</span>
                        <span className={`font-bold w-10 text-right ${meets ? 'text-amber-400' : ''}`}>
                          {sig.quant_score ?? '—'}
                        </span>
                      </div>
                    </div>
                    <div className="relative h-2 rounded-full bg-slate-800/70 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          meets
                            ? 'bg-gradient-to-r from-amber-500 to-emerald-400'
                            : 'bg-slate-500/70'
                        }`}
                        style={{ width: `${score}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-amber-300/90"
                        style={{ left: `${Math.min(99, Math.max(1, minEntryThreshold))}%` }}
                        title={`Min Entry Score: ${minEntryThreshold}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. TABBED LEDGER & AUTO-TRADER SETTINGS */}
      <section className={`rounded-2xl border overflow-hidden ${surface}`}>
        <div
          className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
            isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800/80 bg-[#090f1a]'
          }`}
        >
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'positions', label: `Open Positions (${positions.length})` },
              { id: 'signals', label: `V4 Signals (${signals.length})` },
              { id: 'trades', label: `Paper Trades (${trades.length})` },
              { id: 'settings', label: 'Auto-Trader Settings', icon: Sliders },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLedgerTab(tab.id)}
                  className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold border flex items-center gap-1.5 transition ${
                    ledgerTab === tab.id
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : isLight
                        ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          {autoData?.last_run_utc && (
            <span className={`font-mono text-[10px] ${muted}`}>
              Last Auto Scan: {String(autoData.last_run_utc).replace('T', ' ').slice(0, 19)} UTC
            </span>
          )}
        </div>

        <div className="p-4">
          {ledgerTab === 'positions' && (
            positions.length === 0 ? (
              <div className={`py-8 text-center font-mono text-xs ${muted}`}>
                No open crypto paper positions. Click a coin card to place a manual paper trade, or click &ldquo;Start Auto&rdquo; to let the 24/7 engine scan.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
                      <th className="py-2 pr-3">Symbol</th>
                      <th className="py-2 pr-3">Qty</th>
                      <th className="py-2 pr-3">Entry</th>
                      <th className="py-2 pr-3">Live Spot</th>
                      <th className="py-2 pr-3">Market Value</th>
                      <th className="py-2 pr-3">Unrealized P&amp;L</th>
                      <th className="py-2 pr-3">Exit Shield</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((pos) => (
                      <tr key={pos.symbol} className={`border-b last:border-0 ${isLight ? 'border-slate-100' : 'border-slate-800/60'}`}>
                        <td className="py-2.5 pr-3 font-bold">{pos.symbol}</td>
                        <td className="py-2.5 pr-3">{pos.qty}</td>
                        <td className="py-2.5 pr-3">{fmtPrice(pos.entry_price)}</td>
                        <td className="py-2.5 pr-3">{fmtPrice(pos.last_price)}</td>
                        <td className="py-2.5 pr-3">{fmtUsd(pos.market_value_usd)}</td>
                        <td
                          className={`py-2.5 pr-3 font-bold ${
                            Number(pos.unrealized_pnl_usd) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {fmtSignedUsd(pos.unrealized_pnl_usd)} ({Number(pos.unrealized_pnl_pct) >= 0 ? '+' : ''}
                          {pos.unrealized_pnl_pct}%)
                        </td>
                        <td className={`py-2.5 pr-3 text-[11px] ${muted}`}>{pos.last_decision || 'HOLD'}</td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleStagePositionSell(pos)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-[10px] font-bold transition"
                          >
                            Stage Sell
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {ledgerTab === 'signals' && (
            signals.length === 0 ? (
              <div className={`py-8 text-center font-mono text-xs ${muted}`}>
                No V4 crypto signals evaluated yet. Click &ldquo;Run Cycle&rdquo; to evaluate the live universe.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
                      <th className="py-2 pr-3">Symbol</th>
                      <th className="py-2 pr-3">Spot</th>
                      <th className="py-2 pr-3">V4 Score</th>
                      <th className="py-2 pr-3">RSI</th>
                      <th className="py-2 pr-3">Action</th>
                      <th className="py-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {signals.map((sig) => (
                      <tr key={sig.symbol} className={`border-b last:border-0 ${isLight ? 'border-slate-100' : 'border-slate-800/60'}`}>
                        <td className="py-2 pr-3 font-bold">{sig.symbol}</td>
                        <td className="py-2 pr-3">{fmtPrice(sig.price)}</td>
                        <td className="py-2 pr-3 font-bold">{sig.quant_score ?? '—'}</td>
                        <td className="py-2 pr-3">{sig.rsi ?? '—'}</td>
                        <td className="py-2 pr-3 font-bold">{sig.action}</td>
                        <td className={`py-2 text-[11px] ${muted}`}>{sig.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {ledgerTab === 'trades' && (
            trades.length === 0 ? (
              <div className={`py-8 text-center font-mono text-xs ${muted}`}>
                No crypto paper trades recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
                      <th className="py-2 pr-3">UTC</th>
                      <th className="py-2 pr-3">Side</th>
                      <th className="py-2 pr-3">Symbol</th>
                      <th className="py-2 pr-3">Price</th>
                      <th className="py-2 pr-3">Notional</th>
                      <th className="py-2">Realized / Trigger</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.map((tr, idx) => (
                      <tr key={`${tr.client_order_id || idx}`} className={`border-b last:border-0 ${isLight ? 'border-slate-100' : 'border-slate-800/60'}`}>
                        <td className={`py-2 pr-3 text-[11px] ${muted}`}>
                          {String(tr.timestamp_utc || '').replace('T', ' ').slice(5, 19)}
                        </td>
                        <td className={`py-2 pr-3 font-bold ${tr.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {tr.side}
                        </td>
                        <td className="py-2 pr-3 font-bold">{tr.symbol}</td>
                        <td className="py-2 pr-3">{fmtPrice(tr.price)}</td>
                        <td className="py-2 pr-3">{fmtUsd(tr.notional_usd)}</td>
                        <td className="py-2 text-[11px]">
                          {tr.realized_pnl_usd != null ? `${fmtSignedUsd(tr.realized_pnl_usd)} · ` : ''}
                          <span className={muted}>{tr.decision}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {ledgerTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <label className="space-y-1">
                  <span className={`block text-[10px] font-mono uppercase ${muted}`}>Order Size ($)</span>
                  <input
                    type="number"
                    min="10"
                    step="50"
                    aria-label="Crypto Auto Order Size"
                    value={autoNotional}
                    onChange={(e) => setAutoNotional(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
                  />
                </label>
                <label className="space-y-1">
                  <span className={`block text-[10px] font-mono uppercase ${muted}`}>Max Positions</span>
                  <input
                    type="number"
                    min="1"
                    max="25"
                    aria-label="Crypto Auto Max Positions"
                    value={maxPositions}
                    onChange={(e) => setMaxPositions(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
                  />
                </label>
                <label className="space-y-1">
                  <span className={`block text-[10px] font-mono uppercase ${muted}`}>Min V4 Score</span>
                  <input
                    type="number"
                    min="10"
                    max="99"
                    aria-label="Crypto Auto Min V4 Score"
                    value={minScore}
                    onChange={(e) => setMinScore(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
                  />
                </label>
                <label className="space-y-1">
                  <span className={`block text-[10px] font-mono uppercase ${muted}`}>Take-Profit (%)</span>
                  <input
                    type="number"
                    min="2"
                    max="200"
                    aria-label="Crypto Auto Take Profit"
                    value={takeProfitPct}
                    onChange={(e) => setTakeProfitPct(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
                  />
                </label>
                <label className="space-y-1">
                  <span className={`block text-[10px] font-mono uppercase ${muted}`}>Interval (sec)</span>
                  <input
                    type="number"
                    min="60"
                    max="3600"
                    step="30"
                    aria-label="Crypto Auto Interval"
                    value={pollSeconds}
                    onChange={(e) => setPollSeconds(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
                  />
                </label>
                <label className="space-y-1">
                  <span className={`block text-[10px] font-mono uppercase ${muted}`}>Exchange</span>
                  <select
                    aria-label="Crypto Auto Exchange"
                    value={autoExchange}
                    onChange={(e) => setAutoExchange(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
                  >
                    {CRYPTO_EXCHANGES.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="Crypto Universe Symbols"
                  value={symbolsText}
                  onChange={(e) => setSymbolsText(e.target.value.toUpperCase())}
                  placeholder="BTC/USDT,ETH/USDT,SOL/USDT..."
                  className={`flex-1 min-w-[240px] px-3 py-2 rounded-xl border font-mono text-xs focus:outline-none ${inputClass}`}
                />
                <button
                  type="submit"
                  disabled={updateConfig.isPending}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-xs font-black transition disabled:opacity-50"
                >
                  {updateConfig.isPending ? 'Saving...' : 'Save Auto Settings'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
