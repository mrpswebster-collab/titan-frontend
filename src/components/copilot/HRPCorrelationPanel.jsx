import React, { useState } from 'react';
import { Sliders, Play, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useHRPPreview } from '../../hooks';

export default function HRPCorrelationPanel({
  sheetId = 'GLOBAL',
  token,
  isLight = false,
}) {
  const hrpMutation = useHRPPreview({ token });

  const [tickersText, setTickersText] = useState('');
  const [cashBudget, setCashBudget] = useState(10000);
  const [maxSingleWeight, setMaxSingleWeight] = useState(0.25);
  const [maxClusterCorr, setMaxClusterCorr] = useState(0.75);
  const [candidateTicker, setCandidateTicker] = useState('');

  const result = hrpMutation.data || null;
  const diag = result?.diagnostics || null;
  const hrpWeights = diag?.weights || {};
  const mvoWeights = diag?.mvo_weights || {};
  const highCorrPairs = Array.isArray(diag?.high_corr_pairs) ? diag.high_corr_pairs : [];
  const corrCap = result?.correlation_cap || null;

  const weightEntries = Object.entries(hrpWeights).sort((a, b) => Number(b[1]) - Number(a[1]));

  const handleRunPreview = async (e) => {
    e.preventDefault();
    const parsedTickers = tickersText
      .split(/[\s,]+/)
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean);

    const payload = {
      sheet_id: sheetId,
      cash_budget: Number(cashBudget) || 10000,
      max_single_weight: Number(maxSingleWeight) || 0.25,
      max_cluster_corr: Number(maxClusterCorr) || 0.75,
    };
    if (parsedTickers.length > 0) {
      payload.tickers = parsedTickers.slice(0, 25);
    }
    if (candidateTicker.trim()) {
      payload.candidate_ticker = candidateTicker.trim().toUpperCase();
    }

    try {
      await hrpMutation.mutateAsync(payload);
    } catch (_) {
      // Rendered via hrpMutation.error
    }
  };

  const cardClass = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900'
    : 'bg-slate-900/70 border-slate-800 text-slate-100';
  const inputClass = isLight
    ? 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600'
    : 'bg-slate-950 border-slate-700 text-slate-100 focus:border-emerald-500';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center gap-2">
        <Sliders className="w-4 h-4 text-emerald-500" />
        <div>
          <h4 className="font-bold text-sm">HRP Portfolio Sizing &amp; Correlation Cluster Cap</h4>
          <p className={`text-[11px] ${mutedText}`}>
            Hierarchical Risk Parity (Ledoit-Wolf shrinkage) vs Mean-Variance benchmark with pairwise correlation guard (Zero-N+1 batch query).
          </p>
        </div>
      </div>

      {/* Parameter Form */}
      <form onSubmit={handleRunPreview} className={`p-3 rounded-xl border space-y-3 ${cardClass}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>
              Tickers (blank = active holdings / top radar)
            </span>
            <input
              type="text"
              placeholder="e.g. BHP, PLS, FMG, CBA"
              aria-label="HRP Tickers"
              value={tickersText}
              onChange={(e) => setTickersText(e.target.value.toUpperCase())}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>
              Candidate Ticker (optional correlation cap check)
            </span>
            <input
              type="text"
              placeholder="e.g. RIO"
              aria-label="Candidate Ticker"
              value={candidateTicker}
              onChange={(e) => setCandidateTicker(e.target.value.toUpperCase())}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Cash Budget ($)</span>
            <input
              type="number"
              min={500}
              step={500}
              aria-label="Cash Budget"
              value={cashBudget}
              onChange={(e) => setCashBudget(e.target.value)}
              className={`w-full px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Max Single Weight</span>
            <input
              type="number"
              min={0.05}
              max={1.0}
              step={0.05}
              aria-label="Max Single Weight"
              value={maxSingleWeight}
              onChange={(e) => setMaxSingleWeight(e.target.value)}
              className={`w-full px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Max Cluster Corr (ρ)</span>
            <input
              type="number"
              min={0.3}
              max={0.99}
              step={0.05}
              aria-label="Max Cluster Correlation"
              value={maxClusterCorr}
              onChange={(e) => setMaxClusterCorr(e.target.value)}
              className={`w-full px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={hrpMutation.isPending}
          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono flex items-center gap-1.5 transition disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{hrpMutation.isPending ? 'Computing HRP...' : 'Run HRP vs MVO Preview'}</span>
        </button>
      </form>

      {/* Error or Insufficient Data */}
      {hrpMutation.error && (
        <div className="p-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-400 flex items-center gap-2 font-mono">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{hrpMutation.error.message || 'HRP preview failed.'}</span>
        </div>
      )}

      {result?.status === 'insufficient_data' && (
        <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400 font-mono">
          {result.message || 'Insufficient historical bars (>= 5 required) for HRP covariance estimation.'}
        </div>
      )}

      {/* Diagnostics Output */}
      {diag && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 font-mono">
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Bars Used</div>
              <div className="text-sm font-bold mt-0.5">{result.bars_used ?? '—'}</div>
            </div>
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>Diversification Ratio</div>
              <div className="text-sm font-bold text-emerald-500 mt-0.5">
                {diag.diversification_ratio !== undefined ? Number(diag.diversification_ratio).toFixed(3) : '—'}
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${cardClass}`}>
              <div className={`text-[10px] uppercase ${mutedText}`}>High-Corr Pairs</div>
              <div className={`text-sm font-bold mt-0.5 ${highCorrPairs.length > 0 ? 'text-amber-400' : 'text-emerald-500'}`}>
                {highCorrPairs.length}
              </div>
            </div>
          </div>

          {/* HRP vs MVO Weight Bars */}
          <div className={`p-3 rounded-xl border space-y-2.5 ${cardClass}`}>
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="font-bold uppercase">HRP vs MVO Target Weights</span>
              <div className="flex items-center gap-3 text-[10px]">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> HRP
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/80 inline-block" /> MVO
                </span>
              </div>
            </div>
            {weightEntries.length === 0 ? (
              <div className={`py-2 font-mono ${mutedText}`}>No positive allocations returned.</div>
            ) : (
              <div className="space-y-2">
                {weightEntries.map(([ticker, w]) => {
                  const hrpPct = Math.min(100, Math.max(0, Number(w) * 100));
                  const mvoPct = Math.min(100, Math.max(0, Number(mvoWeights[ticker] || 0) * 100));
                  const dollars = (Number(w) * (Number(cashBudget) || 10000)).toFixed(0);
                  return (
                    <div key={ticker} className="space-y-1 font-mono">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold">{ticker}</span>
                        <span className={mutedText}>
                          HRP {hrpPct.toFixed(1)}% (${dollars}) · MVO {mvoPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="space-y-0.5">
                        <div className={`h-2 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${hrpPct}%` }}
                          />
                        </div>
                        <div className={`h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
                          <div
                            className="h-full bg-amber-500/80 rounded-full"
                            style={{ width: `${mvoPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* High-Correlation Pairs */}
          <div className={`p-3 rounded-xl border space-y-2 ${cardClass}`}>
            <div className="font-bold uppercase text-[11px] font-mono">
              High-Correlation Cluster Pairs (ρ ≥ {Number(maxClusterCorr).toFixed(2)})
            </div>
            {highCorrPairs.length === 0 ? (
              <div className={`font-mono text-[11px] ${mutedText}`}>
                No pairs exceed the {Number(maxClusterCorr).toFixed(2)} correlation threshold.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 font-mono">
                {highCorrPairs.map((p, idx) => (
                  <span
                    key={`${p.ticker_a || p.a}-${p.ticker_b || p.b}-${idx}`}
                    className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[11px]"
                  >
                    {p.ticker_a || p.a} ↔ {p.ticker_b || p.b}: ρ = {Number(p.corr).toFixed(2)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Optional Candidate Correlation Cap Result */}
          {corrCap && (
            <div
              className={`p-3 rounded-xl border font-mono flex items-start gap-2 ${
                corrCap.allowed
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
              }`}
            >
              {corrCap.allowed ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">
                  Candidate Gate: {corrCap.allowed ? 'ALLOWED' : 'BLOCKED'} (Sizing: {Number(corrCap.sizing_multiplier ?? 1).toFixed(2)}x, Max ρ: {Number(corrCap.max_corr ?? 0).toFixed(2)})
                </div>
                <div className="text-[11px] opacity-90">{corrCap.reason}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {!result && !hrpMutation.isPending && !hrpMutation.error && (
        <div className={`p-4 rounded-xl border text-center font-mono ${cardClass} ${mutedText}`}>
          Click &ldquo;Run HRP vs MVO Preview&rdquo; to compute live covariance-shrunk allocations from historical bars.
        </div>
      )}
    </div>
  );
}
