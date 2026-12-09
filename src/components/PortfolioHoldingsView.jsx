import React, { useState, useEffect, useMemo } from 'react';
import {
  Briefcase,
  TrendingUp,
  DollarSign,
  ShieldAlert,
  ShieldCheck,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Database,
  RefreshCw,
  Sliders,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Clock,
  Activity,
  ChevronDown,
  AlertTriangle,
  SlidersHorizontal
} from 'lucide-react';
import SignalInceptionView, { formatVerifiedVolMult, computeDaysSince } from './SignalInceptionView';
import { apiClient } from '../lib/apiClient';
import { useFleetPortfolio } from '../hooks';

// Helper: resolve Anti-Churn Shield state badge (replacing legacy tight -8% displays)
export function resolveAntiChurnShield(pos) {
  const rawShield = String(
    pos.shieldState || pos.shield_state || pos.exit_shield || pos.status || ''
  ).toUpperCase();
  const plPct = Number(pos.plPct ?? 0);

  if (rawShield.includes('WICK') || rawShield.includes('INTRADAY')) {
    return {
      code: 'HOLD_INTRADAY_WICK_SHIELD',
      label: 'HOLD_INTRADAY_WICK_SHIELD',
      tone: 'amber',
      desc: 'Closing-Basis Shield active (Intraday wick ignored)'
    };
  }
  if (plPct >= 100 || rawShield.includes('FREE_RIDE') || rawShield.includes('RULE_42')) {
    return {
      code: 'FREE_RIDE_HARVEST',
      label: 'FREE_RIDE_HARVEST',
      tone: 'cyan',
      desc: 'Stage-2 Capital Recovered Runner + ATR Chandelier'
    };
  }
  return {
    code: 'HOLD_FAITH_IN_MATH',
    label: rawShield && rawShield !== 'ACTIVE' && rawShield !== 'OPEN' ? rawShield : 'HOLD_FAITH_IN_MATH',
    tone: 'emerald',
    desc: 'ATR Chandelier + Closing-Basis Shield'
  };
}

export default function PortfolioHoldingsView({
  userSession,
  onSelectTicker,
  onUpdateSession,
  onNavigateToFleetSetup,
  onNavigateToCockpit,
  isMobileMode = false,
  theme = 'dark'
}) {
  const isLight = theme === 'light';
  const isAdminSession = Boolean(
    userSession?.isAdmin ||
    userSession?.role === 'SUPERADMIN' ||
    userSession?.role === 'ADMIN'
  );

  const getWorkbookBadge = (wbId) => {
    switch (wbId) {
      case 'pennymines-workbook':
        return { name: 'pennymines_', tag: 'Coiled Springs', color: isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' };
      case 'ai-trader-workbook':
        return { name: 'AI_trader_', tag: 'Moonshots', color: isLight ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-purple-500/15 text-purple-300 border-purple-500/40' };
      case '100-asx-workbook':
        return { name: '100_ASX', tag: 'Bluechips', color: isLight ? 'bg-blue-100 text-blue-800 border-blue-300' : 'bg-blue-500/15 text-blue-300 border-blue-500/40' };
      case 'special-workbook':
        return { name: 'Special QUANT', tag: 'Reserve', color: isLight ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-amber-500/15 text-amber-300 border-amber-500/40' };
      default:
        return { name: wbId || 'Primary', tag: 'Workbook', color: isLight ? 'bg-slate-200 text-slate-700 border-slate-300' : 'bg-slate-800 text-slate-300 border-slate-700' };
    }
  };

  // Zero-Fake-Fallback Law (Rule 27/78): Never seed hardcoded demo workbooks or holdings.
  const [selectedWorkbook, setSelectedWorkbook] = useState('ALL');
  const [activeSubTab, setActiveSubTab] = useState('ACTIVE_HOLDINGS'); // 'ACTIVE_HOLDINGS' | 'SIGNAL_INCEPTION'
  const [workbooks, setWorkbooks] = useState([]);
  const [holdings, setHoldings] = useState([]);
  const [accessTier, setAccessTier] = useState(() => (isAdminSession ? 'SUPERADMIN_FLEET' : 'ISOLATED_CLIENT_ENCLAVE'));
  const { data: fleetData, isLoading, refetch: refetchFleet } = useFleetPortfolio(userSession?.idToken);
  const loading = isLoading;

  // Touch Swipe Gesture Tracking for Mobile rolling bar
  const [touchStartX, setTouchStartX] = useState(null);
  const [touchStartY, setTouchStartY] = useState(null);

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      setTouchStartX(e.touches[0].clientX);
      setTouchStartY(e.touches[0].clientY);
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartX === null || !e.changedTouches || e.changedTouches.length === 0) return;
    const diffX = e.changedTouches[0].clientX - touchStartX;
    const diffY = e.changedTouches[0].clientY - (touchStartY ?? 0);
    // Only trigger horizontal roll if horizontal swipe is dominant and exceeds 40px
    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
      if (diffX < 0) {
        // Swiped Left -> roll to Day Zero Tracker
        setActiveSubTab('SIGNAL_INCEPTION');
      } else {
        // Swiped Right -> roll to Active Holdings
        setActiveSubTab('ACTIVE_HOLDINGS');
      }
    }
    setTouchStartX(null);
    setTouchStartY(null);
  };

  // Emergency Stopped Workbook Tracking (Persisted in localStorage)
  const [stoppedWorkbookIds, setStoppedWorkbookIds] = useState(() => {
    try {
      const stored = localStorage.getItem('titan_emergency_stopped_workbooks');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch (e) {
      return new Set();
    }
  });

  const isWorkbookHalted = (wb) => {
    if (!wb) return false;
    return (
      wb.emergency_stop === true ||
      wb.is_stopped === true ||
      wb.execution_mode === 'EMERGENCY_STOP' ||
      wb.execution_mode === 'HALTED' ||
      wb.status === 'STOPPED' ||
      wb.status === 'EMERGENCY_STOP' ||
      stoppedWorkbookIds.has(wb.id)
    );
  };

  const handleToggleEmergencyHalt = (wbId) => {
    setStoppedWorkbookIds(prev => {
      const next = new Set(prev);
      if (next.has(wbId)) {
        next.delete(wbId);
      } else {
        next.add(wbId);
      }
      try {
        localStorage.setItem('titan_emergency_stopped_workbooks', JSON.stringify([...next]));
      } catch (e) {}
      return next;
    });
  };

  const handleClearAllHalts = () => {
    setStoppedWorkbookIds(new Set());
    try {
      localStorage.removeItem('titan_emergency_stopped_workbooks');
    } catch (e) {}
  };

  // Capital Calibration
  const [capitalInput, setCapitalInput] = useState(String(userSession?.startingCapital || 25000));
  const [currencyInput, setCurrencyInput] = useState(userSession?.currency || 'AUD');
  const [savingCapital, setSavingCapital] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (fleetData) {
      if (Array.isArray(fleetData.workbooks) && fleetData.workbooks.length > 0) {
        setWorkbooks(fleetData.workbooks);
      }
      if (Array.isArray(fleetData.holdings)) {
        setHoldings(fleetData.holdings);
      }
      setAccessTier(fleetData.access_tier || (isAdminSession ? 'SUPERADMIN_FLEET' : 'ISOLATED_CLIENT_ENCLAVE'));
      if (fleetData.workbooks?.length > 0 && selectedWorkbook === 'ALL' && fleetData.access_tier !== 'SUPERADMIN_FLEET') {
        setSelectedWorkbook(fleetData.workbooks[0].id);
      }
    }
  }, [fleetData, isAdminSession]);

  const fetchFleetData = () => {
    refetchFleet();
  };

  const handleSaveCustomCapital = async (overrideAmount) => {
    const num = overrideAmount !== undefined ? overrideAmount : parseFloat(String(capitalInput).replace(/[^0-9.]/g, ''));
    if (isNaN(num) || num < 100) return;
    setCapitalInput(String(num));
    setSavingCapital(true);
    setSavedNotice('');

    try {
      await apiClient.post('/api/v2/tenants/onboard', {
        spreadsheet_id: userSession?.spreadsheetId || 'PRIMARY-NODE',
        portfolio_name: `${userSession?.name || 'Client'} Trading Sheet`,
        currency: currencyInput,
        starting_capital: num,
        kelly_fraction: userSession?.kellyFraction || 0.50,
        chase_limit_pct: userSession?.chaseLimitPct || 2.0
      }, {
        token: userSession?.idToken
      });

      if (onUpdateSession) {
        onUpdateSession({
          ...userSession,
          startingCapital: num,
          currency: currencyInput
        });
      }
      setSavedNotice(`Updated pool to ${currencyInput} $${num.toLocaleString()}`);
      fetchFleetData();
      setTimeout(() => setSavedNotice(''), 3000);
    } catch (e) {
      console.warn('Save capital notice:', e);
    } finally {
      setSavingCapital(false);
    }
  };

  const fallbackSheet = {
    id: userSession?.spreadsheetId || 'CLIENT-SHEET',
    name: `${userSession?.name || 'My'} Isolated Sheet`,
    exchange: currencyInput,
    equity: Number(capitalInput) || 25000,
    cash: Number(capitalInput) || 25000,
    openPositions: 0,
    dayPl: 0,
    dayPlPct: 0,
    wins: 0,
    losses: 0,
    totalClosedTrades: 0,
    winRatePct: null,
    openWinners: 0,
    openLosers: 0,
    openWinRatePct: null
  };

  const activeWb = workbooks.find(w => w.id === selectedWorkbook) || workbooks[0] || fallbackSheet;
  const filteredHoldings = useMemo(() => {
    return selectedWorkbook === 'ALL'
      ? holdings
      : holdings.filter(h => h.workbook === selectedWorkbook);
  }, [holdings, selectedWorkbook]);

  // Aggregate Banking Strip Totals (Today's P&L, If-Sold Unrealized P&L, Closed Realized P&L, and Win/Loss Ratio)
  const summaryStats = useMemo(() => {
    let totalCostBasis = 0;
    let totalMarketVal = 0;
    let totalUnrealizedPl = 0;
    let totalNetProceedsIfSold = 0;
    let totalNetPlIfSold = 0;
    let summedDayPl = 0;
    let summedPrevMktVal = 0;
    let hasHoldingDayPl = false;
    let liveOpenWinners = 0;
    let liveOpenLosers = 0;

    filteredHoldings.forEach((pos) => {
      const units = Number(pos.units || 0);
      const avgCost = Number(pos.avgCost || pos.entryPrice || 0);
      const livePrice = Number(pos.livePrice || pos.price || 0);
      const prevClose = Number(pos.prevClose || 0);
      const costBasis = Number(pos.costBasis || (units * avgCost));
      const mktVal = Number(pos.marketValue || (units * livePrice));
      const plDollar = pos.plDollar !== undefined ? Number(pos.plDollar) : (mktVal - costBasis);
      const netProceeds = pos.netProceedsIfSold !== undefined ? Number(pos.netProceedsIfSold) : Math.max(0, mktVal - 5);
      const netPlSold = pos.netPlIfSold !== undefined ? Number(pos.netPlIfSold) : (netProceeds - costBasis);

      totalCostBasis += costBasis;
      totalMarketVal += mktVal;
      totalUnrealizedPl += plDollar;
      totalNetProceedsIfSold += netProceeds;
      totalNetPlIfSold += netPlSold;

      if (plDollar > 0) liveOpenWinners += 1;
      else if (plDollar < 0) liveOpenLosers += 1;

      const dPl = pos.dayPlDollar ?? pos.dayChangeDollar ?? pos.day_pl;
      if (dPl !== undefined && dPl !== null && pos.hasDayChange !== false) {
        summedDayPl += Number(dPl);
        summedPrevMktVal += prevClose > 0 ? (units * prevClose) : mktVal;
        hasHoldingDayPl = true;
      }
    });

    const equity = Number(activeWb.equity || 0);
    const cash = Number(activeWb.cash || 0);
    const investedValue = totalMarketVal > 0 ? totalMarketVal : Math.max(0, equity - cash);
    const totalSincePurchasePct = totalCostBasis > 0 ? (totalUnrealizedPl / totalCostBasis) * 100 : 0;

    const dayPlDollar = hasHoldingDayPl ? summedDayPl : Number(activeWb.dayPl || 0);
    const dayPlPct = hasHoldingDayPl && summedPrevMktVal > 0
      ? (dayPlDollar / summedPrevMktVal) * 100
      : activeWb.dayPlPct !== undefined && Number(activeWb.dayPlPct) !== 0
        ? Number(activeWb.dayPlPct)
        : investedValue > 0
          ? (dayPlDollar / investedValue) * 100
          : 0;

    const realizedPnl = Number(activeWb.realizedPnl ?? 0);
    const totalNetPnl = activeWb.totalNetPnl !== undefined
      ? Number(activeWb.totalNetPnl)
      : (realizedPnl + totalUnrealizedPl);
    const wins = Number(activeWb.wins ?? 0);
    const losses = Number(activeWb.losses ?? 0);
    const totalClosedTrades = Number(activeWb.totalClosedTrades ?? (wins + losses));
    const winRatePct = activeWb.winRatePct !== undefined && activeWb.winRatePct !== null
      ? Number(activeWb.winRatePct)
      : totalClosedTrades > 0
        ? Number(((wins / totalClosedTrades) * 100).toFixed(1))
        : null;

    const openCount = filteredHoldings.length;
    const openWinners = openCount > 0
      ? liveOpenWinners
      : Number(activeWb.openWinners ?? 0);
    const openLosers = openCount > 0
      ? liveOpenLosers
      : Number(activeWb.openLosers ?? 0);
    const openWinRatePct = openCount > 0
      ? Number(((liveOpenWinners / openCount) * 100).toFixed(1))
      : activeWb.openWinRatePct !== undefined && activeWb.openWinRatePct !== null
        ? Number(activeWb.openWinRatePct)
        : (openWinners + openLosers) > 0
          ? Number(((openWinners / (openWinners + openLosers)) * 100).toFixed(1))
          : null;

    return {
      equity,
      cash,
      investedValue,
      totalCostBasis,
      totalUnrealizedPl,
      totalSincePurchasePct,
      totalNetProceedsIfSold,
      totalNetPlIfSold,
      dayPlDollar,
      dayPlPct,
      realizedPnl,
      totalNetPnl,
      totalClosedTrades,
      wins,
      losses,
      winRatePct,
      openWinners,
      openLosers,
      openWinRatePct,
      lastSync: activeWb.lastSync || fleetData?.synced_at || null
    };
  }, [filteredHoldings, activeWb, fleetData]);

  // Ideology Income Efficiency Analysis (Coiled Springs vs Moonshots vs Bluechips vs Reserve)
  const ideologyStats = useMemo(() => {
    const map = {
      'pennymines-workbook': { id: 'pennymines-workbook', name: 'Coiled Springs', icon: '🚀', totalPl: 0, totalCost: 0, positions: 0, totalDays: 0, color: 'emerald' },
      'ai-trader-workbook': { id: 'ai-trader-workbook', name: 'Moonshots', icon: '🎯', totalPl: 0, totalCost: 0, positions: 0, totalDays: 0, color: 'purple' },
      '100-asx-workbook': { id: '100-asx-workbook', name: 'Bluechips', icon: '🏛️', totalPl: 0, totalCost: 0, positions: 0, totalDays: 0, color: 'blue' },
      'special-workbook': { id: 'special-workbook', name: 'Special Reserve', icon: '⚡', totalPl: 0, totalCost: 0, positions: 0, totalDays: 0, color: 'amber' }
    };

    holdings.forEach(h => {
      const wbKey = h.workbook || 'pennymines-workbook';
      const target = map[wbKey] || map['special-workbook'];
      const units = Number(h.units || 0);
      const avgCost = Number(h.avgCost || h.entryPrice || 0);
      const livePrice = Number(h.livePrice || h.price || 0);
      const costBasis = Number(h.costBasis || (units * avgCost));
      const marketValue = Number(h.marketValue || (units * livePrice));
      const pl = h.plDollar !== undefined ? Number(h.plDollar) : (marketValue - costBasis);
      const rawDays = h.daysHeld ?? h.days_held ?? computeDaysSince(h.bought_at || h.entryDate);
      const days = Math.max(1, Number(rawDays || 1));

      target.totalPl += pl;
      target.totalCost += costBasis;
      target.positions += 1;
      target.totalDays += days;
    });

    const list = Object.values(map).map(item => {
      const returnPct = item.totalCost > 0 ? (item.totalPl / item.totalCost) * 100 : 0;
      const avgDays = item.positions > 0 ? Math.max(1, Math.round(item.totalDays / item.positions)) : 1;
      const velocityPerDay = avgDays > 0 ? (item.totalPl / avgDays) : 0;
      const velocityPctPerDay = avgDays > 0 ? (returnPct / avgDays) : 0;
      return {
        ...item,
        returnPct,
        avgDays,
        velocityPerDay,
        velocityPctPerDay
      };
    });

    list.sort((a, b) => b.velocityPerDay - a.velocityPerDay);
    const topIdeology = list[0];

    return { list, topIdeology };
  }, [holdings]);

  const cardBg = isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#111827] border-slate-800';
  const textPrimary = isLight ? 'text-slate-900' : 'text-slate-100';
  const textMuted = isLight ? 'text-slate-500' : 'text-slate-400';

  const haltedWorkbooks = workbooks.filter(w => w.id !== 'ALL' && isWorkbookHalted(w));
  const hasHaltedWorkbooks = haltedWorkbooks.length > 0;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="max-w-7xl mx-auto px-4 py-6 space-y-6"
    >
      {/* 1. Emergency Stopped Workbooks Sentinel Status Bar */}
      {hasHaltedWorkbooks ? (
        <div className="rounded-2xl border border-rose-500/60 bg-rose-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-rose-950/30 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-rose-400 animate-pulse" />
            </div>
            <div>
              <div className="text-xs font-mono font-bold text-rose-300 flex items-center gap-2">
                <span>🚨 EMERGENCY STOPPED WORKBOOKS DETECTED ({haltedWorkbooks.length}):</span>
              </div>
              <p className="text-[11px] font-mono text-rose-200/90 mt-0.5">
                Autonomous trading halted on: <strong>{haltedWorkbooks.map(w => w.name).join(', ')}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Resume Engine Operations"
            onClick={handleClearAllHalts}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-mono font-bold text-xs transition shrink-0 shadow-md shadow-rose-950 active:scale-95"
          >
            Clear Halt &amp; Resume All Nodes
          </button>
        </div>
      ) : (
        <div className={`rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono transition ${
          isLight ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' : 'bg-[#0a121d] border-slate-800 text-slate-300'
        }`}>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-bold text-emerald-400">Emergency Stop Status:</span>
            <span>0 of {workbooks.filter(w => w.id !== 'ALL').length || 6} Workbooks Halted • All Execution Engines Armed</span>
          </div>
          {activeWb.id !== 'ALL' && (
            <button
              type="button"
              onClick={() => handleToggleEmergencyHalt(activeWb.id)}
              className="text-[11px] font-bold font-mono px-2.5 py-1 rounded-lg border border-rose-800/60 bg-rose-950/30 text-rose-400 hover:bg-rose-900/50 hover:border-rose-600 transition"
              title={`Emergency Halt ${activeWb.name}`}
            >
              🛑 Emergency Halt Active Node
            </button>
          )}
        </div>
      )}

      {/* 2. Ledger Selection Dropdown (Web & Mobile) & Rolling Bar Left-to-Right Sub-View Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        {/* Ledger Selector: Clean Dropdown Selection across both Web & Mobile */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <span className={`text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 ${textMuted}`}>
              <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Ledger:</span>
            </span>
            <span className="text-[10px] font-mono text-emerald-400 sm:hidden">
              {activeWb.name}
            </span>
          </div>
          <div className="relative w-full sm:w-96">
            <select
              value={selectedWorkbook}
              onChange={(e) => setSelectedWorkbook(e.target.value)}
              className={`w-full rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold outline-none cursor-pointer border transition shadow-sm appearance-none pr-8 ${
                isLight
                  ? 'bg-white border-slate-300 text-slate-800 focus:border-emerald-500'
                  : 'bg-[#080e18] border-slate-700 text-emerald-400 focus:border-emerald-500 shadow-inner'
              }`}
            >
              {accessTier === 'SUPERADMIN_FLEET' && (
                <option value="ALL">🌐 All Fleet Workbooks (Consolidated)</option>
              )}
              {workbooks.map(wb => {
                const isHalted = isWorkbookHalted(wb);
                return (
                  <option key={wb.id} value={wb.id}>
                    {isHalted ? '🛑 [EMERGENCY STOPPED] ' : '📁 '}
                    {wb.name} ({wb.exchange || 'ASX'} • ${Number(wb.equity || 0).toLocaleString()})
                  </option>
                );
              })}
              {workbooks.length === 0 && (
                <option value={fallbackSheet.id}>📁 {fallbackSheet.name}</option>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-emerald-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Rolling Bar Left-to-Right Sub-View Selector (Active Holdings vs Day Zero Tracker) */}
        <div className="w-full lg:w-auto flex flex-wrap items-center gap-2">
          <div className={`relative p-1 rounded-2xl border transition shadow-inner select-none w-full sm:max-w-md lg:max-w-lg lg:mx-0 ${
            isLight ? 'bg-slate-200/90 border-slate-300' : 'bg-[#070c14] border-slate-800'
          }`}>
            {/* Animated Rolling Bar Glider: Slides Left-to-Right / Right-to-Left on Press */}
            <div
              className="absolute top-1 bottom-1 rounded-xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 shadow-md shadow-emerald-500/25 transition-transform duration-300 ease-out z-0 pointer-events-none"
              style={{
                width: 'calc(50% - 4px)',
                left: '2px',
                transform: activeSubTab === 'ACTIVE_HOLDINGS' 
                  ? 'translateX(0px)' 
                  : 'translateX(calc(100% + 4px))'
              }}
            />

            {/* Pressable Buttons on Rolling Track */}
            <div className="relative grid grid-cols-2 gap-1 z-10 font-mono">
              <button
                type="button"
                onClick={() => setActiveSubTab('ACTIVE_HOLDINGS')}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 sm:px-4 rounded-xl text-xs font-extrabold transition-colors duration-200 cursor-pointer active:scale-95 ${
                  activeSubTab === 'ACTIVE_HOLDINGS'
                    ? 'text-slate-950 font-bold'
                    : isLight
                      ? 'text-slate-600 hover:text-slate-900'
                      : 'text-slate-400 hover:text-slate-200'
                }`}
                title="View Active Portfolio Holdings"
              >
                <Briefcase className={`w-3.5 h-3.5 ${activeSubTab === 'ACTIVE_HOLDINGS' ? 'text-slate-950' : 'text-slate-400'}`} />
                <span className="truncate">Active Holdings ({filteredHoldings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('SIGNAL_INCEPTION')}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 sm:px-4 rounded-xl text-xs font-extrabold transition-colors duration-200 cursor-pointer active:scale-95 ${
                  activeSubTab === 'SIGNAL_INCEPTION'
                    ? 'text-slate-950 font-bold'
                    : isLight
                      ? 'text-slate-600 hover:text-slate-900'
                      : 'text-slate-400 hover:text-slate-200'
                }`}
                title="View Day Zero Tracker (Day-0 Signal Inception)"
              >
                <Sparkles className={`w-3.5 h-3.5 ${activeSubTab === 'SIGNAL_INCEPTION' ? 'text-slate-950' : 'text-slate-400'}`} />
                <span className="truncate">Day Zero Tracker</span>
              </button>
            </div>
          </div>

          {onNavigateToCockpit && (
            <button
              type="button"
              onClick={onNavigateToCockpit}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs font-mono font-bold transition border shadow-sm ${
                isLight
                  ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300'
              }`}
              title="Open Graphic Analytics Visual Quant Cockpit"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Graphic Analytics</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Westpac-Style 6-Card Banking Portfolio Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
        {/* Card 1: Total Equity */}
        <div className={`rounded-2xl border p-4 transition ${cardBg}`}>
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Total Net Equity</div>
          <div className={`text-xl font-bold font-mono mt-1 ${textPrimary}`}>
            {currencyInput} ${summaryStats.equity.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] font-mono text-emerald-400 mt-2 flex items-center gap-1.5 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
            <span className="truncate">{activeWb.name}</span>
          </div>
        </div>

        {/* Card 2: Available Cash */}
        <div className={`rounded-2xl border p-4 transition ${cardBg}`}>
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Available Cash</div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
            {currencyInput} ${summaryStats.cash.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-2">
            Kelly Sizing: {userSession?.kellyFraction || 0.50}x • Law 0 Active
          </div>
        </div>

        {/* Card 3: Market Value Invested */}
        <div className={`rounded-2xl border p-4 transition ${cardBg}`}>
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Market Value Invested</div>
          <div className="text-xl font-bold font-mono text-cyan-400 mt-1">
            {currencyInput} ${summaryStats.investedValue.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-2">
            Cost Basis: ${summaryStats.totalCostBasis.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({filteredHoldings.length} open)
          </div>
        </div>

        {/* Card 4: Today's P&L ($ & %) */}
        <div className={`rounded-2xl border p-4 transition ${cardBg}`}>
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Today&apos;s P&amp;L ($ &amp; %)</div>
          <div className={`text-xl font-bold font-mono mt-1 flex items-center gap-1 ${
            summaryStats.dayPlDollar >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            {summaryStats.dayPlDollar >= 0 ? <ArrowUpRight className="w-4 h-4 shrink-0" /> : <ArrowDownRight className="w-4 h-4 shrink-0" />}
            <span>
              {summaryStats.dayPlDollar >= 0 ? '+' : ''}${summaryStats.dayPlDollar.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="text-[10px] font-mono mt-2 flex items-center justify-between">
            <span className={summaryStats.dayPlPct >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
              {summaryStats.dayPlPct >= 0 ? '+' : ''}{summaryStats.dayPlPct.toFixed(2)}% Intraday
            </span>
            <span className="text-slate-500">vs Prev Close</span>
          </div>
        </div>

        {/* Card 5: If Sold Now (Open P&L + Closed Realized P&L) */}
        <div className={`rounded-2xl border p-4 transition ${cardBg}`}>
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">If Sold Now (Open P&amp;L)</div>
          <div className={`text-xl font-bold font-mono mt-1 flex items-center gap-1 ${
            summaryStats.totalNetPlIfSold >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            {summaryStats.totalNetPlIfSold >= 0 ? <ArrowUpRight className="w-4 h-4 shrink-0" /> : <ArrowDownRight className="w-4 h-4 shrink-0" />}
            <span>
              {summaryStats.totalNetPlIfSold >= 0 ? '+' : ''}${summaryStats.totalNetPlIfSold.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="text-[10px] font-mono mt-1.5 flex items-center justify-between">
            <span className={summaryStats.totalSincePurchasePct >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
              {summaryStats.totalSincePurchasePct >= 0 ? '+' : ''}{summaryStats.totalSincePurchasePct.toFixed(2)}% Open
            </span>
            <span className="text-slate-400">
              Net Cash: ${summaryStats.totalNetProceedsIfSold.toLocaleString('en-AU', { maximumFractionDigits: 0 })}
            </span>
          </div>
          {summaryStats.totalClosedTrades > 0 && (
            <div className="text-[10px] font-mono mt-1 pt-1 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">Closed ({summaryStats.totalClosedTrades}):</span>
              <span className={summaryStats.realizedPnl >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                {summaryStats.realizedPnl >= 0 ? '+' : ''}${summaryStats.realizedPnl.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          )}
        </div>

        {/* Card 6: Win / Loss Ratio (Closed Win Rate & Open Hit Rate) */}
        <div className={`rounded-2xl border p-4 transition ${cardBg}`}>
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Win / Loss Ratio</div>
          {summaryStats.totalClosedTrades > 0 && summaryStats.winRatePct !== null ? (
            <div className={`text-xl font-bold font-mono mt-1 flex items-baseline gap-1.5 ${
              summaryStats.winRatePct >= 50 ? 'text-emerald-400' : 'text-amber-400'
            }`}>
              <span>{summaryStats.winRatePct.toFixed(1)}%</span>
              <span className="text-[11px] font-semibold text-slate-400">
                {summaryStats.wins}W / {summaryStats.losses}L
              </span>
            </div>
          ) : (
            <div className={`text-xl font-bold font-mono mt-1 ${textPrimary}`}>
              0 Closed
            </div>
          )}
          <div className="text-[10px] font-mono mt-1.5 flex items-center justify-between gap-1">
            <span className={
              summaryStats.openWinRatePct !== null && summaryStats.openWinRatePct >= 50
                ? 'text-emerald-400 font-bold'
                : 'text-cyan-300 font-bold'
            }>
              {summaryStats.openWinners}W / {summaryStats.openLosers}L
              {summaryStats.openWinRatePct !== null ? ` • ${summaryStats.openWinRatePct.toFixed(1)}% Open` : ' • — Open'}
            </span>
          </div>
          <div className="text-[9px] font-mono text-slate-500 mt-1 pt-1 border-t border-slate-800/80 truncate" title="ASX 4-Workbook Consolidated (US workbook excluded)">
            {selectedWorkbook === 'ALL'
              ? 'ASX 4-Workbook Consolidated (US excl.)'
              : `${activeWb.name} (${activeWb.exchange || 'ASX'})`}
          </div>
        </div>
      </div>

      {/* 3B. Ideology Income Efficiency Summary Matrix (Quick Visual Glance: Best Income Strategy) */}
      <div className={`rounded-2xl border p-4 transition ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
              Ideology Income Efficiency &amp; Capital Velocity Matrix
            </h3>
          </div>
          {ideologyStats.topIdeology && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold animate-pulse">
              <span>👑 TOP INCOME ENGINE:</span>
              <span className="text-white">{ideologyStats.topIdeology.name} (+${ideologyStats.topIdeology.velocityPerDay.toFixed(2)}/day • +{ideologyStats.topIdeology.velocityPctPerDay.toFixed(2)}%/day)</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-3.5 font-mono">
          {ideologyStats.list.map((item, idx) => {
            const isWinner = idx === 0;
            return (
              <div
                key={item.id}
                onClick={() => setSelectedWorkbook(item.id)}
                className={`p-3.5 rounded-xl border transition cursor-pointer relative overflow-hidden ${
                  selectedWorkbook === item.id
                    ? 'border-emerald-500 bg-emerald-950/20 shadow-md shadow-emerald-950/30 ring-1 ring-emerald-500/50'
                    : isWinner
                      ? 'border-emerald-500/40 bg-[#0d1624] hover:border-emerald-400'
                      : 'border-slate-800 bg-[#0a0f18] hover:border-slate-700'
                }`}
              >
                {isWinner && (
                  <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500 text-slate-950">
                    #1 INCOME
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-base">{item.icon}</span>
                  <div>
                    <div className="font-bold text-xs text-slate-100">{item.name}</div>
                    <div className="text-[10px] text-slate-400">{item.positions} open position(s)</div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[11px]">Net Income:</span>
                    <span className={`font-bold ${item.totalPl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {item.totalPl >= 0 ? '+' : ''}${item.totalPl.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[11px]">Capital Velocity:</span>
                    <span className={`font-bold ${item.velocityPerDay >= 0 ? 'text-cyan-300' : 'text-rose-300'}`}>
                      {item.velocityPerDay >= 0 ? '+' : ''}${item.velocityPerDay.toFixed(2)} / day
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>Avg Hold: <b className="text-slate-200">{item.avgDays}d</b></span>
                    <span className={item.returnPct >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {item.returnPct >= 0 ? '+' : ''}{item.returnPct.toFixed(1)}% total
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Conditional View: Signal Inception Tab OR Westpac-Style Holdings Table */}
      {activeSubTab === 'SIGNAL_INCEPTION' ? (
        <SignalInceptionView
          userSession={userSession}
          selectedWorkbook={selectedWorkbook}
          onSelectTicker={onSelectTicker}
          onNavigateToCockpit={onNavigateToCockpit}
          holdings={holdings}
          theme={theme}
          isMobileMode={isMobileMode}
        />
      ) : (
        <div className={`rounded-2xl border overflow-hidden shadow-xl transition ${cardBg}`}>
          <div className={`p-4 border-b flex flex-wrap items-center justify-between gap-2 ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#131b2e] border-slate-800'
          }`}>
            <div>
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-emerald-400" />
                <h2 className={`text-sm font-bold ${textPrimary}`}>
                  Portfolio Holdings
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {(() => {
                const isDegraded = fleetData?.data_freshness === 'DEGRADED';
                const provs = (fleetData?.providers_used || [])
                  .filter(p => !String(p).includes('STALE'))
                  .map(p => String(p)
                    .replace('EODHD_PAID', 'PAID EODHD')
                    .replace('ALPHAVANTAGE_PAID', 'PAID ALPHAVANTAGE')
                    .replace('FINNHUB_PAID', 'PAID FINNHUB')
                    .replace('YAHOO_V8', 'YAHOO LIVE')
                    .replace('ASX_MARKIT', 'ASX OFFICIAL')
                  );
                const provLabel = provs.length > 0 ? provs.join(' • ') : 'MULTI-VENDOR';
                if (isDegraded) {
                  return (
                    <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-500/15 border border-amber-500/40 px-2 py-1 rounded-lg">
                      ⚠️ DEGRADED FEED (FALLBACK)
                    </span>
                  );
                }
                return summaryStats.lastSync ? (
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-1 rounded-lg">
                    LIVE • {provLabel} • {new Date(summaryStats.lastSync).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                ) : null;
              })()}
              <button
                type="button"
                onClick={fetchFleetData}
                className={`p-1.5 px-2.5 rounded-lg text-xs flex items-center gap-1.5 font-mono transition border ${
                  isLight ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
                <span>Sync Ledger</span>
              </button>
            </div>
          </div>

          {/* Informational banner when All Fleet Workbooks is selected */}
          {selectedWorkbook === 'ALL' && (
            <div className={`mb-3 px-3.5 py-2.5 rounded-xl border text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-sm ${
              isLight ? 'bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-900/90 border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">🌐 Consolidated Fleet Ledger:</span>
                <span className="text-[11px] leading-relaxed">
                  Viewing all tenant workbooks simultaneously. Shared tickers (e.g. <b>ALK</b>, <b>FAU</b>, <b>JNS</b>) represent independent parcels held in distinct tenant workbooks.
                </span>
              </div>
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 shrink-0">
                Zero-Trust Tenant Isolation
              </span>
            </div>
          )}

          {filteredHoldings.length === 0 ? (
            <div className="p-10 text-center font-mono text-xs space-y-2">
              <div className={textMuted}>No open positions in this ledger currently.</div>
              <div className="text-emerald-400 font-bold">
                Available Cash Pool: {currencyInput} ${summaryStats.cash.toLocaleString('en-AU', { minimumFractionDigits: 2 })} ready for staged deployment.
              </div>
            </div>
          ) : isMobileMode ? (
            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 font-mono text-xs">
              {filteredHoldings.map((pos) => {
                const units = Number(pos.units || 0);
                const avgCost = Number(pos.avgCost || pos.entryPrice || 0);
                const livePrice = Number(pos.livePrice || pos.price || 0);
                const costBasis = Number(pos.costBasis || (units * avgCost));
                const marketValue = Number(pos.marketValue || (units * livePrice));
                const plDollar = pos.plDollar !== undefined ? Number(pos.plDollar) : (marketValue - costBasis);
                const plPct = pos.plPct !== undefined
                  ? Number(pos.plPct)
                  : costBasis > 0
                    ? (plDollar / costBasis) * 100
                    : 0;
                const hasDayChange =
                  pos.hasDayChange !== false && (
                    (pos.dayPlDollar !== undefined && pos.dayPlDollar !== null) ||
                    (pos.dayChangeDollar !== undefined && pos.dayChangeDollar !== null) ||
                    (pos.dayChangePct !== undefined && pos.dayChangePct !== null) ||
                    (pos.day_change_pct !== undefined && pos.day_change_pct !== null)
                  );
                const dayChangePct = hasDayChange ? Number(pos.dayChangePct ?? pos.day_change_pct ?? 0) : null;
                const dayChangeDollar = !hasDayChange
                  ? null
                  : (pos.dayPlDollar !== undefined && pos.dayPlDollar !== null)
                    ? Number(pos.dayPlDollar)
                    : (pos.dayChangeDollar !== undefined && pos.dayChangeDollar !== null)
                      ? Number(pos.dayChangeDollar)
                      : (marketValue * (dayChangePct / 100));
                const rawBoughtAt = pos.bought_at || pos.boughtAt || pos.entryDate || pos.entry_date || null;
                const computedDays = pos.daysHeld ?? pos.days_held ?? computeDaysSince(rawBoughtAt);
                const holdingDays = Math.max(1, computedDays || 1);
                const holdingVelocityDollar = plDollar / holdingDays;
                const holdingVelocityPct = plPct / holdingDays;
                const volInfo = formatVerifiedVolMult(
                  pos.vol_mult ?? pos.volMult ?? pos.volumeMultiplier,
                  pos.vol_verified ?? pos.is_vol_verified
                );
                const stopLoss = Number(pos.stopLoss || pos.chandelierStop || 0);
                const catastropheFloor = Number(pos.catastropheStop || (avgCost > 0 ? avgCost * 0.75 : 0));
                const shield = resolveAntiChurnShield(pos);
                const wbBadge = getWorkbookBadge(pos.workbook || activeWb.id);

                return (
                  <div
                    key={`mob-${pos.workbook}-${pos.ticker}`}
                    onClick={() =>
                      onSelectTicker &&
                      onSelectTicker({
                        ...pos,
                        ticker: pos.ticker,
                        name: pos.company || pos.ticker,
                        price: livePrice,
                        avgCost,
                        units,
                        costBasis,
                        marketValue,
                        plDollar,
                        plPct,
                        dayChangeDollar,
                        dayChangePct,
                        hasDayChange,
                        bought_at: rawBoughtAt,
                        daysHeld: computedDays,
                        stopLoss,
                        catastropheFloor,
                        shield,
                        volInfo,
                        conviction: pos.conviction || 'C:0',
                        currency: pos.currency || currencyInput,
                        initialDrawerTab: 'POSITION'
                      })
                    }
                    className={`rounded-xl border p-3.5 cursor-pointer transition space-y-2.5 ${
                      isLight
                        ? 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        : 'bg-[#0b1220] border-slate-800 hover:border-emerald-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-400 font-bold text-sm">{pos.ticker}</span>
                          <span className={`text-[11px] truncate max-w-[150px] ${textMuted}`}>
                            {pos.company || '—'}
                          </span>
                        </div>
                        <div className="text-[10px] mt-1 flex items-center gap-1.5 flex-wrap">
                          <span className={`px-1.5 py-0.5 rounded font-mono font-bold border text-[9px] ${wbBadge.color}`}>
                            📖 {wbBadge.name}
                          </span>
                          <span className={textMuted}>
                            • {units.toLocaleString()} units • Entry ${avgCost.toFixed(avgCost < 1 ? 3 : 2)}
                            {computedDays !== null && computedDays !== undefined ? ` • ${computedDays}d held` : ''}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`font-bold text-sm ${textPrimary}`}>
                          ${livePrice.toFixed(livePrice < 1 ? 3 : 2)}
                        </div>
                        <div className={`text-[11px] font-bold ${plDollar >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {plDollar >= 0 ? '+' : ''}${plDollar.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({plPct >= 0 ? '+' : ''}{plPct.toFixed(1)}%)
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/60 text-[10px]">
                      <div>
                        <span className="text-slate-400 block">If Sold Net</span>
                        <span className={`font-bold ${textPrimary}`}>
                          ${(pos.netProceedsIfSold ?? Math.max(0, marketValue - 5)).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Today P&amp;L</span>
                        <span className={`font-bold ${!hasDayChange ? textMuted : (dayChangeDollar >= 0 ? 'text-emerald-400' : 'text-rose-400')}`}>
                          {hasDayChange ? `${dayChangeDollar >= 0 ? '+' : ''}$${dayChangeDollar.toFixed(2)} (${dayChangePct >= 0 ? '+' : ''}${dayChangePct.toFixed(1)}%)` : '—'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block">Floor / Cap</span>
                        <span className="text-amber-400 font-bold">
                          ${stopLoss > 0 ? stopLoss.toFixed(stopLoss < 1 ? 3 : 2) : '—'}
                        </span>
                        <span className="text-rose-400 ml-1">
                          / ${catastropheFloor > 0 ? catastropheFloor.toFixed(catastropheFloor < 1 ? 3 : 2) : '—'}
                        </span>
                      </div>
                    </div>

                    {/* Capital Velocity & Income Rate Strip */}
                    <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        <span className="text-slate-400">
                          {rawBoughtAt ? String(rawBoughtAt).slice(0, 10) : 'Entry'}: <b className="text-slate-200">{holdingDays}d held</b>
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-400">Velocity:</span>
                        <span className={`px-1.5 py-0.5 rounded font-bold ${
                          holdingVelocityDollar >= 0 ? 'bg-cyan-500/15 text-cyan-300' : 'bg-rose-500/15 text-rose-300'
                        }`}>
                          {holdingVelocityDollar >= 0 ? '+' : ''}${holdingVelocityDollar.toFixed(2)}/d ({holdingVelocityPct >= 0 ? '+' : ''}{holdingVelocityPct.toFixed(2)}%/d)
                        </span>
                      </div>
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
                    <th className="py-3 px-4">Ticker / Workbook</th>
                    <th className="py-3 px-3 text-right">Purchase Date &amp; Cost</th>
                    <th className="py-3 px-3 text-right">Live Price &amp; Vol Mult</th>
                    <th className="py-3 px-3 text-right">Market Value</th>
                    <th className="py-3 px-3 text-right">Day Change ($ / %)</th>
                    <th className="py-3 px-3 text-right">Since-Purchase P&amp;L &amp; Velocity</th>
                    <th className="py-3 px-4 text-right">Anti-Churn Shield &amp; Stops</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800/60'}`}>
                  {filteredHoldings.map((pos) => {
                    const units = Number(pos.units || 0);
                    const avgCost = Number(pos.avgCost || pos.entryPrice || 0);
                    const livePrice = Number(pos.livePrice || pos.price || 0);
                    const costBasis = Number(pos.costBasis || (units * avgCost));
                    const marketValue = Number(pos.marketValue || (units * livePrice));
                    const plDollar = pos.plDollar !== undefined ? Number(pos.plDollar) : (marketValue - costBasis);
                    const plPct = pos.plPct !== undefined
                      ? Number(pos.plPct)
                      : costBasis > 0
                        ? (plDollar / costBasis) * 100
                        : 0;

                    // Day Change ($ and %) vs previous session close (Layer 3 / D7: never fall back to entry_price)
                    const hasDayChange =
                      pos.hasDayChange !== false && (
                        (pos.dayPlDollar !== undefined && pos.dayPlDollar !== null) ||
                        (pos.dayChangeDollar !== undefined && pos.dayChangeDollar !== null) ||
                        (pos.dayChangePct !== undefined && pos.dayChangePct !== null) ||
                        (pos.day_change_pct !== undefined && pos.day_change_pct !== null)
                      );
                    const dayChangePct = hasDayChange ? Number(pos.dayChangePct ?? pos.day_change_pct ?? 0) : null;
                    const dayChangeDollar = !hasDayChange
                      ? null
                      : (pos.dayPlDollar !== undefined && pos.dayPlDollar !== null)
                        ? Number(pos.dayPlDollar)
                        : (pos.dayChangeDollar !== undefined && pos.dayChangeDollar !== null)
                          ? Number(pos.dayChangeDollar)
                          : (marketValue * (dayChangePct / 100));
                    const netProceedsIfSold = pos.netProceedsIfSold !== undefined
                      ? Number(pos.netProceedsIfSold)
                      : Math.max(0, marketValue - 5);
                    const netPlIfSold = pos.netPlIfSold !== undefined
                      ? Number(pos.netPlIfSold)
                      : (netProceedsIfSold - costBasis);

                    // Purchase Date & Days Held
                    const rawBoughtAt = pos.bought_at || pos.boughtAt || pos.entryDate || pos.entry_date || null;
                    const computedDays = pos.daysHeld ?? pos.days_held ?? computeDaysSince(rawBoughtAt);
                    const holdingDays = Math.max(1, computedDays || 1);
                    const holdingVelocityDollar = plDollar / holdingDays;
                    const holdingVelocityPct = plPct / holdingDays;

                    // Verified Vol Mult (Never fake 1.0x)
                    const volInfo = formatVerifiedVolMult(
                      pos.vol_mult ?? pos.volMult ?? pos.volumeMultiplier,
                      pos.vol_verified ?? pos.is_vol_verified
                    );

                    // Anti-Churn Shield & Floors (ATR Chandelier + -25% Catastrophe Floor)
                    const stopLoss = Number(pos.stopLoss || pos.chandelierStop || 0);
                    const catastropheFloor = Number(pos.catastropheStop || (avgCost > 0 ? avgCost * 0.75 : 0));
                    const shield = resolveAntiChurnShield(pos);
                    const wbBadge = getWorkbookBadge(pos.workbook || activeWb.id);

                    return (
                      <tr
                        key={`${pos.workbook}-${pos.ticker}`}
                        onClick={() =>
                          onSelectTicker &&
                          onSelectTicker({
                            ...pos,
                            ticker: pos.ticker,
                            name: pos.company || pos.ticker,
                            price: livePrice,
                            avgCost,
                            units,
                            costBasis,
                            marketValue,
                            plDollar,
                            plPct,
                            dayChangeDollar,
                            dayChangePct,
                            hasDayChange,
                            bought_at: rawBoughtAt,
                            daysHeld: computedDays,
                            stopLoss,
                            catastropheFloor,
                            shield,
                            volInfo,
                            conviction: pos.conviction || 'C:0',
                            currency: pos.currency || currencyInput,
                            initialDrawerTab: 'POSITION'
                          })
                        }
                        className={`cursor-pointer transition ${isLight ? 'hover:bg-slate-100/90' : 'hover:bg-slate-800/40'}`}
                      >
                        {/* 1. Ticker / Company + Workbook Node */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-400 font-bold text-sm">{pos.ticker}</span>
                            <span className={`text-[11px] font-normal truncate max-w-[140px] ${textMuted}`}>
                              {pos.company || '—'}
                            </span>
                          </div>
                          <div className={`text-[10px] mt-1 flex items-center gap-1.5 flex-wrap ${textMuted}`}>
                            <span className={`px-1.5 py-0.5 rounded font-mono font-bold border text-[9px] ${wbBadge.color}`}>
                              📖 {wbBadge.name}
                            </span>
                            <span>• {units.toLocaleString()} units</span>
                          </div>
                        </td>

                        {/* 2. Purchase Info & Cost Basis (Stacked Dual-Line) */}
                        <td className="py-3.5 px-3 text-right">
                          <div className={`font-bold ${textPrimary}`}>
                            Entry: ${avgCost.toFixed(avgCost < 1 ? 3 : 2)}
                          </div>
                          <div className={`text-[10px] mt-0.5 ${textMuted}`}>
                            Cost: ${costBasis.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-[10px] mt-0.5 flex items-center justify-end gap-1 text-slate-400">
                            <Clock className="w-2.5 h-2.5" />
                            <span>{rawBoughtAt ? String(rawBoughtAt).slice(0, 10) : 'Date Unrecorded'}</span>
                            {computedDays !== null && computedDays !== undefined && (
                              <span className="px-1 rounded bg-slate-800 text-cyan-300 font-bold">
                                {computedDays}d
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 3. Live Price & Verified Vol Mult */}
                        <td className="py-3.5 px-3 text-right">
                          <div className={`font-bold text-sm ${textPrimary}`}>
                            ${livePrice.toFixed(livePrice < 1 ? 3 : 2)}
                          </div>
                          <div className="mt-1 flex justify-end">
                            {volInfo.verified ? (
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                volInfo.value >= 1.5
                                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                                  : 'bg-slate-800 text-slate-300 border-slate-700'
                              }`}>
                                Vol {volInfo.label}
                              </span>
                            ) : (
                              <span
                                className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30"
                                title="Upstream volume multiplier unverified — never fabricated as 1.0x"
                              >
                                Vol: {volInfo.label}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 4. Market Value & Net Proceeds If Sold */}
                        <td className="py-3.5 px-3 text-right">
                          <div className={`font-bold ${textPrimary}`}>
                            ${marketValue.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-[10px] mt-0.5 text-cyan-400">
                            If Sold Net: ${netProceedsIfSold.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className={`text-[9px] mt-0.5 ${textMuted}`}>
                            {summaryStats.equity > 0 ? `${((marketValue / summaryStats.equity) * 100).toFixed(1)}% of Equity` : 'Active Parcel'}
                          </div>
                        </td>

                        {/* 5. Day Change ($ & %) */}
                        <td className="py-3.5 px-3 text-right">
                          {hasDayChange ? (
                            <>
                              <div className={`font-bold ${dayChangeDollar >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {dayChangeDollar >= 0 ? '+' : ''}${dayChangeDollar.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                              <div className={`text-[10px] mt-0.5 font-bold ${dayChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                ({dayChangePct >= 0 ? '+' : ''}{dayChangePct.toFixed(2)}%)
                              </div>
                            </>
                          ) : (
                            <>
                              <div className={`font-bold ${textMuted}`}>—</div>
                              <div className="text-[10px] mt-0.5 text-slate-500">Prev Close N/A</div>
                            </>
                          )}
                        </td>

                        {/* 6. Total Since-Purchase P&L (If Sold) & Capital Velocity */}
                        <td className="py-3.5 px-3 text-right">
                          <div className={`font-bold ${plDollar >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {plDollar >= 0 ? '+' : ''}${plDollar.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-[9px] text-slate-400 mt-0.5">
                            If Sold: <span className={netPlIfSold >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                              {netPlIfSold >= 0 ? '+' : ''}${netPlIfSold.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                          <div className="mt-0.5 flex justify-end">
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${
                              plPct >= 0
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                            }`}>
                              {plPct >= 0 ? '+' : ''}{plPct.toFixed(2)}%
                            </span>
                          </div>
                          <div className="text-[10px] mt-1 flex items-center justify-end gap-1 font-mono">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              holdingVelocityDollar >= 0
                                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            }`}>
                              {holdingVelocityDollar >= 0 ? '+' : ''}${holdingVelocityDollar.toFixed(2)}/d
                            </span>
                            <span className="text-slate-400 text-[9px]">
                              ({holdingVelocityPct >= 0 ? '+' : ''}{holdingVelocityPct.toFixed(2)}%/d)
                            </span>
                          </div>
                        </td>

                        {/* 7. Anti-Churn Shield & Stop Floors */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <span className="text-[10px] text-slate-400">ATR Stop:</span>
                            <span className="text-amber-400 font-bold">
                              ${stopLoss > 0 ? stopLoss.toFixed(stopLoss < 1 ? 3 : 2) : '—'}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Catastrophe (-25%): <span className="text-rose-400 font-semibold">${catastropheFloor > 0 ? catastropheFloor.toFixed(catastropheFloor < 1 ? 3 : 2) : '—'}</span>
                          </div>
                          <div className="mt-1 flex justify-end">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                              shield.tone === 'amber'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                : shield.tone === 'cyan'
                                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            }`}>
                              {shield.label}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
