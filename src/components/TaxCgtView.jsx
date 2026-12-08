import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Calendar,
  CheckCircle2,
  Database,
  PlusCircle,
  RefreshCw,
  Save,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  useAddTaxLot,
  useSaveTaxProfile,
  useSimulateCgtDisposal,
  useSyncTaxLots,
  useTaxReport,
} from '../hooks/useTaxCgt';

const FALLBACK_JURISDICTIONS = [
  { value: 'AU', label: 'Australia (ATO — 1 Jul 2027 Reform)' },
  { value: 'US', label: 'United States (IRS Federal)' },
];

const FALLBACK_ENTITIES = [
  {
    value: 'INDIVIDUAL',
    label: 'Australian Resident Individual',
    default_rate: 0.37,
    summary: '50% discount pre-1 Jul 2027; CPI indexation + 30% min tax post-1 Jul 2027',
  },
  {
    value: 'TRUST',
    label: 'Family / Discretionary Trust',
    default_rate: 0.37,
    summary: 'Flow-through CGT; 50% discount pre-1 Jul 2027, indexation + 30% floor post-1 Jul 2027',
  },
  {
    value: 'SMSF',
    label: 'Complying Super Fund (SMSF)',
    default_rate: 0.15,
    summary: 'Retains 33.33% CGT discount (>12m) at 15% accumulation rate',
  },
  {
    value: 'COMPANY',
    label: 'Australian Company (Pty Ltd)',
    default_rate: 0.30,
    summary: 'No CGT discount; flat corporate rate (25% base rate / 30% standard)',
  },
];

const FALLBACK_PARCEL_METHODS = [
  { value: 'MIN_TAX', label: 'MIN_TAX — Lowest Estimated CGT (ATO Specific ID)' },
  { value: 'FIFO', label: 'FIFO — First In, First Out' },
  { value: 'HIFO', label: 'HIFO — Highest Cost Base First' },
  { value: 'SPECIFIC', label: 'SPECIFIC — Manual Lot Selection' },
];

const FALLBACK_RATE_PRESETS = [
  { value: 0.15, label: '15% — SMSF Accumulation' },
  { value: 0.16, label: '16% — AU Individual ($18,201–$45,000)' },
  { value: 0.25, label: '25% — Base-Rate Entity Company' },
  { value: 0.30, label: '30% — AU Individual ($45,001–$135,000) / Standard Company' },
  { value: 0.37, label: '37% — AU Individual ($135,001–$190,000)' },
  { value: 0.45, label: '45% — AU Individual ($190,001+)' },
];

const fmtMoney = (val, currency = '$') => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
  const n = Number(val);
  const sign = n < 0 ? '-' : '';
  return `${sign}${currency}${Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function TaxCgtView({ userSession, theme = 'dark' }) {
  const isLight = theme === 'light';
  const token = userSession?.idToken || userSession?.token || undefined;
  const defaultSheetId = userSession?.sheetId || 'GLOBAL';

  const [sheetId, setSheetId] = useState(defaultSheetId);
  const { data: report, isLoading, isFetching, refetch } = useTaxReport(sheetId, { token });

  const saveProfileMutation = useSaveTaxProfile({ token });
  const addLotMutation = useAddTaxLot({ token });
  const syncLotsMutation = useSyncTaxLots({ token });
  const simulateMutation = useSimulateCgtDisposal({ token });

  // Editable tax profile form state (synced from backend when loaded)
  const [jurisdiction, setJurisdiction] = useState('AU');
  const [entityType, setEntityType] = useState('INDIVIDUAL');
  const [marginalTaxRate, setMarginalTaxRate] = useState('0.37');
  const [parcelMethod, setParcelMethod] = useState('MIN_TAX');
  const [washSaleWindowDays, setWashSaleWindowDays] = useState('30');
  const [carryForwardLosses, setCarryForwardLosses] = useState('0');
  const [cpiAnnualAssumption, setCpiAnnualAssumption] = useState('3.0');
  const [saveBanner, setSaveBanner] = useState(null);

  // Add Tax Lot form state
  const [lotTicker, setLotTicker] = useState('');
  const [lotDate, setLotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [lotQty, setLotQty] = useState('');
  const [lotUnitCost, setLotUnitCost] = useState('');
  const [lotBrokerage, setLotBrokerage] = useState('0');
  const [lotVal2027, setLotVal2027] = useState('');
  const [lotBanner, setLotBanner] = useState(null);

  // Simulator form state
  const [simTicker, setSimTicker] = useState('');
  const [simQty, setSimQty] = useState('');
  const [simPrice, setSimPrice] = useState('');
  const [simMethod, setSimMethod] = useState('MIN_TAX');
  const [simDate, setSimDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    const prof = report?.profile;
    if (!prof) return;
    setJurisdiction(prof.jurisdiction || 'AU');
    setEntityType(prof.entity_type || 'INDIVIDUAL');
    setMarginalTaxRate(String(prof.marginal_tax_rate ?? 0.37));
    setParcelMethod(prof.parcel_method || 'MIN_TAX');
    setWashSaleWindowDays(String(prof.wash_sale_window_days ?? 30));
    setCarryForwardLosses(String(prof.carry_forward_losses ?? 0));
    setCpiAnnualAssumption(((Number(prof.cpi_annual_assumption ?? 0.03)) * 100).toFixed(2));
    setSimMethod(prof.parcel_method || 'MIN_TAX');
  }, [report?.profile?.updated_at, report?.profile?.sheet_id, report?.profile?.entity_type]);

  const jurisdictions = report?.options?.jurisdictions || FALLBACK_JURISDICTIONS;
  const entityTypes = report?.options?.entity_types || FALLBACK_ENTITIES;
  const parcelMethods = report?.options?.parcel_methods || FALLBACK_PARCEL_METHODS;
  const ratePresets = report?.options?.marginal_rate_presets || FALLBACK_RATE_PRESETS;

  const activeEntityMeta = useMemo(
    () => entityTypes.find((e) => e.value === entityType) || entityTypes[0],
    [entityTypes, entityType]
  );

  const handleEntityChange = (nextEntity) => {
    setEntityType(nextEntity);
    const meta = entityTypes.find((e) => e.value === nextEntity);
    if (meta && meta.default_rate !== undefined) {
      setMarginalTaxRate(String(meta.default_rate));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveBanner(null);
    try {
      await saveProfileMutation.mutateAsync({
        sheet_id: sheetId,
        jurisdiction,
        entity_type: entityType,
        marginal_tax_rate: Number(marginalTaxRate),
        parcel_method: parcelMethod,
        wash_sale_window_days: Number(washSaleWindowDays) || 30,
        carry_forward_losses: Number(carryForwardLosses) || 0,
        cpi_annual_assumption: (Number(cpiAnnualAssumption) || 3.0) / 100.0,
      });
      setSaveBanner({ type: 'ok', text: `Saved ${jurisdiction} / ${entityType} tax profile for ${sheetId}.` });
    } catch (err) {
      setSaveBanner({ type: 'err', text: err?.message || 'Failed to save tax profile.' });
    }
  };

  const handleAddLot = async (e) => {
    e.preventDefault();
    setLotBanner(null);
    if (!lotTicker.trim() || !lotQty || !lotUnitCost) {
      setLotBanner({ type: 'err', text: 'Ticker, quantity, and unit cost are required.' });
      return;
    }
    try {
      await addLotMutation.mutateAsync({
        sheet_id: sheetId,
        ticker: lotTicker.trim().toUpperCase(),
        contract_date: lotDate,
        qty: Number(lotQty),
        unit_cost: Number(lotUnitCost),
        brokerage: Number(lotBrokerage) || 0,
        valuation_2027_07_01: lotVal2027 ? Number(lotVal2027) : null,
      });
      setLotBanner({ type: 'ok', text: `Saved tax lot for ${lotTicker.trim().toUpperCase()}.` });
      setLotTicker('');
      setLotQty('');
      setLotUnitCost('');
      setLotBrokerage('0');
      setLotVal2027('');
    } catch (err) {
      setLotBanner({ type: 'err', text: err?.message || 'Failed to save tax lot.' });
    }
  };

  const handleSyncLots = async () => {
    setLotBanner(null);
    try {
      const res = await syncLotsMutation.mutateAsync({ sheet_id: sheetId });
      setLotBanner({ type: 'ok', text: `Synced ${res?.synced_lots ?? 0} lot(s) from trade history.` });
    } catch (err) {
      setLotBanner({ type: 'err', text: err?.message || 'Failed to sync trade history.' });
    }
  };

  const handleSimulate = async (e) => {
    e.preventDefault();
    if (!simTicker.trim() || !simQty || !simPrice) return;
    await simulateMutation.mutateAsync({
      sheet_id: sheetId,
      ticker: simTicker.trim().toUpperCase(),
      qty: Number(simQty),
      sale_price: Number(simPrice),
      method: simMethod,
      disposal_date: simDate,
    });
  };

  const cardClass = isLight
    ? 'bg-white border border-slate-200 text-slate-900 shadow-sm'
    : 'bg-slate-900/80 border border-slate-800 text-slate-100';

  const inputClass = isLight
    ? 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-none'
    : 'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-100 focus:border-emerald-500 focus:outline-none';

  const labelClass = isLight
    ? 'block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1'
    : 'block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1';

  const summary = report?.summary || {};
  const lots = report?.lots || [];
  const washAlerts = report?.wash_sale_alerts || [];
  const harvestCandidates = report?.harvest_candidates || [];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 pb-24 space-y-5">
      {/* Header Banner */}
      <div className={`rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${cardClass}`}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-emerald-400" />
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">
              AU / US Capital Gains Tax (CGT) &amp; Tax-Lot Desk
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              1 JUL 2027 REFORM READY
            </span>
          </div>
          <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Models Australia&apos;s 1 July 2027 CGT transition (50% grandfathered pre-2027 discount vs. CPI cost-base indexation + 30% minimum tax floor), ATO parcel optimization, and TR 2008/1 wash-sale guardrails.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Workbook Sheet ID"
            value={sheetId}
            onChange={(e) => setSheetId(e.target.value)}
            className={`${inputClass} !w-44`}
            placeholder="Workbook / Sheet ID"
          />
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className={`rounded-xl p-3.5 ${cardClass}`}>
          <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-amber-400" /> 1 Jul 2027 Cutoff
          </div>
          <div className="text-lg font-mono font-bold mt-1 text-amber-400">
            {summary.days_to_au_reform_2027_07_01 ?? '—'} days
          </div>
          <div className="text-[10px] text-slate-400">{report?.financial_year || 'FY2026-27'}</div>
        </div>

        <div className={`rounded-xl p-3.5 ${cardClass}`}>
          <div className="text-[10px] font-mono uppercase text-slate-400">Unrealized Gain / Loss</div>
          <div className={`text-lg font-mono font-bold mt-1 ${(summary.total_unrealized_gain ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {fmtMoney(summary.total_unrealized_gain)}
          </div>
          <div className="text-[10px] text-slate-400">Cost Base: {fmtMoney(summary.total_cost_base)}</div>
        </div>

        <div className={`rounded-xl p-3.5 ${cardClass}`}>
          <div className="text-[10px] font-mono uppercase text-slate-400">Est. CGT (Sold Today)</div>
          <div className="text-lg font-mono font-bold mt-1 text-cyan-400">
            {fmtMoney(summary.estimated_tax_if_sold_today)}
          </div>
          <div className="text-[10px] text-slate-400">
            Post-2027 Ref: {fmtMoney(summary.estimated_tax_post_2027_ref)}
          </div>
        </div>

        <div className={`rounded-xl p-3.5 ${cardClass}`}>
          <div className="text-[10px] font-mono uppercase text-slate-400">50% Discount Lots</div>
          <div className="text-lg font-mono font-bold mt-1 text-emerald-400">
            {summary.eligible_50_discount_lots ?? 0} / {summary.open_lot_count ?? 0}
          </div>
          <div className="text-[10px] text-slate-400">
            {summary.approaching_12m_before_2027_07_01 ?? 0} turning 12m pre-cutoff
          </div>
        </div>

        <div className={`rounded-xl p-3.5 ${cardClass}`}>
          <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> TR 2008/1 Alerts
          </div>
          <div className={`text-lg font-mono font-bold mt-1 ${(summary.wash_sale_alert_count ?? 0) > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {summary.wash_sale_alert_count ?? 0} flagged
          </div>
          <div className="text-[10px] text-slate-400">
            {summary.harvest_candidate_count ?? 0} harvest candidate(s)
          </div>
        </div>
      </div>

      {/* Main 2-Column Configuration + Simulator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Tax Profile Settings (Dropdowns + Save) */}
        <form onSubmit={handleSaveProfile} className={`rounded-2xl p-5 space-y-4 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <Save className="w-4 h-4 text-emerald-400" />
              Tax Profile &amp; Entity Settings
            </h2>
            {report?.profile?.source && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                {report.profile.source}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cgt-jurisdiction" className={labelClass}>Tax Jurisdiction</label>
              <select
                id="cgt-jurisdiction"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className={inputClass}
              >
                {jurisdictions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cgt-entity-type" className={labelClass}>Entity Type</label>
              <select
                id="cgt-entity-type"
                value={entityType}
                onChange={(e) => handleEntityChange(e.target.value)}
                className={inputClass}
              >
                {entityTypes.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cgt-rate-preset" className={labelClass}>Marginal / Effective Tax Rate</label>
              <select
                id="cgt-rate-preset"
                value={
                  ratePresets.some((p) => Math.abs(p.value - Number(marginalTaxRate)) < 0.001)
                    ? String(ratePresets.find((p) => Math.abs(p.value - Number(marginalTaxRate)) < 0.001).value)
                    : 'CUSTOM'
                }
                onChange={(e) => {
                  if (e.target.value !== 'CUSTOM') setMarginalTaxRate(e.target.value);
                }}
                className={inputClass}
              >
                {ratePresets.map((p) => (
                  <option key={p.value} value={String(p.value)}>{p.label}</option>
                ))}
                <option value="CUSTOM">Custom Rate ({(Number(marginalTaxRate) * 100).toFixed(1)}%)</option>
              </select>
            </div>

            <div>
              <label htmlFor="cgt-parcel-method" className={labelClass}>Default Parcel Selection</label>
              <select
                id="cgt-parcel-method"
                value={parcelMethod}
                onChange={(e) => setParcelMethod(e.target.value)}
                className={inputClass}
              >
                {parcelMethods.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cgt-carry-losses" className={labelClass}>Carry-Forward Capital Losses ($)</label>
              <input
                id="cgt-carry-losses"
                type="number"
                min="0"
                step="0.01"
                value={carryForwardLosses}
                onChange={(e) => setCarryForwardLosses(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cgt-wash-window" className={labelClass}>Wash-Sale Guardrail Window (Days)</label>
              <input
                id="cgt-wash-window"
                type="number"
                min="0"
                max="90"
                value={washSaleWindowDays}
                onChange={(e) => setWashSaleWindowDays(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cgt-cpi-assumption" className={labelClass}>Projected Annual CPI (%, Post-2027)</label>
              <input
                id="cgt-cpi-assumption"
                type="number"
                min="0"
                max="20"
                step="0.1"
                value={cpiAnnualAssumption}
                onChange={(e) => setCpiAnnualAssumption(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cgt-custom-rate" className={labelClass}>Exact Tax Rate (Decimal, e.g. 0.37)</label>
              <input
                id="cgt-custom-rate"
                type="number"
                min="0"
                max="0.65"
                step="0.01"
                value={marginalTaxRate}
                onChange={(e) => setMarginalTaxRate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {activeEntityMeta?.summary && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 text-[11px] text-emerald-300">
              <strong>{activeEntityMeta.label}:</strong> {activeEntityMeta.summary}
            </div>
          )}

          {saveBanner && (
            <div
              className={`rounded-lg px-3 py-2 text-xs font-mono flex items-center gap-2 ${
                saveBanner.type === 'ok'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              }`}
            >
              {saveBanner.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              <span>{saveBanner.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saveProfileMutation.isPending}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-mono font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saveProfileMutation.isPending ? 'Saving Tax Settings...' : 'Save Tax Settings'}</span>
          </button>
        </form>

        {/* 2. Interactive CGT Sale Simulator */}
        <form onSubmit={handleSimulate} className={`rounded-2xl p-5 space-y-4 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <Calculator className="w-4 h-4 text-cyan-400" />
              CGT Disposal Simulator (Pre vs. Post 1 Jul 2027)
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSimDate(new Date().toISOString().slice(0, 10))}
                className="px-2 py-1 rounded text-[10px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSimDate('2027-07-15')}
                className="px-2 py-1 rounded text-[10px] font-mono bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30"
              >
                Post-1 Jul 2027
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="sim-ticker" className={labelClass}>Ticker</label>
              <input
                id="sim-ticker"
                type="text"
                value={simTicker}
                onChange={(e) => setSimTicker(e.target.value)}
                placeholder="BHP.AX"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="sim-qty" className={labelClass}>Units to Sell</label>
              <input
                id="sim-qty"
                type="number"
                min="0"
                step="any"
                value={simQty}
                onChange={(e) => setSimQty(e.target.value)}
                placeholder="100"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="sim-price" className={labelClass}>Target Sale Price ($)</label>
              <input
                id="sim-price"
                type="number"
                min="0"
                step="any"
                value={simPrice}
                onChange={(e) => setSimPrice(e.target.value)}
                placeholder="50.00"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="sim-date" className={labelClass}>Disposal Contract Date</label>
              <input
                id="sim-date"
                type="date"
                value={simDate}
                onChange={(e) => setSimDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="col-span-2">
              <label htmlFor="sim-method" className={labelClass}>Parcel Selection Method</label>
              <select
                id="sim-method"
                value={simMethod}
                onChange={(e) => setSimMethod(e.target.value)}
                className={inputClass}
              >
                {parcelMethods.filter((m) => m.value !== 'SPECIFIC').map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={simulateMutation.isPending}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-mono font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition disabled:opacity-50"
          >
            <Calculator className="w-4 h-4" />
            <span>{simulateMutation.isPending ? 'Simulating...' : 'Run CGT Parcel Simulation'}</span>
          </button>

          {simulateMutation.data && (
            <div className="rounded-xl border border-slate-700/80 bg-slate-950/70 p-3.5 space-y-2 text-xs font-mono">
              {simulateMutation.data.status !== 'ok' ? (
                <div className="text-amber-300">{simulateMutation.data.message}</div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Method: {simulateMutation.data.simulation.method}</span>
                    <span className="text-emerald-400 font-bold">
                      Saved vs FIFO: {fmtMoney(simulateMutation.data.tax_saved_vs_fifo)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <div className="text-[10px] text-slate-400">Gross Gain</div>
                      <div className="font-bold">{fmtMoney(simulateMutation.data.simulation.total_gross_gain)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Taxable Gain</div>
                      <div className="font-bold">{fmtMoney(simulateMutation.data.simulation.total_taxable_gain)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Est. Tax</div>
                      <div className="font-bold text-cyan-400">{fmtMoney(simulateMutation.data.simulation.total_estimated_tax)}</div>
                    </div>
                  </div>
                  <div className="space-y-1 pt-2 border-t border-slate-800">
                    {(simulateMutation.data.simulation.allocations || []).map((a) => (
                      <div key={a.lot_code} className="flex items-center justify-between text-[11px]">
                        <span>{a.lot_code} ({a.qty} u) — {a.regime_applied}</span>
                        <span className="text-cyan-300">Tax: {fmtMoney(a.estimated_tax)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </form>
      </div>

      {/* Add / Save Tax Lot Form + Trade History Sync */}
      <form onSubmit={handleAddLot} className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-emerald-400" />
            Record / Save Cost-Basis Tax Lot
          </h2>
          <button
            type="button"
            onClick={handleSyncLots}
            disabled={syncLotsMutation.isPending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 transition"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{syncLotsMutation.isPending ? 'Syncing...' : 'Sync Lots from Trade History'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
          <div>
            <label htmlFor="lot-ticker" className={labelClass}>Ticker *</label>
            <input id="lot-ticker" type="text" value={lotTicker} onChange={(e) => setLotTicker(e.target.value)} placeholder="BHP.AX" className={inputClass} />
          </div>
          <div>
            <label htmlFor="lot-date" className={labelClass}>Contract Date *</label>
            <input id="lot-date" type="date" value={lotDate} onChange={(e) => setLotDate(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="lot-qty" className={labelClass}>Quantity *</label>
            <input id="lot-qty" type="number" step="any" min="0" value={lotQty} onChange={(e) => setLotQty(e.target.value)} placeholder="100" className={inputClass} />
          </div>
          <div>
            <label htmlFor="lot-cost" className={labelClass}>Unit Cost ($) *</label>
            <input id="lot-cost" type="number" step="any" min="0" value={lotUnitCost} onChange={(e) => setLotUnitCost(e.target.value)} placeholder="42.50" className={inputClass} />
          </div>
          <div>
            <label htmlFor="lot-brokerage" className={labelClass}>Brokerage ($)</label>
            <input id="lot-brokerage" type="number" step="any" min="0" value={lotBrokerage} onChange={(e) => setLotBrokerage(e.target.value)} placeholder="9.50" className={inputClass} />
          </div>
          <div>
            <label htmlFor="lot-val2027" className={labelClass}>1 Jul 2027 Value ($)</label>
            <input id="lot-val2027" type="number" step="any" min="0" value={lotVal2027} onChange={(e) => setLotVal2027(e.target.value)} placeholder="Optional" className={inputClass} />
          </div>
        </div>

        {lotBanner && (
          <div className={`rounded-lg px-3 py-2 text-xs font-mono ${lotBanner.type === 'ok' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
            {lotBanner.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={addLotMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{addLotMutation.isPending ? 'Saving Lot...' : 'Save Tax Lot'}</span>
          </button>
        </div>
      </form>

      {/* Open Tax Lots Table */}
      <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
        <h2 className="text-sm font-bold uppercase tracking-wider">Open Cost-Basis Lots ({lots.length})</h2>
        {isLoading ? (
          <div className="text-xs font-mono text-slate-400 py-6 text-center">Loading CGT ledger...</div>
        ) : lots.length === 0 ? (
          <div className="text-xs font-mono text-slate-400 py-6 text-center">
            No open tax lots recorded for {sheetId}. Click &ldquo;Sync Lots from Trade History&rdquo; or add a lot above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                  <th className="py-2 pr-3">Lot</th>
                  <th className="py-2 pr-3">Ticker</th>
                  <th className="py-2 pr-3">Contract Date</th>
                  <th className="py-2 pr-3">Qty</th>
                  <th className="py-2 pr-3">Cost Base</th>
                  <th className="py-2 pr-3">Mkt Value</th>
                  <th className="py-2 pr-3">Unrealized</th>
                  <th className="py-2 pr-3">12m Status</th>
                  <th className="py-2">Est. Tax Now</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {lots.map((l) => (
                  <tr key={l.lot_code}>
                    <td className="py-2 pr-3 text-slate-300">{l.lot_code}</td>
                    <td className="py-2 pr-3 font-bold text-emerald-400">{l.ticker}</td>
                    <td className="py-2 pr-3">{l.contract_date}</td>
                    <td className="py-2 pr-3">{l.remaining_qty}</td>
                    <td className="py-2 pr-3">{fmtMoney(l.cost_base)}</td>
                    <td className="py-2 pr-3">{fmtMoney(l.market_value)}</td>
                    <td className={`py-2 pr-3 font-bold ${(l.unrealized_gain ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {fmtMoney(l.unrealized_gain)}
                    </td>
                    <td className="py-2 pr-3">
                      {l.is_long_term ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px]">
                          &gt;12m Eligible
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px]">
                          {l.days_to_12m}d left
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-cyan-300">{fmtMoney(l.estimated_tax_now)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Wash-Sale & EOFY Harvest Panel */}
      {(washAlerts.length > 0 || harvestCandidates.length > 0) && (
        <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
          <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-amber-400">
            <AlertTriangle className="w-4 h-4" />
            EOFY Tax-Loss Harvest &amp; ATO TR 2008/1 Wash-Sale Guardrails
          </h2>
          {washAlerts.map((a) => (
            <div key={`${a.lot_code}-${a.ticker}`} className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs font-mono text-rose-300">
              <strong>{a.ticker} ({a.lot_code}):</strong> {a.reason}
            </div>
          ))}
        </div>
      )}

      {/* Disclaimer */}
      <div className="text-[11px] font-mono text-slate-500 text-center">
        {report?.options?.disclaimer ||
          'Arithmetic CGT estimate only — not personal financial or tax advice. Confirm final ATO 1 July 2027 apportionment rules with a registered tax agent.'}
      </div>
    </div>
  );
}
