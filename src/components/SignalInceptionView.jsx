import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  RefreshCw,
  Filter,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Activity,
  Database,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  AlertTriangle,
  Award,
  Ban,
  SlidersHorizontal,
  Brain
} from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { useInceptionLedger, useLearningSummary } from '../hooks';

const ACTION_FILTERS = [
  { id: 'ALL', label: 'All Discovered' },
  { id: 'BOUGHT_ACTIVE', label: 'Bought & Active' },
  { id: 'WATCHED_MISSED', label: 'Watched / Missed Winner' },
  { id: 'STOPPED_FAILED', label: 'Stopped / Failed' },
  { id: 'SUSPENDED_QUARANTINED', label: 'Suspended / $0 Quarantined' }
];

// Helper: verify volume multiplier without ever faking 1.0x
export function formatVerifiedVolMult(rawVal, isVerifiedFlag) {
  const num = Number(rawVal);
  if (
    rawVal === null ||
    rawVal === undefined ||
    rawVal === '' ||
    rawVal === 'N/A' ||
    rawVal === 'UNVERIFIED' ||
    isVerifiedFlag === false ||
    isNaN(num) ||
    num <= 0 ||
    num === 1.0
  ) {
    return { verified: false, label: 'N/A · UNVERIFIED' };
  }
  return { verified: true, label: `${num.toFixed(2)}x`, value: num };
}

// Helper: compute days elapsed since an ISO or YYYY-MM-DD date string
export function computeDaysSince(dateStr) {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return null;
  const diffMs = Date.now() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export default function SignalInceptionView({
  userSession,
  selectedWorkbook = 'ALL',
  onSelectTicker,
  onNavigateToCockpit,
  holdings = [],
  theme = 'dark',
  compact = false,
  isMobileMode = false
}) {
  const isLight = theme === 'light';
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: inceptionData, records: hookRecords, isLoading, refetch: refetchInception } = useInceptionLedger(userSession?.idToken, selectedWorkbook);
  const {
    data: learningSummary,
    inception: learningInception,
    calibrator: learningCalibrator,
    fleetClosed: learningFleetClosed,
    lessons: learningLessons,
    isLoading: learningLoading,
    refetch: refetchLearning
  } = useLearningSummary(userSession?.idToken);
  const loading = isLoading;

  const formatPctOrDash = (val) => {
    if (val === null || val === undefined || val === '' || isNaN(Number(val))) return '—';
    return `${Number(val).toFixed(1)}%`;
  };

  const formatCentroidMean = (metric, digits = 2, suffix = '') => {
    const raw = metric && typeof metric === 'object' ? metric.mean : metric;
    if (raw === null || raw === undefined || raw === '' || isNaN(Number(raw))) return '—';
    return `${Number(raw).toFixed(digits)}${suffix}`;
  };

  const resolvedCount = Number(learningCalibrator?.resolved_signals_count ?? 0);
  const minSampleOverall = Number(learningCalibrator?.min_sample_overall ?? 30);
  const minSampleChandelier = Number(learningCalibrator?.min_sample_chandelier ?? 50);
  const overallProgressPct = Math.min(100, Math.round((resolvedCount / Math.max(1, minSampleOverall)) * 100));
  const chandelierProgressPct = Math.min(100, Math.round((resolvedCount / Math.max(1, minSampleChandelier)) * 100));
  const currentParams = learningCalibrator?.current_params || {};
  const paramBounds = learningCalibrator?.param_bounds || {};

  const cohorts = learningInception?.cohorts || {};
  const takenCohort = cohorts?.TAKEN || {};
  const blockedCohort = cohorts?.BLOCKED_ALL || {};
  const centroids = learningInception?.winner_centroids || {};
  const winners25Centroid = centroids?.winners_25_pct || {};
  const multi100Centroid = centroids?.multi_baggers_100_pct || {};

  const records = useMemo(() => {
    let list = hookRecords || [];
    if (list.length === 0 && holdings && holdings.length > 0) {
      return holdings.map((h, idx) => {
        const entryP = Number(h.avgCost ?? h.entryPrice ?? h.buy_price ?? h.price ?? 0);
        const curP = Number(h.livePrice ?? h.price ?? entryP);
        return {
          id: `holding-inception-${idx}`,
          ticker: h.ticker,
          company: h.company || h.name || h.ticker,
          first_ranked_at: h.bought_at || h.entryDate || h.buy_date || h.date_added || null,
          first_price: entryP,
          current_price: curP,
          first_quant_score: h.quant_score !== undefined && h.quant_score !== null ? Number(h.quant_score) : null,
          first_conviction: h.conviction || 'C:0',
          first_macd: h.macd !== undefined && h.macd !== null ? Number(h.macd) : null,
          first_vol_mult: h.vol_mult ?? null,
          peak_price_since_inception: Number(h.peak_price ?? Math.max(curP, entryP)),
          low_price_since_inception: Number(h.trough_price ?? Math.min(curP > 0 ? curP : entryP, entryP)),
          lifecycle_status: h.status || 'BOUGHT_ACTIVE',
          action_status: 'BOUGHT',
          is_verified_volume: Boolean(h.vol_verified),
          workbook: h.workbook
        };
      });
    }
    return list;
  }, [hookRecords, holdings]);

  const syncState = useMemo(() => {
    if (records.length > 0) return 'LIVE';
    if (isLoading) return 'CHECKING';
    return 'PENDING_BACKEND_SYNC';
  }, [records.length, isLoading]);

  const fetchInceptionLedger = () => {
    refetchInception();
    refetchLearning();
  };

  const categorizeRecord = (rec) => {
    const rawStatus = String(rec.lifecycle_status || rec.status || '').toUpperCase();
    const curPrice = Number(rec.current_price ?? rec.livePrice ?? -1);
    if (
      rawStatus.includes('SUSPEND') ||
      rawStatus.includes('QUARANTIN') ||
      rawStatus.includes('HALT') ||
      curPrice === 0
    ) {
      return 'SUSPENDED_QUARANTINED';
    }
    if (rawStatus.includes('BOUGHT') || rawStatus.includes('ACTIVE') || rawStatus.includes('OPEN') || rawStatus.includes('HOLD')) {
      return 'BOUGHT_ACTIVE';
    }
    if (rawStatus.includes('STOP') || rawStatus.includes('FAIL') || rawStatus.includes('CLOSED_LOSS')) {
      return 'STOPPED_FAILED';
    }
    if (rawStatus.includes('WATCH') || rawStatus.includes('MISS') || rawStatus.includes('SKIP')) {
      return 'WATCHED_MISSED';
    }
    return 'WATCHED_MISSED';
  };

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (selectedWorkbook !== 'ALL' && rec.workbook && rec.workbook !== selectedWorkbook) {
        return false;
      }
      const cat = categorizeRecord(rec);
      if (activeFilter !== 'ALL' && cat !== activeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const t = String(rec.ticker || '').toLowerCase();
        const c = String(rec.company || rec.name || '').toLowerCase();
        if (!t.includes(q) && !c.includes(q)) return false;
      }
      return true;
    });
  }, [records, selectedWorkbook, activeFilter, searchQuery]);

  const counts = useMemo(() => {
    const map = {
      ALL: records.length,
      BOUGHT_ACTIVE: 0,
      WATCHED_MISSED: 0,
      STOPPED_FAILED: 0,
      SUSPENDED_QUARANTINED: 0
    };
    records.forEach((r) => {
      const c = categorizeRecord(r);
      if (map[c] !== undefined) map[c] += 1;
    });
    return map;
  }, [records]);

  const cardBg = isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#111827] border-slate-800';
  const textPrimary = isLight ? 'text-slate-900' : 'text-slate-100';
  const textMuted = isLight ? 'text-slate-500' : 'text-slate-400';

  return (
    <div className={`rounded-2xl border overflow-hidden shadow-xl transition ${cardBg}`}>
      {/* Top Header & Controls */}
      <div className={`p-4 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
        isLight ? 'bg-slate-100/90 border-slate-200' : 'bg-[#131b2e] border-slate-800'
      }`}>
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <h2 className={`text-sm font-bold ${textPrimary}`}>
              Day-0 Signal Inception & Lifetime Learning Tracker
            </h2>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${
              syncState === 'LIVE'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
            }`}>
              {syncState === 'LIVE' ? `${records.length} Tracked` : 'Pending Backend Sync'}
            </span>
          </div>
          {!compact && (
            <p className={`text-[11px] font-mono mt-0.5 ${textMuted}`}>
              Immutable Day-0 snapshot when first ranked by Titan vs. current trajectory, MFE/MAE excursion & attribution.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigateToCockpit && (
            <button
              type="button"
              onClick={onNavigateToCockpit}
              className={`p-1.5 px-3 rounded-xl text-xs flex items-center gap-1.5 font-mono font-bold transition border shadow-sm ${
                isLight
                  ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300'
              }`}
              title="Return to Graphic Analytics Quant Cockpit"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Graphic Analytics</span>
            </button>
          )}

          {/* Search Input */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono ${
            isLight ? 'bg-white border-slate-300 text-slate-800' : 'bg-[#0b1120] border-slate-700 text-slate-200'
          }`}>
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter ticker..."
              className="bg-transparent outline-none w-28 sm:w-36 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={fetchInceptionLedger}
            className={`p-1.5 px-2.5 rounded-xl text-xs flex items-center gap-1.5 font-mono transition border ${
              isLight
                ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Sync Inception</span>
          </button>
        </div>
      </div>

      {/* What Titan Has Learnt About Trading — Empirical Learning Intelligence Panel */}
      <div className={`p-4 border-b space-y-4 ${
        isLight ? 'bg-slate-50/90 border-slate-200' : 'bg-[#0b1324] border-slate-800'
      }`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
              <Brain className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h3 className={`text-xs sm:text-sm font-bold flex items-center gap-1.5 ${textPrimary}`}>
                <span>🧠 What Titan Has Learnt About Trading</span>
              </h3>
              <p className={`text-[11px] font-sans ${textMuted}`}>
                Live evidence from Day-0 signal outcomes, verified volume filters, near-miss cohorts, and bounded walk-forward calibration.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px]">
            {learningLoading && !learningSummary ? (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                Syncing...
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                {Number(learningInception?.total_tracked ?? 0)} Signals Tracked
              </span>
            )}
            {learningFleetClosed?.total_closed_trades > 0 && learningFleetClosed?.win_rate_pct !== null && learningFleetClosed?.win_rate_pct !== undefined ? (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                Closed W/L: {Number(learningFleetClosed.win_rate_pct).toFixed(1)}% ({learningFleetClosed.wins}W/{learningFleetClosed.losses}L)
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-bold">
                0 closed trades
              </span>
            )}
          </div>
        </div>

        {/* Plain-English Lessons Feed */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {learningLessons.length > 0 ? (
            learningLessons.map((lesson, idx) => {
              const st = String(lesson.status || '').toUpperCase();
              const toneClass =
                st.includes('PROVEN') || st.includes('READY') || st.includes('POSITIVE') || st.includes('STRONG')
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : st.includes('WARN') || st.includes('CAUTION') || st.includes('BLOCK')
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
              return (
                <div
                  key={lesson.id || `lesson-${idx}`}
                  className={`rounded-xl border p-3 space-y-1 ${
                    isLight ? 'bg-white border-slate-200' : 'bg-[#0f192d] border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${textPrimary}`}>{lesson.title}</span>
                    {(lesson.status || lesson.category) && (
                      <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border font-bold shrink-0 ${toneClass}`}>
                        {lesson.status || lesson.category}
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] leading-relaxed font-sans ${textMuted}`}>
                    {lesson.evidence}
                  </p>
                </div>
              );
            })
          ) : (
            <div className={`md:col-span-2 rounded-xl border p-3 text-xs font-mono ${
              isLight ? 'bg-white border-slate-200 text-slate-600' : 'bg-[#0f192d] border-slate-800 text-slate-400'
            }`}>
              {learningLoading
                ? 'Syncing live empirical lessons from Titan learning engine...'
                : 'No resolved empirical lessons yet — evidence populates automatically as Day-0 signals and closed ASX trades settle.'}
            </div>
          )}
        </div>

        {/* 3-Column Empirical Metrics Grid: Volume Edge, TAKEN vs BLOCKED, Walk-Forward Calibrator */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 font-mono text-xs">
          {/* 1. Verified vs Unverified Volume Win Rate */}
          <div className={`rounded-xl border p-3.5 space-y-2.5 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0f192d] border-slate-800'
          }`}>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center justify-between">
              <span>Verified vs Unverified Volume</span>
              <span className="text-cyan-400">Rule 71</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className={`p-2.5 rounded-lg border ${
                isLight ? 'bg-emerald-50 border-emerald-200' : 'bg-emerald-950/25 border-emerald-500/30'
              }`}>
                <div className="text-[10px] text-slate-400">Verified (&gt;=1.5x)</div>
                <div className="text-lg font-bold text-emerald-400 mt-0.5">
                  {formatPctOrDash(learningInception?.verified_vol_win_rate_pct)}
                </div>
                <div className="text-[9px] text-slate-400">+25% win rate</div>
              </div>
              <div className={`p-2.5 rounded-lg border ${
                isLight ? 'bg-amber-50 border-amber-200' : 'bg-amber-950/25 border-amber-500/30'
              }`}>
                <div className="text-[10px] text-slate-400">Unverified (Vol: N/A)</div>
                <div className="text-lg font-bold text-amber-400 mt-0.5">
                  {formatPctOrDash(learningInception?.unverified_vol_win_rate_pct)}
                </div>
                <div className="text-[9px] text-slate-400">+25% win rate</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/70">
              <span>+25% Winners: <strong className="text-emerald-400">{Number(learningInception?.winners_25_pct ?? 0)}</strong></span>
              <span>+100%: <strong className="text-cyan-300">{Number(learningInception?.multi_baggers_100_pct ?? 0)}</strong></span>
              <span>Failed: <strong className="text-rose-400">{Number(learningInception?.failed_breakouts ?? 0)}</strong></span>
            </div>
          </div>

          {/* 2. TAKEN vs BLOCKED Near-Miss Cohorts */}
          <div className={`rounded-xl border p-3.5 space-y-2.5 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0f192d] border-slate-800'
          }`}>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center justify-between">
              <span>TAKEN vs BLOCKED Cohorts</span>
              <span className="text-emerald-400">Near-Miss Log</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className={`p-2.5 rounded-lg border ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800'
              }`}>
                <div className="text-[10px] text-emerald-400 font-bold">TAKEN</div>
                <div className={`text-base font-bold mt-0.5 ${textPrimary}`}>
                  {Number(takenCohort?.count ?? 0)} <span className="text-[10px] text-slate-400 font-normal">signals</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Win (+25%): <strong className="text-emerald-400">{formatPctOrDash(takenCohort?.win_rate_25_pct)}</strong>
                </div>
                <div className="text-[9px] text-slate-500">
                  +100%: {Number(takenCohort?.multi_baggers_100_pct ?? 0)} • Fail: {Number(takenCohort?.failed_breakouts ?? 0)}
                </div>
              </div>
              <div className={`p-2.5 rounded-lg border ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800'
              }`}>
                <div className="text-[10px] text-amber-400 font-bold">BLOCKED</div>
                <div className={`text-base font-bold mt-0.5 ${textPrimary}`}>
                  {Number(blockedCohort?.count ?? 0)} <span className="text-[10px] text-slate-400 font-normal">near-miss</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Win (+25%): <strong className="text-amber-300">{formatPctOrDash(blockedCohort?.win_rate_25_pct)}</strong>
                </div>
                <div className="text-[9px] text-slate-500">
                  +100%: {Number(blockedCohort?.multi_baggers_100_pct ?? 0)} • Fail: {Number(blockedCohort?.failed_breakouts ?? 0)}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Walk-Forward Auto-Calibrator Sample Gates & Bounded Parameters */}
          <div className={`rounded-xl border p-3.5 space-y-2.5 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0f192d] border-slate-800'
          }`}>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center justify-between">
              <span>Walk-Forward Calibrator</span>
              <span className={learningCalibrator?.ready_overall ? 'text-emerald-400' : 'text-amber-400'}>
                {learningCalibrator?.ready_overall ? 'GATE READY' : 'GATHERING'}
              </span>
            </div>

            {/* Sample Gate Progress Bars */}
            <div className="space-y-1.5">
              <div>
                <div className="flex items-center justify-between text-[10px] mb-0.5">
                  <span className="text-slate-400">Overall Gate</span>
                  <span className="text-cyan-300 font-bold">
                    {resolvedCount} / {minSampleOverall}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all"
                    style={{ width: `${overallProgressPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[10px] mb-0.5">
                  <span className="text-slate-400">Chandelier ATR Gate</span>
                  <span className="text-purple-300 font-bold">
                    {resolvedCount} / {minSampleChandelier}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all"
                    style={{ width: `${chandelierProgressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Bounded Parameter Readout */}
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/70 text-[10px]">
              <div className="flex items-center justify-between gap-1">
                <span className="text-slate-400">vol_mult_min</span>
                <span className="text-emerald-300 font-bold" title={Array.isArray(paramBounds.vol_mult_min) ? `Bounds: ${paramBounds.vol_mult_min[0]}–${paramBounds.vol_mult_min[1]}` : ''}>
                  {currentParams.vol_mult_min !== undefined ? `${Number(currentParams.vol_mult_min).toFixed(2)}x` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-slate-400">chandelier_atr</span>
                <span className="text-cyan-300 font-bold" title={Array.isArray(paramBounds.chandelier_atr_mult) ? `Bounds: ${paramBounds.chandelier_atr_mult[0]}–${paramBounds.chandelier_atr_mult[1]}` : ''}>
                  {currentParams.chandelier_atr_mult !== undefined ? `${Number(currentParams.chandelier_atr_mult).toFixed(1)}x` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-slate-400">kelly_fraction</span>
                <span className="text-purple-300 font-bold" title={Array.isArray(paramBounds.kelly_fraction) ? `Bounds: ${paramBounds.kelly_fraction[0]}–${paramBounds.kelly_fraction[1]}` : ''}>
                  {currentParams.kelly_fraction !== undefined ? `${Number(currentParams.kelly_fraction).toFixed(2)}x` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-slate-400">ema20_stretch</span>
                <span className="text-amber-300 font-bold" title={Array.isArray(paramBounds.max_ema20_stretch_pct) ? `Bounds: ${paramBounds.max_ema20_stretch_pct[0]}–${paramBounds.max_ema20_stretch_pct[1]}%` : ''}>
                  {currentParams.max_ema20_stretch_pct !== undefined ? `${Number(currentParams.max_ema20_stretch_pct).toFixed(1)}%` : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Empirical Winner Centroids (+25% & +100% Day-0 Averages) */}
        <div className={`rounded-xl border p-3 font-mono text-xs ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#0f192d] border-slate-800'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800/70">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Empirical Winner Centroids (Day-0 Entry Fingerprint)
            </span>
            <span className="text-[10px] text-slate-500">
              Average Day-0 metrics across realized +25% &amp; +100% runners
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
            <div className={`p-2.5 rounded-lg border ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'
            }`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-emerald-400">+25% Winners Centroid</span>
                <span className="text-[10px] text-slate-400">n = {Number(winners25Centroid?.sample_size ?? 0)}</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div>
                  <div className="text-[9px] text-slate-500">Vol Mult</div>
                  <div className="font-bold text-cyan-300">{formatCentroidMean(winners25Centroid?.vol_mult, 2, 'x')}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500">CMF</div>
                  <div className="font-bold text-emerald-300">{formatCentroidMean(winners25Centroid?.cmf, 3)}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500">ROC 5d</div>
                  <div className="font-bold text-slate-200">{formatCentroidMean(winners25Centroid?.roc_5d, 1, '%')}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500">3-bar Slope</div>
                  <div className="font-bold text-purple-300">{formatCentroidMean(winners25Centroid?.slope_3bar, 3)}</div>
                </div>
              </div>
            </div>

            <div className={`p-2.5 rounded-lg border ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'
            }`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-cyan-400">+100% Multi-Baggers Centroid</span>
                <span className="text-[10px] text-slate-400">n = {Number(multi100Centroid?.sample_size ?? 0)}</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div>
                  <div className="text-[9px] text-slate-500">Vol Mult</div>
                  <div className="font-bold text-cyan-300">{formatCentroidMean(multi100Centroid?.vol_mult, 2, 'x')}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500">CMF</div>
                  <div className="font-bold text-emerald-300">{formatCentroidMean(multi100Centroid?.cmf, 3)}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500">ROC 5d</div>
                  <div className="font-bold text-slate-200">{formatCentroidMean(multi100Centroid?.roc_5d, 1, '%')}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500">3-bar Slope</div>
                  <div className="font-bold text-purple-300">{formatCentroidMean(multi100Centroid?.slope_3bar, 3)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Filter Pills */}
      <div className={`px-4 py-2.5 border-b flex items-center gap-1.5 overflow-x-auto ${
        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0b1120] border-slate-800/80'
      }`}>
        <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-1" />
        {ACTION_FILTERS.map((f) => {
          const active = activeFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition shrink-0 flex items-center gap-1.5 ${
                active
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : isLight
                    ? 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 border border-slate-700/60'
              }`}
            >
              <span>{f.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                active ? 'bg-black/20 text-slate-950' : isLight ? 'bg-slate-100 text-slate-500' : 'bg-slate-900 text-slate-400'
              }`}>
                {counts[f.id] || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Body: Strict API-Only Empty State or Live Table */}
      {filteredRecords.length === 0 ? (
        <div className="p-8 sm:p-10 text-center font-mono space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto">
            {activeFilter === 'SUSPENDED_QUARANTINED' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            ) : (
              <Database className="w-6 h-6 text-amber-400" />
            )}
          </div>
          <div className="max-w-xl mx-auto space-y-2">
            <div className={`text-sm font-bold ${textPrimary}`}>
              {activeFilter === 'SUSPENDED_QUARANTINED'
                ? 'Zero Suspended or Quarantined Positions'
                : activeFilter !== 'ALL'
                  ? `No Records Match Filter: ${ACTION_FILTERS.find((f) => f.id === activeFilter)?.label || activeFilter}`
                  : syncState === 'PENDING_BACKEND_SYNC'
                    ? 'Pending Backend Inception Sync'
                    : 'No Signal Inception Records Available'}
            </div>
            <p className={`text-xs leading-relaxed font-sans ${textMuted}`}>
              {activeFilter === 'SUSPENDED_QUARANTINED'
                ? 'All tracked portfolio holdings are operating normally on the ASX. Zero positions are currently halted, suspended, or marked down to $0.'
                : activeFilter !== 'ALL'
                  ? 'There are currently zero tracked signals in this specific category. Click below to view all tracked signals.'
                  : 'Immutable Day-0 snapshots and MFE/MAE excursions populate as breakout signals are discovered.'}
            </p>
            {activeFilter !== 'ALL' && records.length > 0 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveFilter('ALL')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition shadow-md shadow-emerald-500/20"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>Show All Discovered Signals ({records.length})</span>
                </button>
              </div>
            )}
          </div>

          {/* Read-Only Additive Contract Preview Badge */}
          <div className={`max-w-2xl mx-auto rounded-xl border p-3.5 text-left text-[11px] font-mono space-y-1.5 ${
            isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-[#0b1120] border-slate-800 text-slate-300'
          }`}>
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
              <span>Additive Read-Only Contract (ticker_signal_inception)</span>
              <span className="text-emerald-400 font-bold">Zero-Mock Enforced</span>
            </div>
            <div className="text-[11px] text-slate-400 break-all">
              Fields: <span className="text-slate-200">first_ranked_at</span> · <span className="text-slate-200">first_price</span> ·{' '}
              <span className="text-slate-200">first_quant_score</span> · <span className="text-slate-200">first_conviction</span> ·{' '}
              <span className="text-slate-200">first_macd</span> · <span className="text-slate-200">first_vol_mult</span> ·{' '}
              <span className="text-slate-200">peak_price_since_inception (MFE)</span> · <span className="text-slate-200">low_price_since_inception (MAE)</span>
            </div>
          </div>
        </div>
      ) : isMobileMode ? (
        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 font-mono text-xs">
          {filteredRecords.map((rec) => {
            const firstPrice = Number(rec.first_price || rec.firstPrice || 0);
            const livePrice = Number(rec.current_price || rec.livePrice || 0);
            const sincePct = firstPrice > 0 && livePrice > 0
              ? ((livePrice - firstPrice) / firstPrice) * 100
              : Number(rec.since_discovery_pct ?? 0);
            const peakPrice = Number(rec.peak_price_since_inception || rec.peakPrice || 0);
            const lowPrice = Number(rec.low_price_since_inception || rec.lowPrice || 0);
            const mfePct = firstPrice > 0 && peakPrice > 0
              ? ((peakPrice - firstPrice) / firstPrice) * 100
              : Number(rec.mfe_pct ?? 0);
            const maePct = firstPrice > 0 && lowPrice > 0
              ? ((lowPrice - firstPrice) / firstPrice) * 100
              : Number(rec.mae_pct ?? 0);

            const volInfo = formatVerifiedVolMult(
              rec.first_vol_mult ?? rec.vol_mult ?? rec.volMult,
              rec.vol_verified ?? rec.is_vol_verified
            );
            const daysSince = computeDaysSince(rec.first_ranked_at || rec.firstRankedAt);
            const cat = categorizeRecord(rec);

            return (
              <div
                key={`mob-inc-${rec.workbook || 'WB'}-${rec.ticker}-${rec.first_ranked_at || ''}`}
                onClick={() =>
                  onSelectTicker &&
                  onSelectTicker({
                    ...rec,
                    ticker: rec.ticker,
                    name: rec.company || rec.name || rec.ticker,
                    price: livePrice || firstPrice,
                    conviction: rec.first_conviction || rec.conviction || 'N/A',
                    currency: rec.currency || 'AUD',
                    initialDrawerTab: 'INCEPTION'
                  })
                }
                className={`rounded-xl border p-3.5 cursor-pointer transition space-y-2.5 ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900'
                    : 'bg-[#0b1220] border-slate-800 hover:border-emerald-500/40 text-slate-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400 font-bold text-sm">{rec.ticker}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        cat === 'BOUGHT_ACTIVE'
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                          : cat === 'WATCHED_MISSED'
                            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}>
                        {cat.replace('_', ' ')}
                      </span>
                    </div>
                    <div className={`text-[11px] truncate max-w-[180px] mt-0.5 ${textMuted}`}>
                      {rec.company || rec.name || '—'}
                      {daysSince !== null ? ` • ${daysSince}d ago` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-sm">
                      ${livePrice.toFixed(livePrice < 1 ? 3 : 2)}
                    </div>
                    <div className={`text-[11px] font-bold ${sincePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {sincePct >= 0 ? '+' : ''}{sincePct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-800/60">
                  <div>
                    <span className="text-slate-500 block text-[9px]">DAY-0 ENTRY</span>
                    <span className="text-slate-300 font-semibold">${firstPrice.toFixed(firstPrice < 1 ? 3 : 2)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[9px]">VOL MULT</span>
                    <span className={volInfo.verified ? 'text-cyan-400 font-bold' : 'text-amber-400'}>
                      {volInfo.label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono pt-1 text-slate-400">
                  <span className="text-emerald-400 font-bold">MFE: +{Math.max(0, mfePct).toFixed(1)}%</span>
                  <span className="text-rose-400">MAE: {maePct.toFixed(1)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[640px] overflow-y-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead className={`sticky top-0 z-20 text-[10px] uppercase tracking-wider border-b shadow-sm ${
              isLight ? 'bg-slate-100 text-slate-700 border-slate-300' : 'bg-[#0f172a] text-slate-300 border-slate-800'
            }`}>
              <tr>
                <th className="py-3 px-4">Ticker / Day-0 Ranked</th>
                <th className="py-3 px-3 text-right">Day-0 vs Live Price</th>
                <th className="py-3 px-3 text-right">Since Discovery</th>
                <th className="py-3 px-3">Day-0 First-Seen Math</th>
                <th className="py-3 px-3">Verified Vol Mult (Day-0)</th>
                <th className="py-3 px-3 text-right">Lifetime MFE / MAE</th>
                <th className="py-3 px-4">Outcome & Attribution</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800/60'}`}>
              {filteredRecords.map((rec) => {
                const firstPrice = Number(rec.first_price || rec.firstPrice || 0);
                const livePrice = Number(rec.current_price || rec.livePrice || 0);
                const sincePct = firstPrice > 0 && livePrice > 0
                  ? ((livePrice - firstPrice) / firstPrice) * 100
                  : Number(rec.since_discovery_pct ?? 0);
                const peakPrice = Number(rec.peak_price_since_inception || rec.peakPrice || 0);
                const lowPrice = Number(rec.low_price_since_inception || rec.lowPrice || 0);
                const mfePct = firstPrice > 0 && peakPrice > 0
                  ? ((peakPrice - firstPrice) / firstPrice) * 100
                  : Number(rec.mfe_pct ?? 0);
                const maePct = firstPrice > 0 && lowPrice > 0
                  ? ((lowPrice - firstPrice) / firstPrice) * 100
                  : Number(rec.mae_pct ?? 0);

                const volInfo = formatVerifiedVolMult(
                  rec.first_vol_mult ?? rec.vol_mult ?? rec.volMult,
                  rec.vol_verified ?? rec.is_vol_verified
                );
                const daysSince = computeDaysSince(rec.first_ranked_at || rec.firstRankedAt);
                const cat = categorizeRecord(rec);
                const tags = Array.isArray(rec.attribution_tags) ? rec.attribution_tags : [];

                return (
                  <tr
                    key={`${rec.workbook || 'WB'}-${rec.ticker}-${rec.first_ranked_at || ''}`}
                    onClick={() =>
                      onSelectTicker &&
                      onSelectTicker({
                        ...rec,
                        ticker: rec.ticker,
                        name: rec.company || rec.name || rec.ticker,
                        price: livePrice || firstPrice,
                        conviction: rec.first_conviction || rec.conviction || 'N/A',
                        currency: rec.currency || 'AUD',
                        initialDrawerTab: 'INCEPTION'
                      })
                    }
                    className={`cursor-pointer transition ${
                      isLight ? 'hover:bg-slate-100/90' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    {/* 1. Ticker & Day-0 Timestamp */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-400 font-bold text-sm">{rec.ticker}</span>
                        <span className={`text-[11px] truncate max-w-[130px] ${textMuted}`}>
                          {rec.company || rec.name || '—'}
                        </span>
                      </div>
                      <div className={`text-[10px] mt-0.5 flex items-center gap-1.5 ${textMuted}`}>
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>Ranked: {rec.first_ranked_at ? String(rec.first_ranked_at).slice(0, 10) : '—'}</span>
                        {daysSince !== null && (
                          <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                            {daysSince}d ago
                          </span>
                        )}
                      </div>
                    </td>

                    {/* 2. Day-0 Price vs Current Price */}
                    <td className="py-3 px-3 text-right">
                      <div className={`font-bold ${textPrimary}`}>
                        Now: ${livePrice > 0 ? livePrice.toFixed(livePrice < 1 ? 3 : 2) : '0.00'}
                      </div>
                      <div className={`text-[10px] mt-0.5 ${textMuted}`}>
                        Day-0: ${firstPrice > 0 ? firstPrice.toFixed(firstPrice < 1 ? 3 : 2) : '—'}
                      </div>
                    </td>

                    {/* 3. Since Discovery % */}
                    <td className="py-3 px-3 text-right font-bold">
                      <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-xs ${
                        sincePct >= 0
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      }`}>
                        {sincePct >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {sincePct >= 0 ? '+' : ''}{sincePct.toFixed(2)}%
                      </span>
                    </td>

                    {/* 4. First-Seen Day-0 Math */}
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                          {rec.first_conviction || rec.conviction || 'N/A'}
                        </span>
                        {rec.first_quant_score !== undefined && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 text-[10px]">
                            QS: {Number(rec.first_quant_score).toFixed(1)}
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                          {rec.first_macd || rec.macd || 'MACD: —'}
                        </span>
                      </div>
                      <div className={`text-[10px] mt-1 ${textMuted}`}>
                        State: <span className="text-amber-300 font-semibold">{rec.coiled_spring_state || rec.compression_state || 'STANDARD'}</span>
                      </div>
                    </td>

                    {/* 5. Verified Vol Mult */}
                    <td className="py-3 px-3">
                      {volInfo.verified ? (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          volInfo.value >= 1.5
                            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}>
                          {volInfo.label} VERIFIED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          {volInfo.label}
                        </span>
                      )}
                    </td>

                    {/* 6. Lifetime MFE / MAE */}
                    <td className="py-3 px-3 text-right">
                      <div className="text-emerald-400 font-bold text-[11px]">
                        MFE: +{Math.max(0, mfePct).toFixed(1)}%
                      </div>
                      <div className="text-rose-400 text-[10px] mt-0.5">
                        MAE: {maePct.toFixed(1)}%
                      </div>
                    </td>

                    {/* 7. Lifecycle Status & Attribution */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          cat === 'BOUGHT_ACTIVE'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                            : cat === 'WATCHED_MISSED'
                              ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                              : cat === 'SUSPENDED_QUARANTINED'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                : 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                        }`}>
                          {cat.replace('_', ' ')}
                        </span>
                      </div>
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {tags.slice(0, 2).map((tag, i) => (
                            <span key={i} className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
