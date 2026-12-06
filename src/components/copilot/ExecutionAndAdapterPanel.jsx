import React, { useEffect, useState } from 'react';
import { Server, RefreshCw, AlertTriangle, CheckCircle2, Play } from 'lucide-react';
import {
  useExecutionOrders,
  useReconcileVenue,
  useAdapterConfig,
  useUpdateAdapterConfig,
  useOppBPreview,
} from '../../hooks';

const ADAPTERS = [
  { id: 'PAPER', label: 'PAPER (Simulated)' },
  { id: 'CCXT', label: 'CCXT (Crypto 24/7)' },
  { id: 'IBKR', label: 'IBKR (Equities)' },
];

export default function ExecutionAndAdapterPanel({
  sheetId = 'GLOBAL',
  token,
  isLight = false,
}) {
  const ordersQuery = useExecutionOrders(sheetId, { token });
  const adapterQuery = useAdapterConfig(sheetId, { token });
  const reconcileMutation = useReconcileVenue({ token });
  const updateAdapter = useUpdateAdapterConfig({ token });
  const oppBMutation = useOppBPreview({ token });

  const [adapterName, setAdapterName] = useState('PAPER');
  const [exchangeId, setExchangeId] = useState('binance');
  const [dryRun, setDryRun] = useState(true);
  const [confirmLive, setConfirmLive] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Opportunity B Skew + OBI preview inputs
  const [oppTicker, setOppTicker] = useState('');
  const [floorPrice, setFloorPrice] = useState('0.10');
  const [ceilingPrice, setCeilingPrice] = useState('0.115');
  const [marketPrice, setMarketPrice] = useState('0.106');
  const [allocCash, setAllocCash] = useState('1000');
  const [inventoryQty, setInventoryQty] = useState('4000');
  const [maxInventoryQty, setMaxInventoryQty] = useState('10000');
  const [obi, setObi] = useState('0.15');

  useEffect(() => {
    const cfg = adapterQuery.data?.config;
    if (cfg) {
      setAdapterName(String(cfg.adapter_name || 'PAPER').toUpperCase());
      setExchangeId(String(cfg.exchange_id || 'binance'));
      setDryRun(cfg.dry_run !== false);
      if (cfg.dry_run !== false) setConfirmLive(false);
    }
  }, [adapterQuery.data?.config]);

  const orders = Array.isArray(ordersQuery.data?.orders) ? ordersQuery.data.orders : [];
  const oppPlan = oppBMutation.data?.plan || null;

  const handleReconcile = async () => {
    setFeedback(null);
    try {
      const res = await reconcileMutation.mutateAsync({ sheet_id: sheetId });
      const rec = res?.reconciliation || {};
      setFeedback({
        type: 'ok',
        text: `Venue reconciled (${res?.adapter || adapterName}): checked=${rec.checked ?? 0}, repaired=${rec.repaired ?? 0}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err?.message || 'Venue reconciliation failed.' });
    }
  };

  const handleSaveAdapter = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await updateAdapter.mutateAsync({
        sheet_id: sheetId,
        adapter_name: adapterName,
        exchange_id: exchangeId.trim() || 'binance',
        dry_run: dryRun,
        confirm_live: !dryRun && confirmLive,
      });
      setFeedback({
        type: res?.warning ? 'warn' : 'ok',
        text:
          res?.warning ||
          `Adapter set to ${res?.config?.adapter_name || adapterName} (dry_run=${String(res?.config?.dry_run ?? true)}).`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err?.message || 'Failed to update adapter config.' });
    }
  };

  const handleRunOppB = async (e) => {
    e.preventDefault();
    const cleanTicker = oppTicker.trim().toUpperCase();
    if (!cleanTicker) return;
    try {
      await oppBMutation.mutateAsync({
        ticker: cleanTicker,
        opportunity_b: {
          qualified: true,
          floor_price: Number(floorPrice),
          ceiling_price: Number(ceilingPrice),
          spread_pct:
            Number(floorPrice) > 0
              ? ((Number(ceilingPrice) - Number(floorPrice)) / Number(floorPrice)) * 100
              : 0,
        },
        allocated_cash_aud: Number(allocCash) || 1000,
        current_market_price: Number(marketPrice) || 0,
        inventory_qty: Number(inventoryQty) || 0,
        max_inventory_qty: Number(maxInventoryQty) || 0,
        order_book_imbalance: obi === '' ? null : Number(obi),
      });
    } catch (_) {
      // Displayed via oppBMutation.error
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-emerald-500" />
          <div>
            <h4 className="font-bold text-sm">Order State Machine, Venue Adapters &amp; Opp-B Skew</h4>
            <p className={`text-[11px] ${mutedText}`}>
              Strict `CREATED → FILLED` ledger, crash-recovery reconciliation, and Avellaneda-Stoikov inventory skew.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleReconcile}
          disabled={reconcileMutation.isPending}
          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono flex items-center gap-1.5 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${reconcileMutation.isPending ? 'animate-spin' : ''}`} />
          <span>{reconcileMutation.isPending ? 'Reconciling...' : 'Reconcile Venue Now'}</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-2.5 rounded-lg border flex items-center gap-2 font-mono ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : feedback.type === 'warn'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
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

      {/* Venue Adapter Configuration */}
      <form onSubmit={handleSaveAdapter} className={`p-3 rounded-xl border space-y-3 ${cardClass}`}>
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase text-[11px] font-mono">Execution Venue Adapter</span>
          <span className={`font-mono text-[10px] ${dryRun ? 'text-emerald-500' : 'text-amber-400 font-bold'}`}>
            {dryRun ? 'DRY RUN (SAFE)' : 'LIVE EXECUTION REQUESTED'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Execution Adapter">
          {ADAPTERS.map((ad) => {
            const active = adapterName === ad.id;
            return (
              <button
                key={ad.id}
                type="button"
                onClick={() => setAdapterName(ad.id)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold border transition ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : isLight
                      ? 'bg-white border-slate-300 text-slate-700'
                      : 'bg-slate-950 border-slate-700 text-slate-300'
                }`}
              >
                {ad.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
          <label className="space-y-1">
            <span className={`block text-[10px] font-mono ${mutedText}`}>Venue / Exchange ID</span>
            <input
              type="text"
              aria-label="Exchange ID"
              value={exchangeId}
              onChange={(e) => setExchangeId(e.target.value)}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
            />
          </label>
          <div className="space-y-1.5 pt-2 sm:pt-4 font-mono text-[11px]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={dryRun}
                onChange={(e) => {
                  setDryRun(e.target.checked);
                  if (e.target.checked) setConfirmLive(false);
                }}
                aria-label="Dry Run Safety Mode"
              />
              <span>Enforce Dry-Run Safety Mode</span>
            </label>
            {!dryRun && (
              <label className="flex items-center gap-2 cursor-pointer text-amber-400 font-bold">
                <input
                  type="checkbox"
                  checked={confirmLive}
                  onChange={(e) => setConfirmLive(e.target.checked)}
                  aria-label="Confirm Live Capital Execution"
                />
                <span>I confirm LIVE order routing (confirm_live=true)</span>
              </label>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={updateAdapter.isPending || (!dryRun && !confirmLive)}
          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono transition disabled:opacity-50"
        >
          {updateAdapter.isPending ? 'Updating...' : 'Apply Adapter Config'}
        </button>
      </form>

      {/* Order State Machine Ledger */}
      <div className={`rounded-xl border overflow-hidden ${cardClass}`}>
        <div className="px-3 py-2 border-b border-slate-800/40 flex items-center justify-between font-mono text-[11px]">
          <span className="font-bold uppercase">Order State Machine Ledger ({orders.length})</span>
          <span className={mutedText}>CREATED → SUBMITTED → FILLED</span>
        </div>
        {ordersQuery.isLoading ? (
          <div className={`p-4 text-center font-mono ${mutedText}`}>Loading order ledger...</div>
        ) : orders.length === 0 ? (
          <div className={`p-3 text-center font-mono ${mutedText}`}>
            No active or recent orders recorded in OrderStateMachine for {sheetId}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className={isLight ? 'bg-slate-100 text-slate-600' : 'bg-slate-950/60 text-slate-400'}>
                <tr>
                  <th className="px-3 py-1.5">Order ID</th>
                  <th className="px-3 py-1.5">Ticker</th>
                  <th className="px-3 py-1.5">Side</th>
                  <th className="px-3 py-1.5 text-right">Qty / Filled</th>
                  <th className="px-3 py-1.5">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/30">
                {orders.map((ord) => (
                  <tr key={ord.client_order_id || ord.id}>
                    <td className={`px-3 py-1.5 ${mutedText}`}>{String(ord.client_order_id || ord.id).slice(0, 14)}</td>
                    <td className="px-3 py-1.5 font-bold">{ord.ticker}</td>
                    <td className="px-3 py-1.5">{ord.side}</td>
                    <td className="px-3 py-1.5 text-right">
                      {ord.filled_qty ?? 0} / {ord.qty ?? ord.quantity ?? 0}
                    </td>
                    <td className="px-3 py-1.5 font-bold text-emerald-500">{ord.state}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Opportunity B Inventory Skew + OBI Preview */}
      <form onSubmit={handleRunOppB} className={`p-3 rounded-xl border space-y-2.5 ${cardClass}`}>
        <div className="font-bold uppercase text-[11px] font-mono">
          Opportunity B Inventory-Skew &amp; OBI Microstructure Preview
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input
            type="text"
            placeholder="Ticker (e.g. FAU)"
            aria-label="Opp-B Ticker"
            value={oppTicker}
            onChange={(e) => setOppTicker(e.target.value.toUpperCase())}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <input
            type="number"
            step="0.001"
            placeholder="Bid Floor"
            aria-label="Corridor Floor Price"
            value={floorPrice}
            onChange={(e) => setFloorPrice(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <input
            type="number"
            step="0.001"
            placeholder="Ask Ceiling"
            aria-label="Corridor Ceiling Price"
            value={ceilingPrice}
            onChange={(e) => setCeilingPrice(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <input
            type="number"
            step="0.001"
            placeholder="Spot Price"
            aria-label="Current Market Price"
            value={marketPrice}
            onChange={(e) => setMarketPrice(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <input
            type="number"
            step="100"
            placeholder="Cash ($)"
            aria-label="Allocated Cash"
            value={allocCash}
            onChange={(e) => setAllocCash(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <input
            type="number"
            placeholder="Inv Qty"
            aria-label="Inventory Qty"
            value={inventoryQty}
            onChange={(e) => setInventoryQty(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <input
            type="number"
            placeholder="Max Inv"
            aria-label="Max Inventory Qty"
            value={maxInventoryQty}
            onChange={(e) => setMaxInventoryQty(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <input
            type="number"
            min={-1}
            max={1}
            step="0.05"
            placeholder="OBI (-1..1)"
            aria-label="Order Book Imbalance"
            value={obi}
            onChange={(e) => setObi(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
        </div>
        <button
          type="submit"
          disabled={oppBMutation.isPending || !oppTicker.trim()}
          className="px-3.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold font-mono flex items-center gap-1.5 transition disabled:opacity-50"
        >
          <Play className="w-3 h-3" />
          <span>{oppBMutation.isPending ? 'Calculating...' : 'Preview Opp-B Skew & OBI'}</span>
        </button>

        {oppPlan && (
          <div className={`p-2.5 rounded-lg border font-mono text-[11px] space-y-1 ${isLight ? 'bg-white border-slate-200' : 'bg-slate-950/80 border-slate-800'}`}>
            <div className="flex flex-wrap justify-between gap-2">
              <span>Policy: <strong className="text-emerald-500">{oppPlan.policy || oppPlan.status}</strong></span>
              <span>Reservation Skew: <strong>{oppPlan.reservation_skew ?? 0}</strong></span>
              <span>Bid Paused (OBI): <strong className={oppPlan.bid_paused_obi ? 'text-amber-400' : 'text-emerald-500'}>{String(Boolean(oppPlan.bid_paused_obi))}</strong></span>
            </div>
            {oppPlan.buy_order && (
              <div className={mutedText}>
                Bid Limit: ${oppPlan.buy_order.limit_price} × {oppPlan.buy_order.quantity} · Ask Target: ${oppPlan.sell_order?.limit_price ?? ceilingPrice}
              </div>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
