import React, { useEffect, useState } from 'react';
import { Server, RefreshCw, AlertTriangle, CheckCircle2, Play, Coins, ShieldCheck } from 'lucide-react';
import {
  useExecutionOrders,
  useReconcileVenue,
  useAdapterConfig,
  useUpdateAdapterConfig,
  useOppBPreview,
  useCryptoQuotes,
  usePlaceCryptoPaperOrder,
} from '../../hooks';
import CryptoAutoPaperPanel from './CryptoAutoPaperPanel';

const ADAPTERS = [
  { id: 'PAPER', label: 'PAPER (Simulated)' },
  { id: 'CCXT', label: 'CCXT (Crypto 24/7)' },
  { id: 'IBKR', label: 'IBKR (Equities)' },
];

const CRYPTO_EXCHANGES = ['binance', 'kraken', 'bybit'];

function formatSpotPrice(price) {
  const num = Number(price);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 100) return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (num >= 1) return `$${num.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 4 })}`;
  return `$${num.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function formatFundingPct(rate) {
  if (rate === null || rate === undefined || rate === '') return '—';
  const num = Number(rate);
  if (!Number.isFinite(num)) return '—';
  const pct = num * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(4)}%`;
}

export default function ExecutionAndAdapterPanel({
  sheetId = 'GLOBAL',
  token,
  isLight = false,
}) {
  const ordersQuery = useExecutionOrders(sheetId, { token });
  const adapterQuery = useAdapterConfig(sheetId, { token });
  const cryptoQuotesQuery = useCryptoQuotes(undefined, { token });
  const reconcileMutation = useReconcileVenue({ token });
  const updateAdapter = useUpdateAdapterConfig({ token });
  const oppBMutation = useOppBPreview({ token });
  const placeCryptoOrder = usePlaceCryptoPaperOrder({ token });

  const [adapterName, setAdapterName] = useState('PAPER');
  const [exchangeId, setExchangeId] = useState('binance');
  const [dryRun, setDryRun] = useState(true);
  const [confirmLive, setConfirmLive] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // 24/7 Crypto Paper Trading Ticket state
  const [cryptoSymbol, setCryptoSymbol] = useState('BTC/USDT');
  const [cryptoSide, setCryptoSide] = useState('BUY');
  const [cryptoNotional, setCryptoNotional] = useState('500');
  const [cryptoLimitPrice, setCryptoLimitPrice] = useState('');
  const [cryptoExchange, setCryptoExchange] = useState('binance');
  const [cryptoOrderResult, setCryptoOrderResult] = useState(null);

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
  const cryptoQuotes = Array.isArray(cryptoQuotesQuery.data?.quotes) ? cryptoQuotesQuery.data.quotes : [];
  const oppPlan = oppBMutation.data?.plan || null;

  const handleSelectCryptoQuote = (quote) => {
    if (!quote?.symbol) return;
    setCryptoSymbol(String(quote.symbol).toUpperCase());
    if (quote.price !== null && quote.price !== undefined && Number.isFinite(Number(quote.price))) {
      setCryptoLimitPrice(String(quote.price));
    } else {
      setCryptoLimitPrice('');
    }
    setCryptoOrderResult(null);
  };

  const handlePlaceCryptoPaperOrder = async (e) => {
    e.preventDefault();
    const cleanSymbol = cryptoSymbol.trim().toUpperCase();
    const notionalVal = Number(cryptoNotional);
    if (!cleanSymbol || !Number.isFinite(notionalVal) || notionalVal <= 0) return;

    setCryptoOrderResult(null);
    try {
      const limitVal =
        cryptoLimitPrice !== '' && Number.isFinite(Number(cryptoLimitPrice)) && Number(cryptoLimitPrice) > 0
          ? Number(cryptoLimitPrice)
          : null;
      const res = await placeCryptoOrder.mutateAsync({
        symbol: cleanSymbol,
        side: cryptoSide,
        notional_usd: notionalVal,
        limit_price: limitVal,
        sheet_id: sheetId,
        exchange_id: cryptoExchange,
      });
      setCryptoOrderResult({ ok: true, payload: res });
    } catch (err) {
      setCryptoOrderResult({
        ok: false,
        error: err?.message || 'Paper order submission failed.',
      });
    }
  };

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

      {/* 24/7 Crypto Paper Trading Desk */}
      <section
        aria-label="24/7 Crypto Paper Trading Desk"
        className={`rounded-xl border overflow-hidden ${cardClass}`}
      >
        <div
          className={`px-3 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
            isLight ? 'border-slate-200 bg-slate-100/80' : 'border-slate-800/80 bg-slate-950/60'
          }`}
        >
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-emerald-500 shrink-0" />
            <div>
              <div className="font-bold uppercase text-[11px] font-mono tracking-wide">
                24/7 Crypto Paper Trading Desk
              </div>
              <div className={`text-[10px] font-mono ${mutedText}`}>
                Live multi-venue spot quotes, 8h perpetual funding gate, L2 OBI &amp; dry-run paper execution
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-bold flex items-center gap-1 ${
                isLight
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              <span>PAPER / DRY-RUN ONLY</span>
            </span>
            <button
              type="button"
              onClick={() => cryptoQuotesQuery.refetch()}
              disabled={cryptoQuotesQuery.isFetching}
              aria-label="Refresh Crypto Quotes"
              className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-bold flex items-center gap-1 transition disabled:opacity-50 ${
                isLight
                  ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <RefreshCw className={`w-3 h-3 ${cryptoQuotesQuery.isFetching ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Live 24/7 Crypto Watchlist Table */}
        <div className="border-b border-slate-800/30">
          {cryptoQuotesQuery.isLoading ? (
            <div className={`p-4 text-center font-mono ${mutedText}`}>
              Loading live 24/7 crypto quotes...
            </div>
          ) : cryptoQuotesQuery.isError ? (
            <div className="p-3 font-mono text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                Unable to load live crypto quotes: {cryptoQuotesQuery.error?.message || 'Feed unavailable.'}
              </span>
            </div>
          ) : cryptoQuotes.length === 0 ? (
            <div className={`p-3 text-center font-mono ${mutedText}`}>
              No live 24/7 crypto quotes available from venue feed.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px]" aria-label="Live 24/7 Crypto Watchlist">
                <thead className={isLight ? 'bg-slate-100 text-slate-600' : 'bg-slate-950/60 text-slate-400'}>
                  <tr>
                    <th className="px-3 py-1.5">Symbol</th>
                    <th className="px-3 py-1.5 text-right">Spot Price</th>
                    <th className="px-3 py-1.5 text-right">24h %</th>
                    <th className="px-3 py-1.5">8h Funding</th>
                    <th className="px-3 py-1.5 text-right">L2 OBI</th>
                    <th className="px-3 py-1.5">Vendor</th>
                    <th className="px-3 py-1.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className={isLight ? 'divide-y divide-slate-200' : 'divide-y divide-slate-800/40'}>
                  {cryptoQuotes.map((q) => {
                    const chg = Number(q.change_24h_pct);
                    const hasChg = q.change_24h_pct !== null && q.change_24h_pct !== undefined && Number.isFinite(chg);
                    const obiNum = Number(q.obi);
                    const hasObi = q.obi !== null && q.obi !== undefined && Number.isFinite(obiNum);
                    const fundingNum = Number(q.funding_rate_8h);
                    const hasFunding =
                      q.funding_rate_8h !== null && q.funding_rate_8h !== undefined && Number.isFinite(fundingNum);
                    const gateAllowed = q.funding_gate?.allowed !== false;
                    const isElevatedFunding = gateAllowed && hasFunding && Math.abs(fundingNum) >= 0.0005;
                    const gateBadgeClass = !gateAllowed
                      ? isLight
                        ? 'bg-rose-100 text-rose-700 border-rose-300'
                        : 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                      : isElevatedFunding
                        ? isLight
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                        : isLight
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                          : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
                    const gateLabel = !gateAllowed ? 'BLOCKED' : isElevatedFunding ? 'CAUTION' : 'PASS';
                    const isSelected = cryptoSymbol.toUpperCase() === String(q.symbol || '').toUpperCase();

                    return (
                      <tr
                        key={q.symbol}
                        className={
                          isSelected
                            ? isLight
                              ? 'bg-emerald-50/70'
                              : 'bg-emerald-500/10'
                            : ''
                        }
                      >
                        <td className="px-3 py-1.5 font-bold">{q.symbol}</td>
                        <td className="px-3 py-1.5 text-right font-semibold">{formatSpotPrice(q.price)}</td>
                        <td
                          className={`px-3 py-1.5 text-right font-semibold ${
                            !hasChg
                              ? mutedText
                              : chg >= 0
                                ? isLight
                                  ? 'text-emerald-700'
                                  : 'text-emerald-400'
                                : isLight
                                  ? 'text-rose-700'
                                  : 'text-rose-400'
                          }`}
                        >
                          {hasChg ? `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%` : '—'}
                        </td>
                        <td className="px-3 py-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{formatFundingPct(q.funding_rate_8h)}</span>
                            <span
                              title={q.funding_gate?.reason || gateLabel}
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${gateBadgeClass}`}
                            >
                              {gateLabel}
                            </span>
                          </div>
                        </td>
                        <td
                          className={`px-3 py-1.5 text-right ${
                            !hasObi
                              ? mutedText
                              : obiNum > 0.1
                                ? isLight
                                  ? 'text-emerald-700'
                                  : 'text-emerald-400'
                                : obiNum < -0.1
                                  ? isLight
                                    ? 'text-rose-700'
                                    : 'text-rose-400'
                                  : ''
                          }`}
                        >
                          {hasObi ? `${obiNum >= 0 ? '+' : ''}${obiNum.toFixed(2)}` : '—'}
                        </td>
                        <td className={`px-3 py-1.5 uppercase text-[10px] ${mutedText}`}>
                          {q.vendor || '—'}
                        </td>
                        <td className="px-3 py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectCryptoQuote(q)}
                            aria-label={`Select ${q.symbol}`}
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold transition ${
                              isSelected
                                ? 'bg-emerald-600 text-white border-emerald-500'
                                : isLight
                                  ? 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500 hover:text-emerald-700'
                                  : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-emerald-500 hover:text-emerald-400'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 1-Click Crypto Paper Trade Ticket */}
        <form onSubmit={handlePlaceCryptoPaperOrder} className="p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold uppercase text-[11px] font-mono">
              1-Click Crypto Paper Trade Ticket
            </span>
            {cryptoQuotesQuery.data?.timestamp_utc && (
              <span className={`font-mono text-[10px] ${mutedText}`}>
                Feed UTC: {String(cryptoQuotesQuery.data.timestamp_utc).replace('T', ' ').slice(0, 19)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
            <label className="space-y-1">
              <span className={`block text-[10px] font-mono ${mutedText}`}>Symbol</span>
              <input
                type="text"
                aria-label="Crypto Paper Symbol"
                value={cryptoSymbol}
                onChange={(e) => setCryptoSymbol(e.target.value.toUpperCase())}
                placeholder="BTC/USDT"
                className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
              />
            </label>

            <div className="space-y-1">
              <span className={`block text-[10px] font-mono ${mutedText}`}>Side</span>
              <div className="grid grid-cols-2 gap-1" role="group" aria-label="Crypto Order Side">
                <button
                  type="button"
                  onClick={() => setCryptoSide('BUY')}
                  aria-pressed={cryptoSide === 'BUY'}
                  className={`py-1.5 rounded-lg font-mono text-[11px] font-bold border transition ${
                    cryptoSide === 'BUY'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : isLight
                        ? 'bg-white border-slate-300 text-slate-700'
                        : 'bg-slate-950 border-slate-700 text-slate-300'
                  }`}
                >
                  BUY
                </button>
                <button
                  type="button"
                  onClick={() => setCryptoSide('SELL')}
                  aria-pressed={cryptoSide === 'SELL'}
                  className={`py-1.5 rounded-lg font-mono text-[11px] font-bold border transition ${
                    cryptoSide === 'SELL'
                      ? 'bg-rose-600 text-white border-rose-500'
                      : isLight
                        ? 'bg-white border-slate-300 text-slate-700'
                        : 'bg-slate-950 border-slate-700 text-slate-300'
                  }`}
                >
                  SELL
                </button>
              </div>
            </div>

            <label className="space-y-1">
              <span className={`block text-[10px] font-mono ${mutedText}`}>Notional (USD)</span>
              <input
                type="number"
                min="10"
                step="10"
                aria-label="Crypto Paper Notional USD"
                value={cryptoNotional}
                onChange={(e) => setCryptoNotional(e.target.value)}
                className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
              />
            </label>

            <label className="space-y-1">
              <span className={`block text-[10px] font-mono ${mutedText}`}>Limit Price (Optional)</span>
              <input
                type="number"
                step="any"
                min="0"
                aria-label="Crypto Paper Limit Price"
                placeholder="Live spot"
                value={cryptoLimitPrice}
                onChange={(e) => setCryptoLimitPrice(e.target.value)}
                className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
              />
            </label>

            <label className="space-y-1">
              <span className={`block text-[10px] font-mono ${mutedText}`}>Exchange</span>
              <select
                aria-label="Crypto Paper Exchange"
                value={cryptoExchange}
                onChange={(e) => setCryptoExchange(e.target.value)}
                className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
              >
                {CRYPTO_EXCHANGES.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`font-mono text-[10px] ${mutedText}`}>
              Simulated execution only · Enforces 8h Funding Gate &amp; Rule 19 Entry Protections ({sheetId})
            </span>
            <button
              type="submit"
              disabled={placeCryptoOrder.isPending || !cryptoSymbol.trim() || !(Number(cryptoNotional) > 0)}
              className={`px-4 py-1.5 rounded-lg font-bold font-mono text-white transition disabled:opacity-50 ${
                cryptoSide === 'BUY'
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              {placeCryptoOrder.isPending ? 'Submitting Paper Order...' : 'Submit Paper Order'}
            </button>
          </div>

          {cryptoOrderResult && (
            <div
              role="status"
              className={`p-2.5 rounded-lg border font-mono text-[11px] space-y-1 ${
                !cryptoOrderResult.ok ||
                String(cryptoOrderResult.payload?.status || '').toUpperCase() === 'BLOCKED' ||
                String(cryptoOrderResult.payload?.order?.state || '').toUpperCase() === 'BLOCKED'
                  ? isLight
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  : isLight
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              }`}
            >
              {!cryptoOrderResult.ok ? (
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>BLOCKED: {cryptoOrderResult.error}</span>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">
                      Order State:{' '}
                      {String(
                        cryptoOrderResult.payload?.order?.state ||
                          cryptoOrderResult.payload?.status ||
                          'ACCEPTED'
                      ).toUpperCase()}
                    </span>
                    {cryptoOrderResult.payload?.order?.client_order_id && (
                      <span className={mutedText}>
                        ID: {String(cryptoOrderResult.payload.order.client_order_id).slice(0, 18)}
                      </span>
                    )}
                  </div>
                  {(cryptoOrderResult.payload?.message ||
                    cryptoOrderResult.payload?.funding_gate?.reason ||
                    cryptoOrderResult.payload?.protection?.reason) && (
                    <div>
                      {cryptoOrderResult.payload?.message ||
                        cryptoOrderResult.payload?.funding_gate?.reason ||
                        cryptoOrderResult.payload?.protection?.reason}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </form>
      </section>

      {/* 24/7 Autonomous Crypto Paper Trader */}
      <CryptoAutoPaperPanel sheetId={sheetId} token={token} isLight={isLight} />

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
