import React, { useMemo, useState } from 'react';
import { ShieldCheck, Sparkles, Radio, Activity, Eye, ArrowUpRight, RefreshCw } from 'lucide-react';
import { useFleetPortfolio } from '../hooks';

const MAX_ORBIT_NODES = 12;

function toNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function classifyHoldingNode(h) {
  const ticker = String(h.ticker || h.symbol || '').trim().toUpperCase();
  const entry = toNum(h.avgCost ?? h.entry_price ?? h.avg_price ?? h.buy_price, 0);
  const live = toNum(h.livePrice ?? h.live_price ?? h.current_price ?? h.price, entry);
  const units = toNum(h.units ?? h.qty, 0);
  const costBasis = toNum(h.costBasis ?? h.cost_basis, units * entry);
  const value = toNum(h.marketValue ?? h.market_value ?? h.valuation, units * live);
  const derivedPct =
    entry > 0
      ? ((live - entry) / entry) * 100
      : costBasis > 0
        ? ((value - costBasis) / costBasis) * 100
        : 0;
  const rawPnlPct = h.plPct ?? h.pnl_pct ?? h.unrealized_pnl_pct ?? derivedPct;
  const pnlPct = toNum(rawPnlPct, 0);
  const isBreakEvenShielded = pnlPct >= 5.0 || Boolean(h.breakeven_shielded || h.stop_above_entry);

  let stateWord = 'IN TRADE';
  let tone = 'ivory';
  if (isBreakEvenShielded) {
    stateWord = 'SHIELDED (BE+)';
    tone = 'emerald';
  } else if (pnlPct > 0.25) {
    tone = 'emerald';
  } else if (pnlPct < -0.25) {
    tone = 'rose';
  }

  return {
    id: `HOLD:${ticker}`,
    ticker,
    name: h.name || ticker,
    kind: 'HOLDING',
    stateWord,
    tone,
    pnlPct,
    price: live,
    entryPrice: entry,
    value,
    isBreakEvenShielded,
    conviction: String(h.conviction || h.status || 'ACTIVE'),
    raw: h,
  };
}

function classifyRadarNode(item) {
  const ticker = String(item.ticker || '').trim().toUpperCase();
  const statusStr = String(item.status || '').toUpperCase();
  const overrideStr = String(item.override || item.manual_override || '').toUpperCase();
  const isTarget =
    statusStr.includes('SNIPER') ||
    statusStr.includes('ACTION') ||
    statusStr.includes('TARGET') ||
    overrideStr.includes('AI BUY');

  return {
    id: `RADAR:${ticker}`,
    ticker,
    name: item.name || ticker,
    kind: 'RADAR',
    stateWord: isTarget ? 'ORDER / TARGET' : 'WATCHING',
    tone: isTarget ? 'amber' : 'slate',
    pnlPct: null,
    price: toNum(item.price, 0),
    entryPrice: 0,
    value: 0,
    isBreakEvenShielded: false,
    conviction: String(item.conviction || item.status || 'C:8'),
    raw: item,
  };
}

const TONE_PALETTE = {
  emerald: { stroke: '#10b981', glow: 'rgba(16,185,129,0.45)', badge: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30' },
  rose: { stroke: '#f43f5e', glow: 'rgba(244,63,94,0.45)', badge: 'text-rose-400 bg-rose-500/15 border-rose-500/30' },
  amber: { stroke: '#f59e0b', glow: 'rgba(245,158,11,0.40)', badge: 'text-amber-300 bg-amber-500/15 border-amber-500/30' },
  ivory: { stroke: '#e2e8f0', glow: 'rgba(226,232,240,0.30)', badge: 'text-slate-200 bg-slate-500/15 border-slate-500/30' },
  slate: { stroke: '#64748b', glow: 'rgba(100,116,139,0.25)', badge: 'text-slate-400 bg-slate-700/30 border-slate-600/40' },
};

export default function AICoreCalmView({
  userSession,
  radarData,
  exchangeData,
  activeExchange = 'ASX',
  theme = 'dark',
  onInspectTicker,
  holdingsOverride,
  radarListOverride,
  compact = false,
  onOpenCockpit,
}) {
  const isLight = theme === 'light';
  const token = userSession?.idToken || userSession?.token || userSession?.access_token;
  const { holdings: fetchedHoldings, workbooks, isLoading, refetch } = useFleetPortfolio(token);
  const holdings = Array.isArray(holdingsOverride) ? holdingsOverride : fetchedHoldings;
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  const nodes = useMemo(() => {
    const out = [];
    const seen = new Set();

    // 1. Live active holdings first (Zero-Fake-Data: strictly from live API)
    for (const h of holdings || []) {
      const sym = String(h?.ticker || h?.symbol || '').trim().toUpperCase();
      if (!sym || seen.has(sym)) continue;
      seen.add(sym);
      out.push(classifyHoldingNode(h));
      if (out.length >= MAX_ORBIT_NODES) break;
    }

    // 2. High-conviction live radar nodes if orbit slots remain
    const radarBuckets = Array.isArray(radarListOverride)
      ? radarListOverride
      : radarData && typeof radarData === 'object'
        ? [
            ...(Array.isArray(radarData.tier_1) ? radarData.tier_1 : []),
            ...(Array.isArray(radarData.tier_2) ? radarData.tier_2 : []),
            ...(Array.isArray(radarData.tier_3) ? radarData.tier_3 : []),
            ...(Array.isArray(radarData.tickers) ? radarData.tickers : []),
          ]
        : [];

    if (out.length < MAX_ORBIT_NODES && radarBuckets.length > 0) {
      for (const item of radarBuckets) {
        const sym = String(item?.ticker || '').trim().toUpperCase();
        if (!sym || seen.has(sym)) continue;
        const st = String(item?.status || '').toUpperCase();
        const conv = String(item?.conviction || '').toUpperCase();
        const isHighConv =
          st.includes('[C:10]') ||
          st.includes('[C:9]') ||
          st.includes('[C:8]') ||
          st.includes('SNIPER') ||
          st.includes('ACTION') ||
          conv.includes('C:10') ||
          conv.includes('C:9') ||
          conv.includes('C:8');
        if (!isHighConv) continue;
        seen.add(sym);
        out.push(classifyRadarNode(item));
        if (out.length >= MAX_ORBIT_NODES) break;
      }
    }
    return out;
  }, [holdings, radarData, radarListOverride]);

  const activeHoldings = nodes.filter((n) => n.kind === 'HOLDING');
  const shieldedCount = activeHoldings.filter((n) => n.isBreakEvenShielded).length;
  const totalExposure = activeHoldings.reduce((acc, n) => acc + Math.max(0, n.value), 0);
  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || nodes[0] || null;

  const cx = 320;
  const cy = 220;
  const orbitRx = 220;
  const orbitRy = 152;
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;

  const exchangeStatus = exchangeData?.status || exchangeData?.market_status || 'SYNCED';

  return (
    <div
      data-testid="ai-core-calm-view"
      className={`${compact ? 'w-full p-3' : 'max-w-6xl mx-auto px-4 py-6'} ${isLight ? 'text-slate-900' : 'text-slate-100'}`}
    >
      {/* Calm Header */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <h1 className="text-lg sm:text-xl font-black tracking-tight">
                TITAN AI CORE — CALM MODE
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                NO-CHART COCKPIT
              </span>
            </div>
            <p className={`text-xs mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              Anti-dopamine portfolio state map. Live exposure, risk-to-stop rings, and break-even shields at a single glance.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="px-2.5 py-1 rounded-lg border border-slate-700/60 bg-slate-900/60 text-slate-300 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              {activeExchange}: {String(exchangeStatus).toUpperCase()}
            </span>
            {onOpenCockpit && (
              <button
                type="button"
                onClick={onOpenCockpit}
                className="px-2.5 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold flex items-center gap-1 transition"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Chart Cockpit</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => refetch && refetch()}
              className="px-2.5 py-1 rounded-lg border border-slate-700/60 bg-slate-900/60 hover:bg-slate-800 text-slate-300 flex items-center gap-1 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      )}

      {/* Radial AI Core Canvas */}
      <div
        className={`relative rounded-2xl border p-4 sm:p-6 overflow-hidden ${
          isLight
            ? 'bg-slate-50 border-slate-200 shadow-sm'
            : 'bg-[#070b14] border-slate-800/80 shadow-2xl'
        }`}
      >
        {nodes.length === 0 ? (
          <div
            data-testid="ai-core-empty-state"
            className="py-16 text-center flex flex-col items-center justify-center gap-3"
          >
            <div className="w-20 h-20 rounded-full border-2 border-cyan-500/40 bg-cyan-500/10 flex items-center justify-center shadow-[0_0_40px_rgba(6,182,212,0.2)]">
              <ShieldCheck className="w-9 h-9 text-cyan-400" />
            </div>
            <h2 className="text-base font-bold font-mono tracking-wide">
              AI CORE STANDING BY — ZERO OPEN EXPOSURE
            </h2>
            <p className={`text-xs max-w-md ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              No live holdings or high-conviction [C:8]+ radar targets are active right now.
              Capital preservation stance engaged ({workbooks.length} workbook{workbooks.length === 1 ? '' : 's'} connected).
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 640 440"
              className="w-full max-w-[680px] mx-auto h-auto select-none"
              role="img"
              aria-label="Titan AI Core radial portfolio map"
            >
              <defs>
                <radialGradient id="titanCoreGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
                  <stop offset="60%" stopColor="#0ea5e9" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Ambient Orbit Ring */}
              <ellipse
                cx={cx}
                cy={cy}
                rx={orbitRx}
                ry={orbitRy}
                fill="none"
                stroke={isLight ? '#cbd5e1' : '#1e293b'}
                strokeDasharray="4 6"
                strokeWidth="1.2"
              />

              {/* Connecting Beams from Core to Nodes */}
              {nodes.map((node, idx) => {
                const angle = (2 * Math.PI * idx) / nodes.length - Math.PI / 2;
                const nx = cx + orbitRx * Math.cos(angle);
                const ny = cy + orbitRy * Math.sin(angle);
                const palette = TONE_PALETTE[node.tone] || TONE_PALETTE.slate;
                const weight =
                  node.kind === 'HOLDING' && totalExposure > 0
                    ? Math.max(2.0, Math.min(6.0, 2.0 + (node.value / totalExposure) * 8.0))
                    : 1.25;

                return (
                  <line
                    key={`beam-${node.id}`}
                    x1={cx}
                    y1={cy}
                    x2={nx}
                    y2={ny}
                    stroke={palette.stroke}
                    strokeWidth={weight}
                    strokeOpacity={node.kind === 'HOLDING' ? 0.75 : 0.35}
                    strokeDasharray={node.kind === 'HOLDING' ? undefined : '4 5'}
                  />
                );
              })}

              {/* Central Glowing Core */}
              <circle cx={cx} cy={cy} r="78" fill="url(#titanCoreGlow)" />
              <circle
                cx={cx}
                cy={cy}
                r="46"
                fill={isLight ? '#0f172a' : '#0b1324'}
                stroke="#22d3ee"
                strokeWidth="2.5"
              />
              <text
                x={cx}
                y={cy - 10}
                textAnchor="middle"
                fill="#22d3ee"
                fontSize="11"
                fontWeight="800"
                fontFamily="monospace"
              >
                TITAN CORE
              </text>
              <text
                x={cx}
                y={cy + 7}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="12"
                fontWeight="700"
                fontFamily="monospace"
              >
                {activeHoldings.length} ACTIVE
              </text>
              <text
                x={cx}
                y={cy + 22}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9"
                fontFamily="monospace"
              >
                {shieldedCount} BE+ SHIELD
              </text>

              {/* Orbiting Position & Target Nodes */}
              {nodes.map((node, idx) => {
                const angle = (2 * Math.PI * idx) / nodes.length - Math.PI / 2;
                const nx = cx + orbitRx * Math.cos(angle);
                const ny = cy + orbitRy * Math.sin(angle);
                const palette = TONE_PALETTE[node.tone] || TONE_PALETTE.slate;
                const isSelected = selectedNode && selectedNode.id === node.id;

                // Risk/Reward ring progress (normalized to 25% gain/loss cap)
                const magPct = node.pnlPct !== null ? Math.min(1, Math.abs(node.pnlPct) / 25.0) : 0;
                const dashOffset = ringCircumference * (1 - magPct);
                const shortTicker = node.ticker.replace(/^[A-Z]+:/, '');

                return (
                  <g
                    key={node.id}
                    data-testid={`ai-core-node-${shortTicker}`}
                    transform={`translate(${nx}, ${ny})`}
                    onClick={() => setSelectedNodeId(node.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Selection Halo */}
                    {isSelected && (
                      <circle r="33" fill="none" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="3 3" />
                    )}

                    {/* Base Node Disc */}
                    <circle
                      r={ringRadius}
                      fill={isLight ? '#1e293b' : '#0f172a'}
                      stroke={palette.stroke}
                      strokeWidth={node.isBreakEvenShielded ? 2.5 : 1.5}
                      strokeOpacity={node.isBreakEvenShielded ? 0.95 : 0.45}
                    />

                    {/* Profit (clockwise green) or Stop-Proximity (anticlockwise rose) Ring */}
                    {node.kind === 'HOLDING' && !node.isBreakEvenShielded && magPct > 0.01 && (
                      <circle
                        r={ringRadius}
                        fill="none"
                        stroke={node.pnlPct >= 0 ? '#10b981' : '#f43f5e'}
                        strokeWidth="3.5"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={dashOffset}
                        transform={node.pnlPct >= 0 ? 'rotate(-90)' : 'rotate(-90) scale(1,-1)'}
                        strokeLinecap="round"
                      />
                    )}

                    {/* Ticker Label */}
                    <text
                      y="-2"
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="10"
                      fontWeight="800"
                      fontFamily="monospace"
                    >
                      {shortTicker.slice(0, 6)}
                    </text>

                    {/* State / Live P&L Label */}
                    <text
                      y="11"
                      textAnchor="middle"
                      fill={palette.stroke}
                      fontSize="8.5"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {node.pnlPct !== null
                        ? `${node.pnlPct >= 0 ? '+' : ''}${node.pnlPct.toFixed(1)}%`
                        : node.stateWord === 'ORDER / TARGET'
                          ? 'TARGET'
                          : 'WATCH'}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Calm Legend Strip */}
        <div className="mt-4 pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Profit / Shielded (BE+)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Drawdown vs -25% Cap
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Order / Sniper Target
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> Watching
          </span>
        </div>
      </div>

      {/* Selected Node Calm Telemetry Card */}
      {selectedNode && (
        <div
          data-testid="ai-core-selected-card"
          className={`mt-4 rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
            isLight ? 'bg-white border-slate-200' : 'bg-slate-900/70 border-slate-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-cyan-400 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-sm">{selectedNode.ticker}</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                    (TONE_PALETTE[selectedNode.tone] || TONE_PALETTE.slate).badge
                  }`}
                >
                  {selectedNode.stateWord}
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {selectedNode.kind === 'HOLDING'
                  ? `Entry $${selectedNode.entryPrice.toFixed(3)} · Live $${selectedNode.price.toFixed(3)} · ${selectedNode.isBreakEvenShielded ? 'Break-even shield active' : '5-Gate Anti-Churn Shield active'}`
                  : `Live $${selectedNode.price.toFixed(3)} · ${selectedNode.conviction}`}
              </p>
            </div>
          </div>

          {onInspectTicker && (
            <button
              type="button"
              onClick={() => onInspectTicker(selectedNode.raw)}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Inspect Kinematics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
