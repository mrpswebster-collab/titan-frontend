import React, { useMemo, useState } from 'react';
import {
  Globe2,
  ShieldCheck,
  RefreshCw,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  XCircle,
} from 'lucide-react';
import {
  useCfdQuotes,
  useCfdStatus,
  usePlaceCfdPaperOrder,
  useCloseCfdPosition,
  useResetCfdAccount,
} from '../hooks';
import CfdAutoPaperPanel from './copilot/CfdAutoPaperPanel';

const CATEGORIES = [
  { id: 'ALL', label: 'All Markets' },
  { id: 'FOREX', label: 'Forex (30:1)' },
  { id: 'COMMODITIES', label: 'Commodities (20:1 / 10:1)' },
  { id: 'SHARES', label: 'Shares (5:1)' },
  { id: 'INDICES', label: 'Indices (20:1)' },
];

const MARGIN_PRESETS_AUD = [250, 500, 1000, 2500];

const CATEGORY_BADGES = {
  FOREX: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  COMMODITIES: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  SHARES: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  INDICES: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
};

function fmtAud(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `A$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtSignedAud(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  const sign = num > 0 ? '+' : num < 0 ? '-' : '';
  return `${sign}A$${Math.abs(num).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtPx(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 100) return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (num >= 5) return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return num.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 5 });
}

export default function CfdDeskView({ userSession, theme = 'dark' }) {
  const isLight = theme === 'light';
  const token = userSession?.token || '';
  const sheetId = userSession?.sheet_id || userSession?.sheetId || 'GLOBAL';

  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedTicker, setSelectedTicker] = useState('AUD/USD');
  const [orderSide, setOrderSide] = useState('BUY');
  const [marginAud, setMarginAud] = useState(500);
  const [leverage, setLeverage] = useState(20);
  const [banner, setBanner] = useState(null);

  const quotesQuery = useCfdQuotes(category, { token, enabled: true });
  const statusQuery = useCfdStatus(sheetId, { token, enabled: true });
  const placeOrderMut = usePlaceCfdPaperOrder({ token });
  const closePosMut = useCloseCfdPosition({ token });
  const resetMut = useResetCfdAccount({ token });

  const quotes = useMemo(() => quotesQuery.data?.quotes || [], [quotesQuery.data]);
  const account = statusQuery.data?.account || {};
  const positions = statusQuery.data?.positions || [];
  const trades = statusQuery.data?.trades || [];

  const filteredQuotes = useMemo(() => {
    const q = search.trim().toUpperCase();
    if (!q) return quotes;
    return quotes.filter(
      (item) =>
        String(item.ticker || '').toUpperCase().includes(q) ||
        String(item.name || '').toUpperCase().includes(q) ||
        String(item.epic || '').toUpperCase().includes(q)
    );
  }, [quotes, search]);

  const activeInstrument = useMemo(() => {
    return (
      quotes.find((q) => q.ticker === selectedTicker) ||
      filteredQuotes[0] || {
        ticker: selectedTicker,
        name: selectedTicker,
        category: 'FOREX',
        epic: 'CS.D.AUDUSD.MINI.IP',
        price: 0.652,
        bid: 0.6519,
        ask: 0.6521,
        asic_max_leverage: 30,
        overnight_swap_annual_pct: 2.5,
        fx_rate_to_aud: 1.5385,
      }
    );
  }, [quotes, filteredQuotes, selectedTicker]);

  const maxLev = Number(activeInstrument?.asic_max_leverage) || 5;
  const effectiveLev = Math.min(Math.max(1, Number(leverage) || 1), maxLev);
  const estNotionalAud = (Number(marginAud) || 0) * effectiveLev;

  const handleSelectInstrument = (item, side = null) => {
    setSelectedTicker(item.ticker);
    if (side) setOrderSide(side);
    const cap = Number(item.asic_max_leverage) || 5;
    if (leverage > cap) setLeverage(cap);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setBanner(null);
    try {
      const res = await placeOrderMut.mutateAsync({
        sheet_id: sheetId,
        ticker: activeInstrument.ticker,
        side: orderSide,
        margin_aud: Number(marginAud),
        leverage: effectiveLev,
      });
      const dir = orderSide === 'BUY' ? 'LONG' : 'SHORT';
      setBanner({
        type: 'success',
        text: `PAPER ${dir} ${activeInstrument.ticker} filled @ ${fmtPx(res?.trade?.price)} (${fmtAud(res?.trade?.margin_aud)} margin, ${res?.trade?.leverage}x ASIC cap).`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err?.message || 'Could not submit paper CFD order.',
      });
    }
  };

  const handleClosePosition = async (ticker) => {
    setBanner(null);
    try {
      const res = await closePosMut.mutateAsync({ sheet_id: sheetId, ticker });
      const pnl = res?.closed_trade?.realized_pnl_aud ?? 0;
      setBanner({
        type: 'success',
        text: `Closed ${ticker} paper CFD position • Realized P&L: ${fmtSignedAud(pnl)}.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err?.message || `Failed to close ${ticker}.`,
      });
    }
  };

  const handleReset = async () => {
    setBanner(null);
    try {
      await resetMut.mutateAsync({ sheet_id: sheetId, starting_cash_aud: 25000 });
      setBanner({ type: 'success', text: 'AUD CFD paper account reset to A$25,000.00.' });
    } catch (err) {
      setBanner({ type: 'error', text: err?.message || 'Reset failed.' });
    }
  };

  const cardCls = isLight
    ? 'bg-white border border-slate-200 text-slate-900'
    : 'bg-slate-900/80 border border-slate-800 text-slate-100';
  const mutedCls = isLight ? 'text-slate-500' : 'text-slate-400';

  const usedPct =
    Number(account.total_equity_aud) > 0
      ? Math.min(100, Math.round(((Number(account.used_margin_aud) || 0) / Number(account.total_equity_aud)) * 100))
      : 0;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 pb-24 space-y-5">
      {/* HEADER BANNER */}
      <div className={`rounded-2xl p-4 sm:p-5 ${cardCls} flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4`}>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono bg-sky-500/15 text-sky-400 border border-sky-500/30">
              <Globe2 className="w-3.5 h-3.5" />
              IG MARKETS AUSTRALIA (ASIC)
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              PAPER ONLY • ZERO REAL MONEY (AUD)
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            AUD CFD Command Desk — Shares, Forex &amp; Commodities
          </h2>
          <p className={`text-xs sm:text-sm ${mutedCls}`}>
            Two-way LONG/SHORT paper simulation settled in Australian Dollars with ASIC retail leverage caps (30:1 FX • 20:1 Gold/Indices • 10:1 Commodities • 5:1 Shares).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              quotesQuery.refetch();
              statusQuery.refetch();
            }}
            className="px-3 py-2 rounded-xl text-xs font-bold font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${quotesQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={resetMut.isPending}
            className="px-3 py-2 rounded-xl text-xs font-bold font-mono bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset A$25K
          </button>
        </div>
      </div>

      {/* STATUS BANNER */}
      {banner && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-mono flex items-center gap-2 border ${
            banner.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* AUD ACCOUNT KPI STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className={`rounded-xl p-3.5 ${cardCls}`}>
          <div className={`text-[10px] font-mono uppercase ${mutedCls}`}>Total Equity (AUD)</div>
          <div className="text-lg font-black font-mono mt-1">{fmtAud(account.total_equity_aud ?? 25000)}</div>
          <div className={`text-[11px] font-mono ${(account.total_return_pct || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {(account.total_return_pct || 0) >= 0 ? '+' : ''}{(account.total_return_pct || 0).toFixed(2)}% vs start
          </div>
        </div>

        <div className={`rounded-xl p-3.5 ${cardCls}`}>
          <div className={`text-[10px] font-mono uppercase ${mutedCls}`}>Free Margin (AUD)</div>
          <div className="text-lg font-black font-mono mt-1">{fmtAud(account.free_margin_aud ?? 25000)}</div>
          <div className={`text-[11px] font-mono ${mutedCls}`}>Available to deploy</div>
        </div>

        <div className={`rounded-xl p-3.5 ${cardCls}`}>
          <div className={`text-[10px] font-mono uppercase ${mutedCls}`}>Used Margin (AUD)</div>
          <div className="text-lg font-black font-mono mt-1">{fmtAud(account.used_margin_aud ?? 0)}</div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5">
            <div className="h-full bg-sky-400 rounded-full" style={{ width: `${usedPct}%` }} />
          </div>
        </div>

        <div className={`rounded-xl p-3.5 ${cardCls}`}>
          <div className={`text-[10px] font-mono uppercase ${mutedCls}`}>Unrealized P&amp;L</div>
          <div
            className={`text-lg font-black font-mono mt-1 ${
              (account.unrealized_pnl_aud || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {fmtSignedAud(account.unrealized_pnl_aud ?? 0)}
          </div>
          <div className={`text-[11px] font-mono ${mutedCls}`}>{positions.length} open CFD(s)</div>
        </div>

        <div className={`rounded-xl p-3.5 ${cardCls} col-span-2 sm:col-span-1`}>
          <div className={`text-[10px] font-mono uppercase ${mutedCls}`}>Realized P&amp;L</div>
          <div
            className={`text-lg font-black font-mono mt-1 ${
              (account.realized_pnl_aud || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {fmtSignedAud(account.realized_pnl_aud ?? 0)}
          </div>
          <div className={`text-[11px] font-mono ${mutedCls}`}>
            Margin Lvl: {account.margin_level_pct >= 999 ? '∞' : `${account.margin_level_pct}%`}
          </div>
        </div>
      </div>

      {/* AUTONOMOUS AUD CFD STRATEGY BOT PANEL */}
      <CfdAutoPaperPanel sheetId={sheetId} token={token} isLight={isLight} />

      {/* MAIN GRID: WATCHLIST (LEFT) + AUD ORDER TICKET (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* WATCHLIST */}
        <div className={`lg:col-span-8 rounded-2xl p-4 ${cardCls} space-y-3`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono transition ${
                    category === c.id
                      ? 'bg-sky-500 text-slate-950'
                      : isLight
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter ticker or EPIC..."
                className={`pl-8 pr-3 py-1.5 rounded-lg text-xs font-mono border outline-none ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-900'
                    : 'bg-slate-950 border-slate-700 text-slate-100'
                }`}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'} text-[10px] uppercase`}>
                  <th className="py-2 pr-2">Instrument</th>
                  <th className="py-2 px-2">Bid / Ask</th>
                  <th className="py-2 px-2">ASIC Cap</th>
                  <th className="py-2 px-2">Swap/yr</th>
                  <th className="py-2 pl-2 text-right">Paper Action</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isLight ? 'divide-slate-100' : 'divide-slate-800/70'}`}>
                {filteredQuotes.map((item) => {
                  const isSel = item.ticker === activeInstrument.ticker;
                  return (
                    <tr
                      key={item.ticker}
                      onClick={() => handleSelectInstrument(item)}
                      className={`cursor-pointer transition ${
                        isSel
                          ? isLight
                            ? 'bg-sky-50'
                            : 'bg-sky-500/10'
                          : isLight
                          ? 'hover:bg-slate-50'
                          : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2.5 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{item.ticker}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] border ${CATEGORY_BADGES[item.category] || ''}`}>
                            {item.category}
                          </span>
                        </div>
                        <div className={`text-[10px] ${mutedCls} truncate max-w-[200px]`}>
                          {item.name} • {item.epic}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className="font-bold">
                          {fmtPx(item.bid)} <span className={mutedCls}>/</span> {fmtPx(item.ask)}
                        </div>
                        <div className={`text-[10px] ${mutedCls}`}>
                          {item.quote_currency} • {item.spread_bps} bps
                        </div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className="font-bold text-sky-400">{item.asic_max_leverage}:1</span>
                        <div className={`text-[10px] ${mutedCls}`}>{item.margin_rate_pct}% mgn</div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap text-amber-400">
                        {item.overnight_swap_annual_pct}%
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectInstrument(item, 'BUY');
                            }}
                            className="px-2 py-1 rounded-md text-[10px] font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30"
                          >
                            LONG
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectInstrument(item, 'SELL');
                            }}
                            className="px-2 py-1 rounded-md text-[10px] font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30"
                          >
                            SHORT
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredQuotes.length === 0 && (
                  <tr>
                    <td colSpan={5} className={`py-8 text-center ${mutedCls}`}>
                      No CFD instruments match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* AUD PAPER ORDER TICKET */}
        <form onSubmit={handleSubmitOrder} className={`lg:col-span-4 rounded-2xl p-4 ${cardCls} space-y-4 h-fit`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-[10px] font-mono uppercase ${mutedCls}`}>AUD Paper Order Ticket</div>
              <div className="text-lg font-black font-mono">{activeInstrument.ticker}</div>
              <div className={`text-[10px] font-mono ${mutedCls}`}>{activeInstrument.epic}</div>
            </div>
            <span className="px-2 py-1 rounded-lg text-[10px] font-bold font-mono bg-sky-500/15 text-sky-400 border border-sky-500/30">
              Max {maxLev}:1
            </span>
          </div>

          {/* LONG / SHORT TOGGLE */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOrderSide('BUY')}
              className={`py-2.5 rounded-xl font-bold font-mono text-xs flex items-center justify-center gap-1.5 border transition ${
                orderSide === 'BUY'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              LONG {fmtPx(activeInstrument.ask)}
            </button>
            <button
              type="button"
              onClick={() => setOrderSide('SELL')}
              className={`py-2.5 rounded-xl font-bold font-mono text-xs flex items-center justify-center gap-1.5 border transition ${
                orderSide === 'SELL'
                  ? 'bg-rose-500 text-white border-rose-400'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
              }`}
            >
              <TrendingDown className="w-4 h-4" />
              SHORT {fmtPx(activeInstrument.bid)}
            </button>
          </div>

          {/* AUD MARGIN INPUT + PRESETS */}
          <div className="space-y-1.5">
            <label className={`text-[11px] font-mono uppercase ${mutedCls}`}>
              Margin to Allocate (AUD)
            </label>
            <input
              type="number"
              min="50"
              step="50"
              value={marginAud}
              onChange={(e) => setMarginAud(Number(e.target.value))}
              className={`w-full px-3 py-2 rounded-xl font-mono text-sm font-bold border outline-none ${
                isLight
                  ? 'bg-slate-50 border-slate-300 text-slate-900'
                  : 'bg-slate-950 border-slate-700 text-slate-100'
              }`}
            />
            <div className="grid grid-cols-4 gap-1.5">
              {MARGIN_PRESETS_AUD.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setMarginAud(amt)}
                  className={`py-1 rounded-lg text-[10px] font-bold font-mono border ${
                    Number(marginAud) === amt
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : isLight
                      ? 'bg-slate-100 text-slate-700 border-slate-200'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  A${amt}
                </button>
              ))}
            </div>
          </div>

          {/* LEVERAGE SLIDER (CLAMPED TO ASIC CAP) */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono">
              <span className={mutedCls}>Leverage (ASIC Capped)</span>
              <span className="font-bold text-sky-400">{effectiveLev}x / {maxLev}x</span>
            </div>
            <input
              type="range"
              min="1"
              max={maxLev}
              step="1"
              value={effectiveLev}
              onChange={(e) => setLeverage(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </div>

          {/* PREVIEW BOX */}
          <div className={`rounded-xl p-3 font-mono text-xs space-y-1 ${isLight ? 'bg-slate-50 border border-slate-200' : 'bg-slate-950/70 border border-slate-800'}`}>
            <div className="flex justify-between">
              <span className={mutedCls}>Notional Exposure (AUD)</span>
              <span className="font-bold">{fmtAud(estNotionalAud)}</span>
            </div>
            <div className="flex justify-between">
              <span className={mutedCls}>Est. Overnight Swap</span>
              <span className="text-amber-400">{activeInstrument.overnight_swap_annual_pct}% / yr</span>
            </div>
            <div className="flex justify-between">
              <span className={mutedCls}>Mode</span>
              <span className="text-emerald-400 font-bold">DEMO / PAPER ONLY</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placeOrderMut.isPending}
            className={`w-full py-3 rounded-xl font-black font-mono text-xs tracking-wide transition ${
              orderSide === 'BUY'
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'bg-rose-500 hover:bg-rose-400 text-white'
            }`}
          >
            {placeOrderMut.isPending
              ? 'ROUTING PAPER ORDER...'
              : `SUBMIT PAPER ${orderSide === 'BUY' ? 'LONG' : 'SHORT'} ${activeInstrument.ticker}`}
          </button>
        </form>
      </div>

      {/* OPEN POSITIONS + RECENT FILLS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-7 rounded-2xl p-4 ${cardCls} space-y-3`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black font-mono flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" />
              Open AUD CFD Positions ({positions.length})
            </h3>
          </div>
          {positions.length === 0 ? (
            <div className={`py-6 text-center text-xs font-mono ${mutedCls}`}>
              No open CFD paper positions. Pick an instrument above to open a LONG or SHORT position.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'} text-[10px] uppercase`}>
                    <th className="py-2">Ticker</th>
                    <th className="py-2">Dir</th>
                    <th className="py-2">Entry / Mark</th>
                    <th className="py-2">Margin</th>
                    <th className="py-2">Unrealized P&amp;L</th>
                    <th className="py-2 text-right">Close</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isLight ? 'divide-slate-100' : 'divide-slate-800/70'}`}>
                  {positions.map((pos) => (
                    <tr key={pos.ticker}>
                      <td className="py-2 font-bold">
                        {pos.ticker}
                        <div className={`text-[10px] font-normal ${mutedCls}`}>{pos.leverage}x • {pos.qty} units</div>
                      </td>
                      <td className="py-2">
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            pos.direction === 'LONG'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {pos.direction === 'LONG' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                          {pos.direction}
                        </span>
                      </td>
                      <td className="py-2">
                        {fmtPx(pos.entry_price)} → {fmtPx(pos.mark_price)}
                      </td>
                      <td className="py-2">{fmtAud(pos.margin_aud)}</td>
                      <td className={`py-2 font-bold ${(pos.unrealized_pnl_aud || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {fmtSignedAud(pos.unrealized_pnl_aud)} ({pos.unrealized_pnl_pct}%)
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleClosePosition(pos.ticker)}
                          disabled={closePosMut.isPending}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3 h-3" />
                          Close
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`lg:col-span-5 rounded-2xl p-4 ${cardCls} space-y-3`}>
          <h3 className="text-sm font-black font-mono">Recent Paper Fills ({trades.length})</h3>
          {trades.length === 0 ? (
            <div className={`py-6 text-center text-xs font-mono ${mutedCls}`}>
              No paper CFD fills recorded yet.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {trades.map((tr) => (
                <div
                  key={tr.trade_id}
                  className={`p-2.5 rounded-xl font-mono text-[11px] flex items-center justify-between border ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div>
                    <span className="font-bold">{tr.action}</span> {tr.ticker} @ {fmtPx(tr.price)}
                    <div className={`text-[10px] ${mutedCls}`}>
                      {tr.leverage}x • Margin {fmtAud(tr.margin_aud)}
                    </div>
                  </div>
                  {tr.action.startsWith('CLOSE') && (
                    <span className={`font-bold ${(tr.realized_pnl_aud || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {fmtSignedAud(tr.realized_pnl_aud)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
