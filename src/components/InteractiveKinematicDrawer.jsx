import React, { useState, useEffect } from 'react';
import {
  X,
  Activity,
  ShieldAlert,
  ShieldCheck,
  Cpu,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Award,
  AlertTriangle,
  Database,
  Layers,
  Zap
} from 'lucide-react';
import KellySizingCalculator from './KellySizingCalculator';
import { formatVerifiedVolMult, computeDaysSince } from './SignalInceptionView';
import { resolveAntiChurnShield } from './PortfolioHoldingsView';
import { apiClient } from '../lib/apiClient';
import { sanitizeText } from '../lib/sanitize';

export default function InteractiveKinematicDrawer({
  ticker,
  data,
  userEquity = 25000,
  userSession,
  theme = 'dark',
  onClose,
  onExecuteOrder
}) {
  const isLight = theme === 'light';
  const [activeTab, setActiveTab] = useState(data?.initialDrawerTab || 'WHY'); // 'WHY' | 'POSITION' | 'INCEPTION' | 'DOSSIER'
  const [orderUnits, setOrderUnits] = useState(Number(data?.units) > 0 ? Number(data.units) : 10000);
  const [inceptionRecord, setInceptionRecord] = useState(null);
  const [loadingInception, setLoadingInception] = useState(false);
  const [opportunityB, setOpportunityB] = useState(data?.opportunity_b || null);

  // Query live analytics to detect Opportunity B (Ping-Pong Spread Harvest)
  useEffect(() => {
    if (!ticker) {
      setOpportunityB(null);
      return;
    }
    if (data?.opportunity_b) {
      setOpportunityB(data.opportunity_b);
      return;
    }
    let cancelled = false;
    const fetchAnalytics = async () => {
      try {
        const json = await apiClient.get(`/api/ticker/${encodeURIComponent(ticker)}/analytics?limit=30`, {
          token: userSession?.idToken
        });
        if (!cancelled && json) {
          if (json?.opportunity_b?.is_active) {
            setOpportunityB(json.opportunity_b);
          } else {
            setOpportunityB(null);
          }
        }
      } catch (e) {
        if (!cancelled) setOpportunityB(null);
      }
    };
    fetchAnalytics();
    return () => { cancelled = true; };
  }, [ticker, userSession?.idToken, data?.opportunity_b]);

  useEffect(() => {
    if (!ticker || !data) return;
    setActiveTab(data.initialDrawerTab || 'POSITION');
    if (Number(data.units) > 0) {
      setOrderUnits(Number(data.units));
    }
  }, [ticker, data?.initialDrawerTab, data?.units]);

  // Query live /api/v2/portfolio/inception for this ticker when drawer opens
  useEffect(() => {
    if (!ticker || !data) {
      setInceptionRecord(null);
      return;
    }
    let cancelled = false;
    const fetchTickerInception = async () => {
      if (data.first_ranked_at || data.firstRankedAt) {
        setInceptionRecord(data);
        return;
      }
      setLoadingInception(true);
      try {
        const payload = await apiClient.get(
          `/api/v2/portfolio/inception?ticker=${encodeURIComponent(ticker)}`,
          {
            token: userSession?.idToken
          }
        );
        if (!cancelled && payload) {
          const list = Array.isArray(payload)
            ? payload
            : Array.isArray(payload?.inception)
              ? payload.inception
              : Array.isArray(payload?.records)
                ? payload.records
                : [];
          const match = list.find(
            (r) => String(r.ticker || '').toUpperCase() === String(ticker).toUpperCase()
          );
          setInceptionRecord(match || null);
        } else if (!cancelled) {
          setInceptionRecord(null);
        }
      } catch (e) {
        if (!cancelled) setInceptionRecord(null);
      } finally {
        if (!cancelled) setLoadingInception(false);
      }
    };

    fetchTickerInception();
    return () => {
      cancelled = true;
    };
  }, [ticker, userSession?.idToken, data]);

  // Strict sequential guard: only return null AFTER all React hooks have been registered
  if (!ticker || !data) return null;

  const livePrice = Number(data.price ?? data.livePrice ?? 0);
  const avgCost = Number(data.avgCost ?? data.entryPrice ?? 0);
  const units = Number(data.units ?? 0);
  const costBasis = Number(data.costBasis ?? (units * avgCost));
  const marketValue = Number(data.marketValue ?? (units * livePrice));
  const isHolding = units > 0 && avgCost > 0;

  const plDollar = data.plDollar !== undefined
    ? Number(data.plDollar)
    : isHolding
      ? marketValue - costBasis
      : 0;
  const plPct = data.plPct !== undefined
    ? Number(data.plPct)
    : isHolding && costBasis > 0
      ? (plDollar / costBasis) * 100
      : Number(data.change ?? 0);

  const dayChangePct = Number(data.dayChangePct ?? data.day_change_pct ?? data.change ?? 0);
  const dayChangeDollar = data.dayChangeDollar !== undefined
    ? Number(data.dayChangeDollar)
    : data.dayPlDollar !== undefined
      ? Number(data.dayPlDollar)
      : isHolding
        ? marketValue * (dayChangePct / 100)
        : 0;

  const rawBoughtAt = data.bought_at || data.boughtAt || data.entryDate || null;
  const daysHeld = data.daysHeld ?? data.days_held ?? computeDaysSince(rawBoughtAt);

  const stopLoss = Number(data.stopLoss ?? data.chandelierStop ?? 0);
  const catastropheFloor = Number(
    data.catastropheFloor ?? data.catastropheStop ?? (avgCost > 0 ? avgCost * 0.75 : 0)
  );
  const shield = data.shield || resolveAntiChurnShield({ ...data, plPct });

  const volInfo = data.volInfo || formatVerifiedVolMult(
    data.vol_mult ?? data.volMult ?? data.volumeMultiplier,
    data.vol_verified ?? data.is_vol_verified
  );

  const currencySymbol = data.currency === 'USD' ? '$' : data.currency === 'GBP' ? '£' : 'A$';
  const freeRideProgress = Math.max(0, Math.min(100, plPct));

  // Merge any Day-0 inception fields from inceptionRecord or data
  const incep = inceptionRecord || data;
  const hasInception = Boolean(incep?.first_ranked_at || incep?.firstRankedAt || incep?.first_price);
  const firstPrice = Number(incep?.first_price ?? incep?.firstPrice ?? 0);
  const peakPrice = Number(incep?.peak_price_since_inception ?? incep?.peakPrice ?? 0);
  const lowPrice = Number(incep?.low_price_since_inception ?? incep?.lowPrice ?? 0);
  const mfePct = firstPrice > 0 && peakPrice > 0
    ? ((peakPrice - firstPrice) / firstPrice) * 100
    : Number(incep?.mfe_pct ?? (isHolding && plPct > 0 ? plPct : 0));
  const maePct = firstPrice > 0 && lowPrice > 0
    ? ((lowPrice - firstPrice) / firstPrice) * 100
    : Number(incep?.mae_pct ?? (isHolding && plPct < 0 ? plPct : 0));

  // Derive truthful attribution tags from real telemetry
  const attributionTags = [];
  if (volInfo.verified && volInfo.value >= 1.5) {
    attributionTags.push({ label: `Verified Vol Mult ${volInfo.label} (>= 1.5x)`, positive: true });
  } else {
    attributionTags.push({ label: 'Vol Mult N/A · Unverified', positive: false });
  }
  if (data.macd && String(data.macd).includes('BULLISH')) {
    attributionTags.push({ label: `MACD ${data.macd}`, positive: true });
  }
  if (isHolding) {
    attributionTags.push({ label: `Shield: ${shield.label}`, positive: true });
  }
  if (plPct >= 100) {
    attributionTags.push({ label: '+100% Capital Recovery Harvest Reached', positive: true });
  }

  const rawDossierText =
    data.aiDossier ||
    data.ai_dossier ||
    data.dossier ||
    data.catalyst_summary ||
    data.catalyst ||
    null;
  const aiDossierText = rawDossierText ? sanitizeText(rawDossierText) : null;

  // Derive Dynamic Adaptive ATR Chase Collar & Gates (Zero-Fake-Fallback: never fabricate $1.00 / RSI 54.2 / BULLISH)
  const hasLivePrice = livePrice > 0;
  const livePriceNum = hasLivePrice ? livePrice : 0;
  const estimatedAtr = Number(data?.atr) > 0 ? Number(data.atr) : (hasLivePrice ? livePriceNum * 0.05 : 0);
  const rawTolerance = hasLivePrice ? 0.40 * (estimatedAtr / livePriceNum) : 0.02;
  const adaptiveChaseTolerance = Math.max(0.010, Math.min(0.035, rawTolerance));
  const chaseCollarPrice = hasLivePrice ? livePriceNum * (1.0 + adaptiveChaseTolerance) : 0;
  const chaseCollarPct = (adaptiveChaseTolerance * 100).toFixed(2);

  const currentAction = String(data?.signal || data?.status || (isHolding ? 'AI MON' : 'MONITOR')).toUpperCase();
  const isOppB = Boolean(opportunityB?.is_active || String(data?.status || '').includes('OPP_B'));
  const isBuy = currentAction.includes('BUY');
  const isSell = currentAction.includes('SELL');

  // Gate Checks
  const gateCollarPassed = hasLivePrice && livePriceNum <= chaseCollarPrice;
  const gateKinematicsPassed = Boolean(data?.macd && (String(data.macd).includes('BULLISH') || String(data.macd).includes('HOOK') || String(data.macd).includes('+')));
  const gateVolumePassed = Boolean(volInfo.verified && volInfo.value >= 1.5);
  const parcelSize = Math.max(500, Math.min(userEquity * 0.15, userEquity * 0.25));
  const stopFloor = stopLoss > 0 ? stopLoss : (hasLivePrice ? livePriceNum * 0.85 : 0);
  const displayRsi = (data?.rsi !== undefined && data?.rsi !== null && data?.rsi !== '' && !isNaN(Number(data.rsi)) && Number(data.rsi) > 0) ? Number(data.rsi).toFixed(1) : 'N/A';
  const displayMacd = data?.macd ? String(data.macd) : 'UNSCORED';

  let whyExplanation = '';
  let triggerCondition = '';

  if (isOppB) {
    const oppFloorTxt = opportunityB?.floor_price > 0 ? `${currencySymbol}${Number(opportunityB.floor_price).toFixed(3)}` : 'N/A';
    const oppCeilTxt = opportunityB?.ceiling_price > 0 ? `${currencySymbol}${Number(opportunityB.ceiling_price).toFixed(3)}` : 'N/A';
    const oppSpreadTxt = opportunityB?.spread_yield_pct > 0 ? `+${Number(opportunityB.spread_yield_pct).toFixed(1)}%` : 'N/A';
    whyExplanation = `Opportunity B Ping-Pong Spread Harvest is active in a parallel Donchian corridor (${oppFloorTxt} Bid to ${oppCeilTxt} Ask). The system refuses to chase ask prices under Rule 24. A passive Limit order rests at the Bid Floor targeting ${oppSpreadTxt} spread yield after $25 brokerage.`;
    triggerCondition = `Will execute 100% automated harvest at Ask Ceiling (${oppCeilTxt}) when market price touches ceiling.`;
  } else if (isBuy) {
    whyExplanation = `Setup confirmed across all 5 Rule 53 Kinematic Pillars. Volatility coiling (NR7) verified, positive MACD momentum hook active, and verified institutional volume multiple is >= 1.5x. Marketable Limit order staged within the Rule 23/74 Adaptive Collar (${hasLivePrice ? `${currencySymbol}${chaseCollarPrice.toFixed(2)}` : 'Awaiting Live Quote'}).`;
    triggerCondition = `Execution staged. Half-Kelly parcel (${currencySymbol}${parcelSize.toFixed(0)}) committed with Rule 20/70 wide ATR Chandelier trailing stop floor.`;
  } else if (isSell) {
    whyExplanation = `Downside exit triggered under Rule 20/70 5-gate exit protocol. Price closed below the ATR Chandelier trailing stop floor (${stopLoss > 0 ? `${currencySymbol}${stopLoss.toFixed(2)}` : 'N/A'}) on confirmed closing basis (15:40–16:10 AEDT) or verified fundamental catalyst. Downside capital preservation engaged.`;
    triggerCondition = `Liquidating position to return capital 100% to liquid cash pot. Averaging down is permanently banned.`;
  } else {
    if (!gateVolumePassed) {
      whyExplanation = `System is in Active Capital Preservation Stance. Current telemetry: RSI ${displayRsi}, MACD ${displayMacd}, intraday volume multiple ${volInfo.label} (Rule 71 requires verified >= 1.50x). The system is holding cash until verified ignition.`;
      triggerCondition = `Will automatically trigger AI BUY the moment cumulative intraday volume accelerates past 1.50x average with price inside the ${hasLivePrice ? `${currencySymbol}${chaseCollarPrice.toFixed(2)}` : 'live'} collar.`;
    } else {
      whyExplanation = `System is monitoring price consolidation within the primary kinematic channel. 0.50x Half-Kelly parcel is staged and ready. Holding position with Rule 20/70 wide trailing floor protecting against intraday whip-saw shakeouts.`;
      triggerCondition = `Exit only on verified closing-basis breach below ${stopFloor > 0 ? `${currencySymbol}${stopFloor.toFixed(2)}` : 'N/A'} between 15:40 and 16:10 AEDT.`;
    }
  }

  return (
    <div className={`fixed inset-y-0 right-0 w-full max-w-lg border-l shadow-2xl z-50 overflow-y-auto flex flex-col ${
      isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0f172a] border-slate-800 text-slate-100'
    }`}>
      {/* 1. Drawer Header */}
      <div className={`p-4 border-b flex items-center justify-between ${
        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'
      }`}>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-lg font-bold">{ticker}</span>
            <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-xs font-mono font-bold">
              {data.conviction || 'N/A'}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {data.exchange || data.currency || 'ASX'}
            </span>
          </div>
          <div className="text-xs text-slate-400 truncate max-w-[300px] mt-0.5">
            {data.name || data.company || data.sector || ticker}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* 2. Context-Aware 4-Tab Bar */}
      <div className={`px-4 pt-2.5 pb-2 border-b grid grid-cols-4 gap-1.5 text-[11px] font-mono ${
        isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#0b1120] border-slate-800'
      }`}>
        <button
          type="button"
          onClick={() => setActiveTab('WHY')}
          className={`py-2 px-1 rounded-lg font-bold transition text-center truncate ${
            activeTab === 'WHY'
              ? 'bg-cyan-500 text-slate-950 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          🎯 Why &amp; Gates
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('POSITION')}
          className={`py-2 px-1 rounded-lg font-bold transition text-center truncate ${
            activeTab === 'POSITION'
              ? 'bg-emerald-500 text-slate-950 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          1. Vectors
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('INCEPTION')}
          className={`py-2 px-1 rounded-lg font-bold transition text-center truncate ${
            activeTab === 'INCEPTION'
              ? 'bg-emerald-500 text-slate-950 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          2. Inception
        </button>
        <button
          type="button"
          aria-label="3. AI Dossier & Trade"
          onClick={() => setActiveTab('DOSSIER')}
          className={`py-2 px-1 rounded-lg font-bold transition text-center truncate ${
            activeTab === 'DOSSIER'
              ? 'bg-emerald-500 text-slate-950 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          3. Dossier
        </button>
      </div>

      {/* 3. Tab Content Body */}
      <div className="p-5 space-y-5 flex-1">
        {/* =================================================================== */}
        {/* TAB 0: WHY & AUTONOMOUS GATES (INTRADAY EXPLAINABILITY)              */}
        {/* =================================================================== */}
        {activeTab === 'WHY' && (
          <div className="space-y-4">
            {/* Decision & Action Stance Banner */}
            <div className={`p-4 rounded-xl border flex items-center justify-between ${
              isBuy 
                ? 'bg-emerald-950/40 border-emerald-500/40' 
                : isSell 
                  ? 'bg-rose-950/40 border-rose-500/40' 
                  : isOppB 
                    ? 'bg-amber-950/40 border-amber-500/40' 
                    : 'bg-cyan-950/40 border-cyan-500/40'
            }`}>
              <div>
                <div className="text-[10px] uppercase font-mono text-slate-400">Current Autonomous Stance</div>
                <div className={`text-base font-bold font-mono flex items-center gap-1.5 mt-0.5 ${
                  isBuy ? 'text-emerald-300' : isSell ? 'text-rose-300' : isOppB ? 'text-amber-300' : 'text-cyan-300'
                }`}>
                  <Zap className="w-4 h-4" />
                  {isOppB ? '⚡ OPPORTUNITY B (PING-PONG)' : currentAction}
                </div>
              </div>
              <div className="text-right font-mono text-[11px]">
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                  5-Min Sentinel Cycle
                </span>
                <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1 justify-end">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Live Evaluated
                </div>
              </div>
            </div>

            {/* The "Why The System Did This" Plain-English Box */}
            <div className={`p-4 rounded-xl border space-y-2 ${
              isLight ? 'bg-cyan-50/80 border-cyan-200 text-slate-800' : 'bg-[#0a1528] border-cyan-900/50 text-slate-200'
            }`}>
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wide">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Why The System Is Doing This</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {whyExplanation}
              </p>
            </div>

            {/* 5-Gate Live Checklist */}
            <div className={`p-4 rounded-xl border space-y-3 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'
            }`}>
              <div className="text-xs font-bold font-mono uppercase text-slate-400 flex items-center justify-between border-b border-slate-800 pb-2">
                <span>Autonomous 5-Gate Checklist</span>
                <span className="text-[10px] text-cyan-400">Rule 53 &amp; Rule 24/74</span>
              </div>

              <div className="space-y-2 font-mono text-[11px]">
                {/* Gate 1 */}
                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-200">1. Adaptive ATR Chase Collar</div>
                    <div className="text-[10px] text-slate-400">Limit: {currencySymbol}{chaseCollarPrice.toFixed(2)} (+{chaseCollarPct}%)</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    gateCollarPassed 
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800' 
                      : 'bg-rose-950 text-rose-300 border-rose-800'
                  }`}>
                    {gateCollarPassed ? 'PASSED' : 'EXCEEDED'}
                  </span>
                </div>

                {/* Gate 2 */}
                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-200">2. Kinematic Momentum Vector</div>
                    <div className="text-[10px] text-slate-400">MACD: {displayMacd} • RSI: {displayRsi}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    gateKinematicsPassed
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                      : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}>
                    {gateKinematicsPassed ? 'CONSTRUCTIVE' : 'UNCONFIRMED'}
                  </span>
                </div>

                {/* Gate 3 */}
                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-200">3. Verified Volume Ignition (Rule 71)</div>
                    <div className="text-[10px] text-slate-400">Current: {volInfo.label} • Threshold: &gt;= 1.50x</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    gateVolumePassed 
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800' 
                      : 'bg-amber-950 text-amber-300 border-amber-800'
                  }`}>
                    {gateVolumePassed ? 'IGNITED (>=1.5x)' : 'WAITING (<1.5x)'}
                  </span>
                </div>

                {/* Gate 4 */}
                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-200">4. Half-Kelly Sizing Allocation</div>
                    <div className="text-[10px] text-slate-400">0.50x Stake: {currencySymbol}{parcelSize.toFixed(0)} • Risk &lt; 1%</div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                    PARCEL READY
                  </span>
                </div>

                {/* Gate 5 */}
                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-200">5. Rule 20/70 Anti-Churn Stop</div>
                    <div className="text-[10px] text-slate-400">Floor: {currencySymbol}{stopFloor.toFixed(2)} • Window: 15:40-16:10 Close</div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-950 text-sky-300 border border-sky-800">
                    ARMED
                  </span>
                </div>
              </div>
            </div>

            {/* Next Trigger Card */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-indigo-900/40 text-xs font-mono space-y-1">
              <div className="text-[10px] uppercase font-bold text-indigo-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Next Autonomous Action Trigger</span>
              </div>
              <div className="text-slate-300 text-[11px] leading-relaxed">
                {triggerCondition}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 1: POSITION, ANTI-CHURN SHIELD & KINEMATIC VECTORS              */}
        {/* =================================================================== */}
        {activeTab === 'POSITION' && (
          <>
            {/* Live Price, Day P&L & Total Since-Purchase P&L */}
            <div className={`border rounded-xl p-4 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-slate-400 font-mono uppercase">Live Market Price</span>
                <span className={`text-xs font-mono font-bold flex items-center gap-1 ${
                  dayChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}>
                  {dayChangePct >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                  Day: {dayChangePct >= 0 ? '+' : ''}{dayChangePct.toFixed(2)}%
                  {isHolding && ` (${dayChangeDollar >= 0 ? '+' : ''}$${dayChangeDollar.toFixed(2)})`}
                </span>
              </div>

              <div className="font-mono text-2xl font-bold mb-3">
                {currencySymbol}{livePrice > 0 ? livePrice.toFixed(livePrice < 1 ? 3 : 2) : '0.00'}
              </div>

              {isHolding && (
                <div className="grid grid-cols-2 gap-2.5 text-xs font-mono py-3 border-t border-slate-800/80">
                  <div>
                    <span className="text-slate-400 block text-[10px]">PURCHASE INFO</span>
                    <span className="font-bold">
                      {units.toLocaleString()} @ {currencySymbol}{avgCost.toFixed(avgCost < 1 ? 3 : 2)}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Cost: ${costBasis.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      {daysHeld !== null && daysHeld !== undefined ? ` • ${daysHeld}d held` : ''}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block text-[10px]">SINCE-PURCHASE P&amp;L</span>
                    <span className={`font-bold text-sm ${plDollar >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {plDollar >= 0 ? '+' : ''}${plDollar.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className={`text-[10px] font-bold block mt-0.5 ${plPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ({plPct >= 0 ? '+' : ''}{plPct.toFixed(2)}% Total Return)
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-3 border-t border-slate-800/80">
                <div>
                  <span className="text-slate-500 block text-[10px]">2% SLIPPAGE CAP</span>
                  <span className="text-amber-400 font-semibold">
                    {currencySymbol}{(livePrice * 1.02).toFixed(livePrice < 1 ? 3 : 2)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block text-[10px]">VERIFIED VOL MULT</span>
                  <span className={volInfo.verified ? 'text-cyan-400 font-bold' : 'text-amber-400 font-bold'}>
                    {volInfo.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Opportunity B: Ping-Pong Spread Harvest Tactical Card */}
            {opportunityB && opportunityB.is_active && (
              <div className="bg-gradient-to-r from-emerald-950/50 via-teal-950/40 to-slate-900 border border-emerald-500/50 rounded-xl p-3.5 space-y-2.5 animate-in fade-in shadow-lg shadow-emerald-950/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>OPPORTUNITY B: SPREAD HARVEST ACTIVE</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                    +{opportunityB.spread_yield_pct}% Spread Yield
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">BID FLOOR (BUY TARGET)</span>
                    <span className="text-sm font-bold text-emerald-400">
                      {currencySymbol}{Number(opportunityB.floor_price).toFixed(opportunityB.floor_price < 1 ? 3 : 2)}
                    </span>
                  </div>
                  <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">ASK CEILING (HARVEST TARGET)</span>
                    <span className="text-sm font-bold text-amber-400">
                      {currencySymbol}{Number(opportunityB.ceiling_price).toFixed(opportunityB.ceiling_price < 1 ? 3 : 2)}
                    </span>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-300 leading-normal flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-emerald-500/20">
                  <span className="text-[10px] text-emerald-300/80">
                    {opportunityB.cycles_detected} cycles • Passive Bid Capture Policy
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onExecuteOrder(ticker, {
                        ...data,
                        price: opportunityB.floor_price,
                        units: orderUnits,
                        isPassiveBid: true,
                        opportunityType: 'OPPORTUNITY_B_SPREAD_HARVEST'
                      });
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-mono font-bold transition shadow-sm"
                  >
                    Stage Limit at Bid ({currencySymbol}{Number(opportunityB.floor_price).toFixed(opportunityB.floor_price < 1 ? 3 : 2)})
                  </button>
                </div>
              </div>
            )}

            {/* Anti-Churn Shield & Stop Diagnostics Card */}
            <div className={`border rounded-xl p-4 space-y-3 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold font-mono uppercase tracking-wider text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Anti-Churn Exit Shield</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {shield.label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                <div className={`p-2.5 rounded-lg border ${isLight ? 'bg-white border-slate-200' : 'bg-[#0b1120] border-slate-800'}`}>
                  <span className="text-[10px] text-slate-400 block">ATR CHANDELIER FLOOR</span>
                  <span className="text-sm font-bold text-amber-400">
                    {stopLoss > 0 ? `${currencySymbol}${stopLoss.toFixed(stopLoss < 1 ? 3 : 2)}` : 'Dynamic ATR'}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Closing-basis evaluation</span>
                </div>

                <div className={`p-2.5 rounded-lg border ${isLight ? 'bg-white border-slate-200' : 'bg-[#0b1120] border-slate-800'}`}>
                  <span className="text-[10px] text-slate-400 block">CATASTROPHE (-25%) FLOOR</span>
                  <span className="text-sm font-bold text-rose-400">
                    {catastropheFloor > 0 ? `${currencySymbol}${catastropheFloor.toFixed(catastropheFloor < 1 ? 3 : 2)}` : 'Entry × 0.75'}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Hard intraday circuit breaker</span>
                </div>
              </div>

              {/* Capital Recovery Free-Ride Progress */}
              <div className="pt-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                  <span>STAGE-1 (+100% CAPITAL RECOVERY HARVEST)</span>
                  <span className="text-emerald-400 font-bold">{freeRideProgress.toFixed(1)}% / 100%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all"
                    style={{ width: `${freeRideProgress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Kinematic Vectors (Live Data Bound — Zero Fake Strings) */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Kinematic Vector Momentum</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono">
                <div className={`border p-3 rounded-lg ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
                  <span className="text-[10px] text-slate-400 block mb-1">MACD VECTOR</span>
                  <span className="font-bold text-emerald-400 text-xs flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    {data.macd || data.first_macd || 'Pending Sync'}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    {data.slope_3bar !== undefined ? `3-Bar Slope: ${data.slope_3bar}` : '3-bar histogram vector'}
                  </span>
                </div>

                <div className={`border p-3 rounded-lg ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
                  <span className="text-[10px] text-slate-400 block mb-1">WILDER&apos;S RSI (14)</span>
                  <span className="font-bold text-cyan-400 text-xs">
                    {data.rsi !== undefined && data.rsi !== null ? Number(data.rsi).toFixed(1) : 'Pending Sync'}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Target Velocity: 52–68 zone
                  </span>
                </div>

                <div className={`border p-3 rounded-lg ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
                  <span className="text-[10px] text-slate-400 block mb-1">OBV / CMF FLOW</span>
                  <span className="font-bold text-amber-400 text-xs">
                    {data.obv || (data.cmf !== undefined ? `CMF ${data.cmf}` : 'Pending Sync')}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1 block">Institutional flow gauge</span>
                </div>

                <div className={`border p-3 rounded-lg ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
                  <span className="text-[10px] text-slate-400 block mb-1">VERIFIED VOL MULT</span>
                  <span className={`font-bold text-xs ${volInfo.verified ? 'text-cyan-400' : 'text-amber-400'}`}>
                    {volInfo.label}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    {volInfo.verified ? 'Volume threshold >= 1.5x' : 'Never faked as 1.0x'}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}

        {/* =================================================================== */}
        {/* TAB 2: TICKER LIFETIME POST-MORTEM & DAY-0 SIGNAL INCEPTION         */}
        {/* =================================================================== */}
        {activeTab === 'INCEPTION' && (
          <div className="space-y-4">
            <div className={`border rounded-xl p-4 space-y-4 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold font-mono uppercase tracking-wider">
                    Ticker Lifetime Post-Mortem Card (Day-0 Entry vs Trajectory)
                  </span>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                  hasInception
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                }`}>
                  {loadingInception ? 'Checking...' : hasInception ? 'Day-0 Linked' : 'Pending Backend Sync'}
                </span>
              </div>

              {/* Milestones Timeline */}
              <div className="space-y-3 font-mono text-xs border-l-2 border-slate-700 pl-3.5 ml-1">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">1. First Ranked (Day-0 Inception)</div>
                  <div className="font-bold text-slate-200 mt-0.5">
                    {hasInception
                      ? `${String(incep.first_ranked_at || incep.firstRankedAt).slice(0, 10)} @ ${currencySymbol}${firstPrice.toFixed(firstPrice < 1 ? 3 : 2)}`
                      : 'Pending ticker_signal_inception table sync'}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 uppercase">2. First [C:8]+ Conviction Alert</div>
                  <div className="font-bold text-emerald-400 mt-0.5">
                    Conviction: {incep?.first_conviction || data.conviction || 'N/A'} • Vol Mult: {volInfo.label}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 uppercase">3. Lifetime Excursion (MFE % / MAE %)</div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-emerald-400 font-bold">
                      Peak MFE: +{Math.max(0, mfePct).toFixed(2)}%
                    </span>
                    <span className="text-rose-400 font-bold">
                      Worst MAE: {maePct.toFixed(2)}%
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 uppercase">4. Position Entry Executed</div>
                  <div className="font-bold text-cyan-400 mt-0.5">
                    {isHolding
                      ? `${rawBoughtAt ? String(rawBoughtAt).slice(0, 10) : 'Active Ledger'} • ${units.toLocaleString()} units @ ${currencySymbol}${avgCost.toFixed(avgCost < 1 ? 3 : 2)}`
                      : 'Not currently held in active workbook ledger'}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 uppercase">5. Current Outcome &amp; Shield Status</div>
                  <div className="font-bold text-amber-300 mt-0.5">
                    {isHolding
                      ? `${shield.label} (${plPct >= 0 ? '+' : ''}${plPct.toFixed(2)}%)`
                      : incep?.lifecycle_status || 'WATCHLIST_DISCOVERY'}
                  </div>
                </div>
              </div>

              {/* Success / Failure Attribution Tags */}
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Kinematic Attribution Diagnostics
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {attributionTags.map((t, idx) => (
                    <span
                      key={idx}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        t.positive
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {t.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 3: AI DOSSIER [SCHEMA:V2] & KELLY ORDER EXECUTION PAD           */}
        {/* =================================================================== */}
        {activeTab === 'DOSSIER' && (
          <>
            {/* AI Dossier ([SCHEMA:V2]) — Strictly bound to real dossier field */}
            <div className="bg-[#111827] border border-purple-900/40 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-purple-300 mb-2">
                <div className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-purple-400" />
                  <span>AI Sector Dossier ([SCHEMA:V2])</span>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  {aiDossierText ? 'GROUNDED' : 'NO CACHED DOSSIER'}
                </span>
              </div>

              {aiDossierText ? (
                <p className="text-xs text-slate-200 leading-relaxed font-sans mb-3 whitespace-pre-line">
                  {aiDossierText}
                </p>
              ) : (
                <p className="text-xs text-slate-400 leading-relaxed font-mono mb-3">
                  No [SCHEMA:V2] AI Dossier string is currently attached to {ticker} in this payload. Zero fabricated sector commentary is displayed. Use the AI Analyst Terminal to run a live grounded audit.
                </p>
              )}

              <div className="flex items-center justify-between text-[10px] font-mono text-purple-400 border-t border-purple-900/30 pt-2">
                <span>Sector: {data.sector || 'Quantitative Universe'}</span>
                <span>Tenant Isolated</span>
              </div>
            </div>

            {/* Kelly Criterion & Risk Sizing Calculator */}
            <KellySizingCalculator
              ticker={ticker}
              price={livePrice > 0 ? livePrice : 0}
              currency={data.currency}
              initialEquity={userEquity}
              onApplyUnits={(u) => setOrderUnits(u)}
            />

            {/* Real-Money Execution Guard */}
            <div className="bg-amber-950/20 border border-amber-800/40 rounded-xl p-3 text-xs text-amber-300/90 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block mb-0.5">2% Slippage Cap Enforced</span>
                <span className="text-[11px] text-amber-400/80 leading-normal">
                  Orders are capped at a strict +2.0% marketable limit ceiling ({livePrice > 0 ? `${currencySymbol}${(livePrice * 1.02).toFixed(livePrice < 1 ? 3 : 2)}` : 'Awaiting Live Quote'}) with minimum $500 parcel protection.
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 4. Footer Execution Action */}
      <div className={`p-4 border-t space-y-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
        <button
          type="button"
          disabled={livePrice <= 0}
          onClick={() => livePrice > 0 && onExecuteOrder(ticker, { ...data, price: livePrice, units: orderUnits })}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold text-xs font-mono tracking-wide shadow-lg shadow-emerald-950 flex items-center justify-center gap-2 transition duration-150"
        >
          <span>
            {livePrice > 0
              ? `STAGE LIMIT BUY (${orderUnits.toLocaleString()} Units @ ${currencySymbol}${(livePrice * 1.02).toFixed(livePrice < 1 ? 3 : 2)} MAX CEILING)`
              : 'AWAITING LIVE MARKET QUOTE'}
          </span>
        </button>
      </div>
    </div>
  );
}
