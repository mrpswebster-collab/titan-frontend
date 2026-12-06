import React, { useState } from 'react';
import { BarChart3, RefreshCw, AlertTriangle } from 'lucide-react';
import { useCrossSectionalAlpha } from '../../hooks';

const MACRO_REGIMES = ['RISK_ON', 'CAUTIOUS', 'RISK_OFF'];

export default function AlphaAndOODPanel({ token, isLight = false }) {
  const [macroRegime, setMacroRegime] = useState('RISK_ON');
  const [diThreshold, setDiThreshold] = useState(2.5);

  const { data, isLoading, isFetching, error, refetch } = useCrossSectionalAlpha(
    macroRegime,
    diThreshold,
    { token }
  );

  const leaders = Array.isArray(data?.top_leaders) ? data.top_leaders : [];
  const ood = data?.ood || {};
  const oodTickers = Array.isArray(ood.ood_tickers) ? ood.ood_tickers : [];
  const meanDi = Number(ood.mean_di ?? 0);
  const oodRatioPct = Math.min(100, Math.max(0, (meanDi / Math.max(0.5, Number(diThreshold) * 1.5)) * 100));

  const cardClass = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900'
    : 'bg-slate-900/70 border-slate-800 text-slate-100';
  const inputClass = isLight
    ? 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600'
    : 'bg-slate-950 border-slate-700 text-slate-100 focus:border-emerald-500';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';

  const fmtPct = (v) => (v === null || v === undefined ? 'N/A' : `${Number(v).toFixed(1)}%`);

  return (
    <div className="space-y-4 text-xs">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-emerald-500" />
          <div>
            <h4 className="font-bold text-sm">Cross-Sectional Alpha &amp; OOD Dissimilarity Index</h4>
            <p className={`text-[11px] ${mutedText}`}>
              Vectorized universe percentiles (Qlib-style) and FreqAI Dissimilarity Index OOD Kelly throttle.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className={`p-1.5 rounded-lg border transition ${
            isLight
              ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
          }`}
          title="Refresh cross-sectional rankings"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Regime Switcher + DI Threshold */}
      <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${cardClass}`}>
        <div className="flex items-center gap-1.5" role="group" aria-label="Macro Regime">
          {MACRO_REGIMES.map((regime) => {
            const active = macroRegime === regime;
            return (
              <button
                key={regime}
                type="button"
                onClick={() => setMacroRegime(regime)}
                aria-pressed={active}
                className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] border transition ${
                  active
                    ? regime === 'RISK_OFF'
                      ? 'bg-amber-600 text-white border-amber-500'
                      : 'bg-emerald-600 text-white border-emerald-500'
                    : isLight
                      ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {regime}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2 font-mono">
          <span className={`text-[11px] ${mutedText}`}>DI Threshold:</span>
          <input
            type="number"
            min={0.5}
            max={10}
            step={0.1}
            aria-label="DI Threshold"
            value={diThreshold}
            onChange={(e) => setDiThreshold(Number(e.target.value) || 2.5)}
            className={`w-20 px-2 py-1 rounded-lg border text-xs focus:outline-none ${inputClass}`}
          />
        </label>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-400 flex items-center gap-2 font-mono">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Cross-sectional telemetry unavailable: {error.message || 'Check connection'}</span>
        </div>
      )}

      {/* OOD Gauge & Summary */}
      <div className={`p-3 rounded-xl border space-y-2 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
          <span className="font-bold uppercase text-[11px]">Dissimilarity Index (OOD) Guard</span>
          <span className={mutedText}>
            Universe: {data?.universe_size ?? 0} · Mean DI: {meanDi.toFixed(2)} · OOD Flagged:{' '}
            <strong className={(ood.ood_count || 0) > 0 ? 'text-amber-400' : 'text-emerald-500'}>
              {ood.ood_count ?? 0}
            </strong>
          </span>
        </div>
        <div className={`h-2 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
          <div
            className={`h-full rounded-full transition-all ${
              meanDi >= Number(diThreshold) ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${oodRatioPct}%` }}
          />
        </div>
        {oodTickers.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1 font-mono">
            {oodTickers.slice(0, 10).map((item, idx) => {
              const sym = typeof item === 'string' ? item : item.ticker;
              const score = typeof item === 'object' && item?.di_score !== undefined ? Number(item.di_score).toFixed(2) : null;
              return (
                <span
                  key={`${sym}-${idx}`}
                  className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px]"
                >
                  {sym}{score ? ` (DI ${score})` : ''}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Top Leaders Table */}
      <div className={`rounded-xl border overflow-hidden ${cardClass}`}>
        <div className="px-3 py-2 border-b border-slate-800/40 flex items-center justify-between font-mono text-[11px]">
          <span className="font-bold uppercase">Cross-Sectional Leaders ({macroRegime})</span>
          <span className={mutedText}>Bounded ≤ 25 (Rule 26)</span>
        </div>
        {isLoading ? (
          <div className={`p-4 text-center font-mono ${mutedText}`}>Computing cross-sectional ranks...</div>
        ) : leaders.length === 0 ? (
          <div className={`p-4 text-center font-mono ${mutedText}`}>
            No live universe entries in ticker_registry yet. Zero synthetic placeholders shown (Rule 27/78).
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className={isLight ? 'bg-slate-100 text-slate-600' : 'bg-slate-950/60 text-slate-400'}>
                <tr>
                  <th className="px-3 py-1.5">#</th>
                  <th className="px-3 py-1.5">Ticker</th>
                  <th className="px-3 py-1.5">Sector</th>
                  <th className="px-3 py-1.5 text-right">Mom %ile</th>
                  <th className="px-3 py-1.5 text-right">Vol %ile</th>
                  <th className="px-3 py-1.5 text-right">Sector RS</th>
                  <th className="px-3 py-1.5 text-right">Composite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/30">
                {leaders.map((row) => (
                  <tr key={row.ticker}>
                    <td className={`px-3 py-1.5 ${mutedText}`}>{row.rank}</td>
                    <td className="px-3 py-1.5 font-bold text-emerald-500">{row.ticker}</td>
                    <td className={`px-3 py-1.5 truncate max-w-[120px] ${mutedText}`}>{row.sector || '—'}</td>
                    <td className="px-3 py-1.5 text-right">{fmtPct(row.cs_mom_pct)}</td>
                    <td className="px-3 py-1.5 text-right">
                      {row.cs_vol_pct === null || row.cs_vol_pct === undefined ? 'Vol: N/A' : fmtPct(row.cs_vol_pct)}
                    </td>
                    <td className="px-3 py-1.5 text-right">{fmtPct(row.sector_rs_pct)}</td>
                    <td className="px-3 py-1.5 text-right font-bold">{Number(row.cs_composite_score ?? 0).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
