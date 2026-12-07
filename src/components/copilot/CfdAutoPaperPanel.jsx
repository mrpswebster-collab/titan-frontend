import React, { useState } from 'react';
import {
  Bot,
  Play,
  Square,
  Zap,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  RefreshCw,
} from 'lucide-react';
import {
  useCfdAutoStatus,
  useUpdateCfdAutoConfig,
  useRunCfdAutoCycle,
} from '../../hooks';

function fmtAud(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  return `A$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function CfdAutoPaperPanel({ sheetId = 'GLOBAL', token, isLight = false }) {
  const [notice, setNotice] = useState('');
  const statusQuery = useCfdAutoStatus(sheetId, { token });
  const updateMut = useUpdateCfdAutoConfig({ token });
  const runMut = useRunCfdAutoCycle({ token });

  const data = statusQuery.data || {};
  const cfg = data.config || {};
  const acct = data.account || {};
  const signals = data.last_signals || [];
  const actions = data.last_actions || [];
  const isEnabled = Boolean(cfg.enabled);

  const toggleEnabled = async () => {
    setNotice('');
    try {
      await updateMut.mutateAsync({ sheet_id: sheetId, enabled: !isEnabled });
      setNotice(!isEnabled ? 'Autonomous AUD CFD Paper Bot STARTED.' : 'Autonomous AUD CFD Paper Bot PAUSED.');
    } catch (e) {
      setNotice(e?.message || 'Failed to update bot state.');
    }
  };

  const runNow = async () => {
    setNotice('');
    try {
      const res = await runMut.mutateAsync({ sheet_id: sheetId, force: true });
      setNotice(
        `Cycle #${res?.cycle_count || 1} complete • ${(res?.last_signals || []).length} instruments scored • ${(res?.positions || []).length} open CFD(s).`
      );
    } catch (e) {
      setNotice(e?.message || 'Failed to run cycle.');
    }
  };

  const cardCls = isLight
    ? 'bg-slate-50 border border-slate-200 text-slate-900'
    : 'bg-slate-950/70 border border-slate-800 text-slate-100';
  const mutedCls = isLight ? 'text-slate-500' : 'text-slate-400';

  return (
    <div className="space-y-4 font-mono text-xs">
      {/* Header & Controls */}
      <div className={`rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${cardCls}`}>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-black text-sky-400">
              <Bot className="w-4 h-4" />
              IG Markets Australia — Autonomous AUD CFD Bot
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                isEnabled
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              {isEnabled ? '● AUTONOMOUS RUNNING' : 'PAUSED'}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30">
              <ShieldCheck className="w-3 h-3" />
              PAPER ONLY (AUD)
            </span>
          </div>
          <div className={`text-[11px] ${mutedCls}`}>
            Strategy: <strong className="text-slate-200">{cfg.strategy || 'TITAN_CFD_TREND_ATR_TWO_WAY_V1'}</strong> • Two-Way LONG/SHORT (EMA10/20/50 + MACD Slope + RSI + ATR Chandelier)
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleEnabled}
            disabled={updateMut.isPending}
            className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition ${
              isEnabled
                ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/40'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            {isEnabled ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isEnabled ? 'Pause Bot' : 'Start Autonomous'}
          </button>
          <button
            type="button"
            onClick={runNow}
            disabled={runMut.isPending}
            className="px-3 py-1.5 rounded-lg font-bold text-xs bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5" />
            {runMut.isPending ? 'Scanning...' : 'Run Cycle Now'}
          </button>
          <button
            type="button"
            onClick={() => statusQuery.refetch()}
            className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            title="Refresh CFD bot status"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${statusQuery.isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-3 py-2 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-300 text-[11px]">
          {notice}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className={`rounded-xl p-3 ${cardCls}`}>
          <div className={`text-[10px] uppercase ${mutedCls}`}>AUD Paper Equity</div>
          <div className="text-sm font-black mt-0.5">{fmtAud(acct.total_equity_aud ?? 25000)}</div>
        </div>
        <div className={`rounded-xl p-3 ${cardCls}`}>
          <div className={`text-[10px] uppercase ${mutedCls}`}>Open CFDs / Max</div>
          <div className="text-sm font-black mt-0.5">
            {(data.positions || []).length} / {cfg.max_positions || 4}
          </div>
        </div>
        <div className={`rounded-xl p-3 ${cardCls}`}>
          <div className={`text-[10px] uppercase ${mutedCls}`}>Margin / Trade</div>
          <div className="text-sm font-black mt-0.5">
            {fmtAud(cfg.margin_per_trade_aud ?? 1000)} ({cfg.max_auto_leverage || 10}x cap)
          </div>
        </div>
        <div className={`rounded-xl p-3 ${cardCls}`}>
          <div className={`text-[10px] uppercase ${mutedCls}`}>Completed Cycles</div>
          <div className="text-sm font-black mt-0.5">{data.cycle_count ?? 0}</div>
        </div>
      </div>

      {/* Top Scored Signals */}
      {signals.length > 0 && (
        <div className={`rounded-xl p-3 space-y-2 ${cardCls}`}>
          <div className="text-[11px] font-bold uppercase text-sky-400">
            Latest Strategy Signals (Top {Math.min(8, signals.length)})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {signals.slice(0, 8).map((s) => (
              <div
                key={s.ticker}
                className="p-2 rounded-lg border border-slate-800/80 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold">{s.ticker}</span>{' '}
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      s.signal === 'LONG'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : s.signal === 'SHORT'
                        ? 'bg-rose-500/20 text-rose-400'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {s.signal === 'LONG' && <TrendingUp className="w-2.5 h-2.5 inline mr-0.5" />}
                    {s.signal === 'SHORT' && <TrendingDown className="w-2.5 h-2.5 inline mr-0.5" />}
                    {s.signal} ({s.score})
                  </span>
                  <div className={`text-[10px] ${mutedCls} mt-0.5`}>
                    RSI {s.rsi} • ATR {s.atr_pct}%
                  </div>
                </div>
                <div className="text-right font-bold">{s.price}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Autonomous Actions */}
      {actions.length > 0 && (
        <div className={`rounded-xl p-3 space-y-1.5 ${cardCls}`}>
          <div className="text-[11px] font-bold uppercase text-emerald-400">
            Recent Autonomous Paper Executions
          </div>
          {actions.slice(0, 5).map((a, idx) => (
            <div key={`${a.ticker}-${idx}`} className="text-[11px] flex justify-between border-t border-slate-800/70 pt-1.5">
              <span>
                <strong>{a.action}</strong> {a.ticker} {a.leverage ? `(${a.leverage}x)` : ''} — {a.reason}
              </span>
              {a.margin_aud && <span className="text-sky-400">{fmtAud(a.margin_aud)}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
