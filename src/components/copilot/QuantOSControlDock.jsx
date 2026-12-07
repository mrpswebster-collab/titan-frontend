import React, { useState } from 'react';
import {
  Shield,
  Sliders,
  BarChart3,
  BookOpen,
  History,
  Server,
  RefreshCw,
  Cpu,
  Globe2,
} from 'lucide-react';
import { useQuantOSOverview } from '../../hooks';
import ProtectionsControlPanel from './ProtectionsControlPanel';
import HRPCorrelationPanel from './HRPCorrelationPanel';
import AlphaAndOODPanel from './AlphaAndOODPanel';
import DebateAndMemoryPanel from './DebateAndMemoryPanel';
import ParityReplayPanel from './ParityReplayPanel';
import ExecutionAndAdapterPanel from './ExecutionAndAdapterPanel';
import CfdAutoPaperPanel from './CfdAutoPaperPanel';

const TABS = [
  { id: 'protections', label: 'Protections', icon: Shield },
  { id: 'hrp', label: 'HRP Sizing', icon: Sliders },
  { id: 'alpha', label: 'Alpha & OOD', icon: BarChart3 },
  { id: 'memory', label: 'Debate & Memory', icon: BookOpen },
  { id: 'replay', label: 'Parity Replay', icon: History },
  { id: 'execution', label: 'Execution & Adapters', icon: Server },
  { id: 'cfd_bot', label: 'IG AUD CFD Bot', icon: Globe2 },
];

export default function QuantOSControlDock({
  sheetId = 'GLOBAL',
  token,
  isLight = false,
  initialTab = 'protections',
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const overviewQuery = useQuantOSOverview(sheetId, { token });
  const overview = overviewQuery.data || null;

  const memoryMb = overview?.memory_mb;
  const activeAdapter = overview?.execution?.adapter?.adapter_name || 'PAPER';
  const activeDryRun = overview?.execution?.adapter?.dry_run !== false;
  const activeLocksCount =
    overview?.protections?.active_lock_count ??
    (Array.isArray(overview?.protections?.active_locks)
      ? overview.protections.active_locks.length
      : 0);
  const oodCount = overview?.alpha?.ood_summary?.ood_count ?? 0;

  const containerClass = isLight
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-[#090f1e] border-slate-800 text-slate-100';
  const headerClass = isLight
    ? 'bg-slate-50 border-slate-200'
    : 'bg-[#0d162a] border-slate-800';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';

  return (
    <section
      aria-label="Quant OS Control Plane"
      className={`rounded-2xl border overflow-hidden shadow-lg ${containerClass}`}
    >
      {/* Compact Live Health Header */}
      <div className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${headerClass}`}>
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-emerald-500" />
          <span className="font-bold text-xs uppercase tracking-wider font-mono">
            Quant OS Control Plane (V158)
          </span>
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
            isLight ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-300'
          }`}>
            Tenant: {sheetId}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className={`px-2 py-0.5 rounded border ${
            isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-slate-950 border-slate-800 text-slate-300'
          }`}>
            RAM: <strong>{memoryMb !== undefined && memoryMb !== null ? `${Number(memoryMb).toFixed(1)} MB` : overviewQuery.isLoading ? 'Syncing...' : '—'}</strong>
          </span>
          <span className={`px-2 py-0.5 rounded border ${
            activeDryRun
              ? isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
          }`}>
            Adapter: <strong>{activeAdapter}{activeDryRun ? ' (DRY)' : ' (LIVE)'}</strong>
          </span>
          <span className={`px-2 py-0.5 rounded border ${
            activeLocksCount > 0
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
              : isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-slate-950 border-slate-800 text-slate-300'
          }`}>
            Locks: <strong>{activeLocksCount}</strong>
          </span>
          <span className={`px-2 py-0.5 rounded border ${
            oodCount > 0
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
              : isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-slate-950 border-slate-800 text-slate-300'
          }`}>
            OOD: <strong>{oodCount}</strong>
          </span>
          <button
            type="button"
            onClick={() => overviewQuery.refetch()}
            disabled={overviewQuery.isFetching}
            className={`p-1 rounded-lg border transition ${
              isLight ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100' : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
            title="Refresh Quant OS overview"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${overviewQuery.isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div
        role="tablist"
        aria-label="Quant OS Engines"
        className={`px-3 py-2 border-b flex items-center gap-1.5 overflow-x-auto ${
          isLight ? 'bg-slate-100/70 border-slate-200' : 'bg-[#080d1a] border-slate-800'
        }`}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold whitespace-nowrap flex items-center gap-1.5 border transition ${
                isActive
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : isLight
                    ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Panel Body */}
      <div className="p-4">
        {activeTab === 'protections' && (
          <ProtectionsControlPanel sheetId={sheetId} token={token} isLight={isLight} />
        )}
        {activeTab === 'hrp' && (
          <HRPCorrelationPanel sheetId={sheetId} token={token} isLight={isLight} />
        )}
        {activeTab === 'alpha' && (
          <AlphaAndOODPanel token={token} isLight={isLight} />
        )}
        {activeTab === 'memory' && (
          <DebateAndMemoryPanel sheetId={sheetId} token={token} isLight={isLight} />
        )}
        {activeTab === 'replay' && (
          <ParityReplayPanel token={token} isLight={isLight} />
        )}
        {activeTab === 'execution' && (
          <ExecutionAndAdapterPanel sheetId={sheetId} token={token} isLight={isLight} />
        )}
        {activeTab === 'cfd_bot' && (
          <CfdAutoPaperPanel sheetId={sheetId} token={token} isLight={isLight} />
        )}
        {overviewQuery.isError && (
          <div className={`mt-3 text-[10px] font-mono ${mutedText}`}>
            Overview telemetry standby: {overviewQuery.error?.message || 'awaiting live backend response'}.
          </div>
        )}
      </div>
    </section>
  );
}
