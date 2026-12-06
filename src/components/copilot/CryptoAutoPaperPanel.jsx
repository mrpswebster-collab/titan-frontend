import React, { useEffect, useState } from 'react';
import { Bot, Play, Square, RefreshCw, RotateCcw, ShieldCheck, AlertTriangle } from 'lucide-react';
import {
  useCryptoAutoStatus,
  useUpdateCryptoAutoConfig,
  useRunCryptoAutoCycle,
  useResetCryptoAutoAccount,
} from '../../hooks';

const EXCHANGES = ['binance', 'kraken', 'bybit'];

function fmtUsd(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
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

export default function CryptoAutoPaperPanel({
  sheetId = 'GLOBAL',
  token,
  isLight = false,
}) {
  const statusQuery = useCryptoAutoStatus(sheetId, { token });
  const updateConfig = useUpdateCryptoAutoConfig({ token });
  const runCycle = useRunCryptoAutoCycle({ token });
  const resetAccount = useResetCryptoAutoAccount({ token });

  const [symbolsText, setSymbolsText] = useState(
    'BTC/USDT,ETH/USDT,SOL/USDT,XRP/USDT,DOGE/USDT,ADA/USDT,AVAX/USDT,LINK/USDT'
  );
  const [orderNotional, setOrderNotional] = useState('1000');
  const [maxPositions, setMaxPositions] = useState('4');
  const [minScore, setMinScore] = useState('65');
  const [takeProfitPct, setTakeProfitPct] = useState('12');
  const [pollSeconds, setPollSeconds] = useState('300');
  const [exchangeId, setExchangeId] = useState('binance');
  const [activeTab, setActiveTab] = useState('positions');
  const [notice, setNotice] = useState(null);

  const data = statusQuery.data;
  const cfg = data?.config || {};
  const pf = data?.portfolio || {};
  const positions = Array.isArray(data?.positions) ? data.positions : [];
  const trades = Array.isArray(data?.recent_trades) ? data.recent_trades : [];
  const signals = Array.isArray(data?.last_signals) ? data.last_signals : [];
  const isRunning = Boolean(cfg.enabled);

  useEffect(() => {
    if (!data?.config) return;
    if (Array.isArray(data.config.symbols) && data.config.symbols.length > 0) {
      setSymbolsText(data.config.symbols.join(','));
    }
    if (data.config.order_notional_usd != null) setOrderNotional(String(data.config.order_notional_usd));
    if (data.config.max_positions != null) setMaxPositions(String(data.config.max_positions));
    if (data.config.min_entry_score != null) setMinScore(String(data.config.min_entry_score));
    if (data.config.take_profit_pct != null) setTakeProfitPct(String(data.config.take_profit_pct));
    if (data.config.poll_interval_seconds != null) setPollSeconds(String(data.config.poll_interval_seconds));
    if (data.config.exchange_id) setExchangeId(String(data.config.exchange_id));
  }, [data?.config]);

  const cardClass = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900'
    : 'bg-slate-900/70 border-slate-800 text-slate-100';
  const inputClass = isLight
    ? 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600'
    : 'bg-slate-950 border-slate-700 text-slate-100 focus:border-emerald-500';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';

  const handleToggleRunning = async () => {
    setNotice(null);
    try {
      const nextEnabled = !isRunning;
      await updateConfig.mutateAsync({
        sheet_id: sheetId,
        enabled: nextEnabled,
      });
      setNotice({
        type: 'ok',
        text: nextEnabled
          ? '24/7 Crypto Auto Paper Trader STARTED (strictly PAPER mode).'
          : '24/7 Crypto Auto Paper Trader STOPPED.',
      });
    } catch (err) {
      setNotice({ type: 'err', text: err?.message || 'Failed to toggle auto trader.' });
    }
  };

  const handleSaveConfig = async (e) => {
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
        exchange_id: exchangeId,
        symbols: symList.length > 0 ? symList : undefined,
        order_notional_usd: Number(orderNotional) || 1000,
        max_positions: Number(maxPositions) || 4,
        min_entry_score: Number(minScore) || 65,
        take_profit_pct: Number(takeProfitPct) || 12,
        poll_interval_seconds: Number(pollSeconds) || 300,
      });
      setNotice({ type: 'ok', text: 'Crypto Auto Paper Trader configuration saved.' });
    } catch (err) {
      setNotice({ type: 'err', text: err?.message || 'Failed to save configuration.' });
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
      setNotice({ type: 'err', text: err?.message || 'Manual cycle failed.' });
    }
  };

  const handleReset = async () => {
    setNotice(null);
    try {
      await resetAccount.mutateAsync({ sheet_id: sheetId });
      setNotice({ type: 'ok', text: 'Paper account reset to starting cash.' });
    } catch (err) {
      setNotice({ type: 'err', text: err?.message || 'Reset failed.' });
    }
  };

  return (
    <div className={`rounded-xl border overflow-hidden ${cardClass}`}>
      {/* Header */}
      <div
        className={`px-3 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
          isLight ? 'border-slate-200 bg-white' : 'border-slate-800 bg-slate-950/60'
        }`}
      >
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-emerald-500" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold uppercase text-[11px] font-mono">
                24/7 Automatic Crypto Paper Trader
              </span>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border ${
                  isRunning
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : isLight
                      ? 'bg-slate-100 text-slate-600 border-slate-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {isRunning ? 'AUTO RUNNING' : 'STOPPED'}
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                <ShieldCheck className="w-3 h-3" />
                PAPER ONLY
              </span>
            </div>
            <p className={`text-[10px] ${mutedText}`}>
              Titan V4 Synaptic Math + 8h Funding Gate + Rule 20 Anti-Churn ATR Exit Shield · Isolated to {sheetId}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleRunning}
            disabled={updateConfig.isPending}
            className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold text-white flex items-center gap-1.5 transition disabled:opacity-50 ${
              isRunning ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            {isRunning ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isRunning ? 'Stop Auto' : 'Start Auto'}</span>
          </button>

          <button
            type="button"
            onClick={handleRunCycle}
            disabled={runCycle.isPending}
            className={`px-2.5 py-1.5 rounded-lg border font-mono text-[11px] font-bold flex items-center gap-1 transition disabled:opacity-50 ${
              isLight
                ? 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
                : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-100'
            }`}
          >
            <RefreshCw className={`w-3 h-3 ${runCycle.isPending ? 'animate-spin' : ''}`} />
            <span>{runCycle.isPending ? 'Scanning...' : 'Run Cycle Now'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={resetAccount.isPending}
            title="Reset paper account to starting cash"
            className={`px-2 py-1.5 rounded-lg border font-mono text-[11px] flex items-center gap-1 transition disabled:opacity-50 ${
              isLight
                ? 'bg-white border-slate-300 hover:bg-slate-100 text-slate-700'
                : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-300'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div
        className={`grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 border-b font-mono ${
          isLight ? 'border-slate-200 bg-slate-50/60' : 'border-slate-800 bg-slate-950/30'
        }`}
      >
        <div>
          <span className={`block text-[10px] ${mutedText}`}>Total Equity</span>
          <span className="font-bold text-xs">{fmtUsd(pf.total_equity_usd)}</span>
        </div>
        <div>
          <span className={`block text-[10px] ${mutedText}`}>Paper Cash</span>
          <span className="font-bold text-xs">{fmtUsd(pf.cash_usd)}</span>
        </div>
        <div>
          <span className={`block text-[10px] ${mutedText}`}>Unrealized P&amp;L</span>
          <span
            className={`font-bold text-xs ${
              Number(pf.unrealized_pnl_usd) > 0
                ? 'text-emerald-500'
                : Number(pf.unrealized_pnl_usd) < 0
                  ? 'text-rose-500'
                  : ''
            }`}
          >
            {fmtSignedUsd(pf.unrealized_pnl_usd)}
          </span>
        </div>
        <div>
          <span className={`block text-[10px] ${mutedText}`}>Realized P&amp;L</span>
          <span
            className={`font-bold text-xs ${
              Number(pf.realized_pnl_usd) > 0
                ? 'text-emerald-500'
                : Number(pf.realized_pnl_usd) < 0
                  ? 'text-rose-500'
                  : ''
            }`}
          >
            {fmtSignedUsd(pf.realized_pnl_usd)}
          </span>
        </div>
        <div>
          <span className={`block text-[10px] ${mutedText}`}>Return / Win%</span>
          <span className="font-bold text-xs">
            {pf.total_return_pct != null ? `${Number(pf.total_return_pct) >= 0 ? '+' : ''}${pf.total_return_pct}%` : '—'}
            {pf.win_rate_pct != null ? ` · ${pf.win_rate_pct}%` : ''}
          </span>
        </div>
        <div>
          <span className={`block text-[10px] ${mutedText}`}>Positions / Cycles</span>
          <span className="font-bold text-xs">
            {pf.open_positions_count ?? 0}/{cfg.max_positions ?? 4} · #{data?.cycle_count ?? 0}
          </span>
        </div>
      </div>

      {/* Feedback Banner */}
      {(notice || data?.last_error) && (
        <div
          role="status"
          className={`mx-3 mt-2.5 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] flex items-center gap-2 ${
            notice?.type === 'err' || (!notice && data?.last_error)
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
          }`}
        >
          {notice?.type === 'err' && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
          <span>{notice?.text || data?.last_error}</span>
        </div>
      )}

      {/* Strategy Config Form */}
      <form onSubmit={handleSaveConfig} className="p-3 border-b border-slate-800/40 space-y-2">
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Order Size ($)</span>
            <input
              type="number"
              min="10"
              step="50"
              aria-label="Auto Order Notional USD"
              value={orderNotional}
              onChange={(e) => setOrderNotional(e.target.value)}
              className={`w-full px-2 py-1 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Max Positions</span>
            <input
              type="number"
              min="1"
              max="25"
              aria-label="Auto Max Positions"
              value={maxPositions}
              onChange={(e) => setMaxPositions(e.target.value)}
              className={`w-full px-2 py-1 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Min V4 Score</span>
            <input
              type="number"
              min="10"
              max="99"
              aria-label="Auto Min Quant Score"
              value={minScore}
              onChange={(e) => setMinScore(e.target.value)}
              className={`w-full px-2 py-1 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Take-Profit (%)</span>
            <input
              type="number"
              min="2"
              max="200"
              aria-label="Auto Take Profit Pct"
              value={takeProfitPct}
              onChange={(e) => setTakeProfitPct(e.target.value)}
              className={`w-full px-2 py-1 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Interval (sec)</span>
            <input
              type="number"
              min="60"
              max="3600"
              step="30"
              aria-label="Auto Poll Interval Seconds"
              value={pollSeconds}
              onChange={(e) => setPollSeconds(e.target.value)}
              className={`w-full px-2 py-1 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Exchange</span>
            <select
              aria-label="Auto Crypto Exchange"
              value={exchangeId}
              onChange={(e) => setExchangeId(e.target.value)}
              className={`w-full px-2 py-1 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            >
              {EXCHANGES.map((ex) => (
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
            aria-label="Auto Crypto Symbols"
            value={symbolsText}
            onChange={(e) => setSymbolsText(e.target.value.toUpperCase())}
            placeholder="BTC/USDT,ETH/USDT,SOL/USDT..."
            className={`flex-1 min-w-[200px] px-2.5 py-1 rounded-lg border font-mono text-[11px] focus:outline-none ${inputClass}`}
          />
          <button
            type="submit"
            disabled={updateConfig.isPending}
            className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[11px] font-bold transition disabled:opacity-50"
          >
            {updateConfig.isPending ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Tabs: Open Positions / Last Signals / Recent Trades */}
      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {[
              { id: 'positions', label: `Positions (${positions.length})` },
              { id: 'signals', label: `Signals (${signals.length})` },
              { id: 'trades', label: `Paper Trades (${trades.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-md font-mono text-[10px] font-bold border transition ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : isLight
                      ? 'bg-white border-slate-300 text-slate-700'
                      : 'bg-slate-950 border-slate-700 text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {data?.last_run_utc && (
            <span className={`font-mono text-[10px] ${mutedText}`}>
              Last Run UTC: {String(data.last_run_utc).replace('T', ' ').slice(0, 19)}
            </span>
          )}
        </div>

        {activeTab === 'positions' && (
          positions.length === 0 ? (
            <div className={`py-3 text-center font-mono text-[11px] ${mutedText}`}>
              No open crypto paper positions. Click &ldquo;Start Auto&rdquo; or &ldquo;Run Cycle Now&rdquo; to scan live markets.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px]">
                <thead>
                  <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
                    <th className="py-1 pr-2">Symbol</th>
                    <th className="py-1 pr-2">Qty</th>
                    <th className="py-1 pr-2">Entry</th>
                    <th className="py-1 pr-2">Live</th>
                    <th className="py-1 pr-2">Unrealized</th>
                    <th className="py-1">Shield</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((pos) => (
                    <tr key={pos.symbol} className={`border-b last:border-0 ${isLight ? 'border-slate-100' : 'border-slate-800/60'}`}>
                      <td className="py-1.5 pr-2 font-bold">{pos.symbol}</td>
                      <td className="py-1.5 pr-2">{pos.qty}</td>
                      <td className="py-1.5 pr-2">{fmtPrice(pos.entry_price)}</td>
                      <td className="py-1.5 pr-2">{fmtPrice(pos.last_price)}</td>
                      <td
                        className={`py-1.5 pr-2 font-bold ${
                          Number(pos.unrealized_pnl_usd) >= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {fmtSignedUsd(pos.unrealized_pnl_usd)} ({Number(pos.unrealized_pnl_pct) >= 0 ? '+' : ''}
                        {pos.unrealized_pnl_pct}%)
                      </td>
                      <td className={`py-1.5 text-[10px] ${mutedText}`}>{pos.last_decision || 'HOLD'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {activeTab === 'signals' && (
          signals.length === 0 ? (
            <div className={`py-3 text-center font-mono text-[11px] ${mutedText}`}>
              No signals evaluated yet. Run a cycle to score the crypto universe.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px]">
                <thead>
                  <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
                    <th className="py-1 pr-2">Symbol</th>
                    <th className="py-1 pr-2">Spot</th>
                    <th className="py-1 pr-2">V4 Score</th>
                    <th className="py-1 pr-2">RSI</th>
                    <th className="py-1 pr-2">Action</th>
                    <th className="py-1">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {signals.map((sig) => (
                    <tr key={sig.symbol} className={`border-b last:border-0 ${isLight ? 'border-slate-100' : 'border-slate-800/60'}`}>
                      <td className="py-1.5 pr-2 font-bold">{sig.symbol}</td>
                      <td className="py-1.5 pr-2">{fmtPrice(sig.price)}</td>
                      <td className="py-1.5 pr-2">{sig.quant_score ?? '—'}</td>
                      <td className="py-1.5 pr-2">{sig.rsi ?? '—'}</td>
                      <td className="py-1.5 pr-2 font-bold">{sig.action}</td>
                      <td className={`py-1.5 text-[10px] ${mutedText}`}>{sig.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {activeTab === 'trades' && (
          trades.length === 0 ? (
            <div className={`py-3 text-center font-mono text-[11px] ${mutedText}`}>
              No automated paper trades recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px]">
                <thead>
                  <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
                    <th className="py-1 pr-2">UTC</th>
                    <th className="py-1 pr-2">Side</th>
                    <th className="py-1 pr-2">Symbol</th>
                    <th className="py-1 pr-2">Price</th>
                    <th className="py-1 pr-2">Notional</th>
                    <th className="py-1">Realized / Trigger</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((tr, idx) => (
                    <tr key={`${tr.client_order_id || idx}`} className={`border-b last:border-0 ${isLight ? 'border-slate-100' : 'border-slate-800/60'}`}>
                      <td className={`py-1.5 pr-2 text-[10px] ${mutedText}`}>
                        {String(tr.timestamp_utc || '').replace('T', ' ').slice(5, 19)}
                      </td>
                      <td className={`py-1.5 pr-2 font-bold ${tr.side === 'BUY' ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {tr.side}
                      </td>
                      <td className="py-1.5 pr-2 font-bold">{tr.symbol}</td>
                      <td className="py-1.5 pr-2">{fmtPrice(tr.price)}</td>
                      <td className="py-1.5 pr-2">{fmtUsd(tr.notional_usd)}</td>
                      <td className="py-1.5 text-[10px]">
                        {tr.realized_pnl_usd != null ? `${fmtSignedUsd(tr.realized_pnl_usd)} · ` : ''}
                        <span className={mutedText}>{tr.decision}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
}
