import React, { useEffect, useState } from 'react';
import { Shield, Lock, Unlock, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  useProtections,
  useUpdateProtectionConfig,
  useToggleTickerLock,
} from '../../hooks';

export default function ProtectionsControlPanel({
  sheetId = 'GLOBAL',
  token,
  isLight = false,
}) {
  const { data, isLoading, isFetching, error, refetch } = useProtections(sheetId, { token });
  const updateConfig = useUpdateProtectionConfig({ token });
  const toggleLock = useToggleTickerLock({ token });

  const cfg = data?.config || {};
  const [enabled, setEnabled] = useState(true);
  const [cooldownDays, setCooldownDays] = useState(3);
  const [maxStops, setMaxStops] = useState(3);
  const [lowProfitLockDays, setLowProfitLockDays] = useState(7);

  const [lockTickerInput, setLockTickerInput] = useState('');
  const [lockDays, setLockDays] = useState(3);
  const [lockReason, setLockReason] = useState('MANUAL_LOCK');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (data?.config) {
      setEnabled(Boolean(data.config.enabled ?? true));
      setCooldownDays(Number(data.config.cooldown_days ?? 3));
      setMaxStops(Number(data.config.stoploss_guard_max_stops ?? 3));
      setLowProfitLockDays(Number(data.config.low_profit_lock_days ?? 7));
    }
  }, [data?.config]);

  const activeLocks = Array.isArray(data?.active_locks) ? data.active_locks : [];
  const stopGuard = data?.stoploss_guard || null;
  const exitStats = data?.recent_exit_stats || null;

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await updateConfig.mutateAsync({
        sheet_id: sheetId,
        enabled,
        cooldown_days: Number(cooldownDays),
        stoploss_guard_max_stops: Number(maxStops),
        low_profit_lock_days: Number(lowProfitLockDays),
      });
      setFeedback({ type: 'ok', text: `Protection parameters saved for ${sheetId}.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err?.message || 'Failed to save protection config.' });
    }
  };

  const handleToggleEnabled = async () => {
    const nextEnabled = !enabled;
    setEnabled(nextEnabled);
    setFeedback(null);
    try {
      await updateConfig.mutateAsync({
        sheet_id: sheetId,
        enabled: nextEnabled,
      });
      setFeedback({
        type: 'ok',
        text: `Entry protections ${nextEnabled ? 'ENABLED' : 'PAUSED'} for ${sheetId}.`,
      });
    } catch (err) {
      setEnabled(!nextEnabled);
      setFeedback({ type: 'err', text: err?.message || 'Failed to toggle protections.' });
    }
  };

  const handleLockSubmit = async (e) => {
    e.preventDefault();
    const cleanTicker = String(lockTickerInput || '').trim().toUpperCase();
    if (!cleanTicker) return;
    setFeedback(null);
    try {
      await toggleLock.mutateAsync({
        sheet_id: sheetId,
        ticker: cleanTicker,
        action: 'lock',
        days: Number(lockDays) || 3,
        reason: String(lockReason || 'MANUAL_LOCK').trim(),
        source: 'HUMAN',
      });
      setLockTickerInput('');
      setFeedback({ type: 'ok', text: `Locked ${cleanTicker} for ${Number(lockDays) || 3} day(s).` });
    } catch (err) {
      setFeedback({ type: 'err', text: err?.message || `Failed to lock ${cleanTicker}.` });
    }
  };

  const handleUnlock = async (ticker) => {
    setFeedback(null);
    try {
      await toggleLock.mutateAsync({
        sheet_id: sheetId,
        ticker,
        action: 'unlock',
        source: 'HUMAN',
      });
      setFeedback({ type: 'ok', text: `Unlocked ${ticker}.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err?.message || `Failed to unlock ${ticker}.` });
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
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-500" />
          <div>
            <h4 className="font-bold text-sm">Entry-Side Portfolio Protections</h4>
            <p className={`text-[11px] ${mutedText}`}>
              Rule 19 tenant-isolated entry gates (Cooldown, StoplossGuard, LowProfitLock). Never blocks exits (Rule 20/70).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleEnabled}
            disabled={updateConfig.isPending}
            aria-pressed={enabled}
            className={`px-3 py-1.5 rounded-lg font-mono font-bold border transition ${
              enabled
                ? isLight
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-emerald-950/60 border-emerald-700 text-emerald-300 hover:bg-emerald-900/60'
                : isLight
                  ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                  : 'bg-amber-950/60 border-amber-700 text-amber-300 hover:bg-amber-900/60'
            }`}
          >
            {enabled ? 'Protections: ON' : 'Protections: OFF'}
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className={`p-1.5 rounded-lg border transition ${
              isLight
                ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
            title="Refresh protection status"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Live Feedback / Error Banner */}
      {error && (
        <div className="p-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-400 flex items-center gap-2 font-mono">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Live protection telemetry unavailable: {error.message || 'Check backend connection'}</span>
        </div>
      )}
      {feedback && (
        <div
          className={`p-2.5 rounded-lg border flex items-center gap-2 font-mono ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Status Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
        <div className={`p-2.5 rounded-xl border ${cardClass}`}>
          <div className={`text-[10px] uppercase ${mutedText}`}>Active Locks</div>
          <div className="text-sm font-bold mt-0.5">
            {isLoading ? 'Syncing...' : data?.active_lock_count ?? activeLocks.length}
          </div>
        </div>
        <div className={`p-2.5 rounded-xl border ${cardClass}`}>
          <div className={`text-[10px] uppercase ${mutedText}`}>Stoploss Guard</div>
          <div className={`text-sm font-bold mt-0.5 ${stopGuard?.paused ? 'text-amber-400' : 'text-emerald-500'}`}>
            {isLoading ? 'Syncing...' : stopGuard?.paused ? 'PAUSED' : 'NOMINAL'}
          </div>
        </div>
        <div className={`p-2.5 rounded-xl border ${cardClass}`}>
          <div className={`text-[10px] uppercase ${mutedText}`}>Recent Stops</div>
          <div className="text-sm font-bold mt-0.5">
            {stopGuard ? `${stopGuard.recent_stops_count ?? 0} / ${stopGuard.max_stops ?? maxStops}` : '—'}
          </div>
        </div>
        <div className={`p-2.5 rounded-xl border ${cardClass}`}>
          <div className={`text-[10px] uppercase ${mutedText}`}>Avg Exit PnL</div>
          <div className="text-sm font-bold mt-0.5">
            {exitStats && exitStats.total_exits > 0
              ? `${Number(exitStats.avg_pnl_pct).toFixed(2)}% (${exitStats.total_exits})`
              : '0 exits'}
          </div>
        </div>
      </div>

      {/* Config Form + Manual Ticker Lock */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Parameters Form */}
        <form onSubmit={handleSaveConfig} className={`p-3 rounded-xl border space-y-3 ${cardClass}`}>
          <div className="font-bold text-xs uppercase tracking-wider">Protection Thresholds</div>
          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className={`block text-[10px] font-mono ${mutedText}`}>Cooldown (d)</span>
              <input
                type="number"
                min={0}
                max={90}
                aria-label="Cooldown Days"
                value={cooldownDays}
                onChange={(e) => setCooldownDays(e.target.value)}
                className={`w-full px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
              />
            </label>
            <label className="space-y-1">
              <span className={`block text-[10px] font-mono ${mutedText}`}>Max Stops</span>
              <input
                type="number"
                min={1}
                max={20}
                aria-label="Stoploss Guard Max Stops"
                value={maxStops}
                onChange={(e) => setMaxStops(e.target.value)}
                className={`w-full px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
              />
            </label>
            <label className="space-y-1">
              <span className={`block text-[10px] font-mono ${mutedText}`}>Low-Profit Lock (d)</span>
              <input
                type="number"
                min={1}
                max={90}
                aria-label="Low Profit Lock Days"
                value={lowProfitLockDays}
                onChange={(e) => setLowProfitLockDays(e.target.value)}
                className={`w-full px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={updateConfig.isPending}
            className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono transition disabled:opacity-50"
          >
            {updateConfig.isPending ? 'Saving...' : 'Save Protection Config'}
          </button>
        </form>

        {/* Manual Lock Form */}
        <form onSubmit={handleLockSubmit} className={`p-3 rounded-xl border space-y-3 ${cardClass}`}>
          <div className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-500" />
            <span>1-Click Ticker Entry Lock</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Ticker (e.g. BHP)"
              aria-label="Lock Ticker Symbol"
              value={lockTickerInput}
              onChange={(e) => setLockTickerInput(e.target.value.toUpperCase())}
              className={`col-span-2 px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
            <input
              type="number"
              min={1}
              max={365}
              aria-label="Lock Duration Days"
              value={lockDays}
              onChange={(e) => setLockDays(e.target.value)}
              className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
              title="Lock duration in days"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Reason (e.g. EARNINGS_VOLATILITY)"
              aria-label="Lock Reason"
              value={lockReason}
              onChange={(e) => setLockReason(e.target.value)}
              className={`flex-1 px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
            <button
              type="submit"
              disabled={toggleLock.isPending || !lockTickerInput.trim()}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold font-mono transition disabled:opacity-50 shrink-0"
            >
              Lock Ticker
            </button>
          </div>
        </form>
      </div>

      {/* Active Locks Ledger */}
      <div className={`p-3 rounded-xl border space-y-2 ${cardClass}`}>
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider text-[11px]">Active Ticker Entry Locks</span>
          <span className={`font-mono text-[10px] ${mutedText}`}>Tenant: {sheetId}</span>
        </div>
        {isLoading ? (
          <div className={`py-4 text-center font-mono ${mutedText}`}>Loading live lock ledger...</div>
        ) : activeLocks.length === 0 ? (
          <div className={`py-3 text-center font-mono ${mutedText}`}>
            No active ticker entry locks for {sheetId}. All clear for qualifying entries.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/40">
            {activeLocks.map((lock) => (
              <div
                key={lock.ticker}
                className="py-2 flex flex-wrap items-center justify-between gap-2 font-mono"
              >
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 font-bold">
                    {lock.ticker}
                  </span>
                  <span className={mutedText}>{lock.reason || lock.guard || 'LOCKED'}</span>
                  {lock.unlock_at && (
                    <span className={`text-[10px] ${mutedText}`}>
                      until {String(lock.unlock_at).slice(0, 16).replace('T', ' ')} UTC
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleUnlock(lock.ticker)}
                  disabled={toggleLock.isPending}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition ${
                    isLight
                      ? 'bg-white border-slate-300 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-emerald-600 hover:text-emerald-300'
                  }`}
                >
                  <Unlock className="w-3 h-3" />
                  <span>Unlock</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
