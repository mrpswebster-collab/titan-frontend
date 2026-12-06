import React, { useState } from 'react';
import { History, Play, AlertTriangle } from 'lucide-react';
import { useParityReplay } from '../../hooks';

export default function ParityReplayPanel({ token, isLight = false }) {
  const replayMutation = useParityReplay({ token });

  const [ticker, setTicker] = useState('');
  const [initialCapital, setInitialCapital] = useState(10000);
  const [spreadBps, setSpreadBps] = useState(20);
  const [volImpactBps, setVolImpactBps] = useState(10);

  const result = replayMutation.data || null;
  const trades = Array.isArray(result?.trades) ? result.trades : [];

  const handleRunReplay = async (e) => {
    e.preventDefault();
    const cleanTicker = ticker.trim().toUpperCase();
    if (!cleanTicker) return;
    try {
      await replayMutation.mutateAsync({
        ticker: cleanTicker,
        initial_capital: Number(initialCapital) || 10000,
        spread_bps: Number(spreadBps) || 0,
        vol_impact_bps: Number(volImpactBps) || 0,
      });
    } catch (_) {
      // Rendered via replayMutation.error
    }
  };

  const cardClass = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900'
    : 'bg-slate-900/70 border-slate-800 text-slate-100';
  const inputClass = isLight
    ? 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600'
    : 'bg-slate-950 border-slate-700 text-slate-100 focus:border-emerald-500';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';

  const winRatePct =
    result && result.win_rate !== undefined
      ? Number(result.win_rate) <= 1
        ? Number(result.win_rate) * 100
        : Number(result.win_rate)
      : 0;

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center gap-2">
        <History className="w-4 h-4 text-emerald-500" />
        <div>
          <h4 className="font-bold text-sm">Live-Parity Event-Driven Replay &amp; Deflated Sharpe (DSR)</h4>
          <p className={`text-[11px] ${mutedText}`}>
            Replays live `run_v4_synaptic` + 5-Gate Anti-Churn exit engine bar-by-bar with realistic spread/impact slippage and Purged K-Fold CV.
          </p>
        </div>
      </div>

      <form onSubmit={handleRunReplay} className={`p-3 rounded-xl border space-y-3 ${cardClass}`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Ticker</span>
            <input
              type="text"
              placeholder="e.g. BHP"
              aria-label="Replay Ticker"
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Capital ($)</span>
            <input
              type="number"
              min={500}
              step={500}
              aria-label="Initial Capital"
              value={initialCapital}
              onChange={(e) => setInitialCapital(e.target.value)}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Spread (bps)</span>
            <input
              type="number"
              min={0}
              max={500}
              aria-label="Spread Bps"
              value={spreadBps}
              onChange={(e) => setSpreadBps(e.target.value)}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Vol Impact (bps)</span>
            <input
              type="number"
              min={0}
              max={500}
              aria-label="Volume Impact Bps"
              value={volImpactBps}
              onChange={(e) => setVolImpactBps(e.target.value)}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={replayMutation.isPending || !ticker.trim()}
          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono flex items-center gap-1.5 transition disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{replayMutation.isPending ? 'Replaying Bars...' : 'Run Live-Parity Replay'}</span>
        </button>
      </form>

      {replayMutation.error && (
        <div className="p-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-400 flex items-center gap-2 font-mono">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{replayMutation.error.message || 'Parity replay failed.'}</span>
        </div>
      )}

      {result?.status === 'insufficient_data' && (
        <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400 font-mono">
          {result.message || `No historical OHLCV bars found for ${result.ticker}.`}
        </div>
      )}

      {result && result.status !== 'insufficient_data' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Net Profit %</div>
              <div
                className={`text-sm font-bold mt-0.5 ${
                  Number(result.net_profit_pct ?? 0) >= 0 ? 'text-emerald-500' : 'text-rose-400'
                }`}
              >
                {Number(result.net_profit_pct ?? 0) >= 0 ? '+' : ''}
                {Number(result.net_profit_pct ?? 0).toFixed(2)}%
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Win Rate</div>
              <div className="text-sm font-bold mt-0.5">
                {winRatePct.toFixed(1)}% ({result.total_trades ?? trades.length})
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Max Drawdown</div>
              <div className="text-sm font-bold text-amber-400 mt-0.5">
                {Number(result.max_drawdown_pct ?? 0).toFixed(2)}%
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Sharpe Ratio</div>
              <div className="text-sm font-bold mt-0.5">
                {Number(result.sharpe_ratio ?? 0).toFixed(2)}
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Deflated Sharpe (DSR)</div>
              <div className="text-sm font-bold text-emerald-500 mt-0.5">
                {Number(result.deflated_sharpe_ratio ?? 0).toFixed(3)}
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Purged CV Sharpe</div>
              <div className="text-sm font-bold mt-0.5">
                {Number(result.purged_cv_sharpe ?? 0).toFixed(3)}
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border col-span-2 ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Slippage Cost Total</div>
              <div className="text-sm font-bold text-amber-400 mt-0.5">
                ${Number(result.slippage_cost_total ?? 0).toFixed(2)} (Final: ${Number(result.final_capital ?? initialCapital).toFixed(2)})
              </div>
            </div>
          </div>

          {trades.length > 0 && (
            <div className={`rounded-xl border overflow-hidden ${cardClass}`}>
              <div className="px-3 py-2 border-b border-slate-800/40 font-mono text-[11px] font-bold uppercase">
                Simulated Trades ({trades.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className={isLight ? 'bg-slate-100 text-slate-600' : 'bg-slate-950/60 text-slate-400'}>
                    <tr>
                      <th className="px-3 py-1.5">Entry</th>
                      <th className="px-3 py-1.5">Exit</th>
                      <th className="px-3 py-1.5 text-right">Units</th>
                      <th className="px-3 py-1.5 text-right">PnL %</th>
                      <th className="px-3 py-1.5">Exit Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/30">
                    {trades.map((tr, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-1.5">{tr.entry_date} @ {tr.entry_price}</td>
                        <td className="px-3 py-1.5">{tr.exit_date} @ {tr.exit_price}</td>
                        <td className="px-3 py-1.5 text-right">{tr.units}</td>
                        <td
                          className={`px-3 py-1.5 text-right font-bold ${
                            Number(tr.pnl_pct) >= 0 ? 'text-emerald-500' : 'text-rose-400'
                          }`}
                        >
                          {Number(tr.pnl_pct) >= 0 ? '+' : ''}
                          {Number(tr.pnl_pct).toFixed(2)}%
                        </td>
                        <td className={`px-3 py-1.5 ${mutedText}`}>{tr.exit_reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {!result && !replayMutation.isPending && !replayMutation.error && (
        <div className={`p-4 rounded-xl border text-center font-mono ${cardClass} ${mutedText}`}>
          Enter any ticker with historical OHLCV bars to run live-parity simulation with DSR and Purged CV metrics.
        </div>
      )}
    </div>
  );
}
