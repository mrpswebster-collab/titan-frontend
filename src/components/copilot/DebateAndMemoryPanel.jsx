import React, { useMemo, useState } from 'react';
import { BookOpen, Pin, Plus, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useReflections, useAddReflection } from '../../hooks';

const REGIMES = ['RISK_ON', 'CAUTIOUS', 'RISK_OFF', 'UPTREND', 'DOWNTREND', 'SIDEWAYS'];

export default function DebateAndMemoryPanel({
  sheetId = 'GLOBAL',
  token,
  isLight = false,
}) {
  const { data, isLoading, isFetching, error, refetch } = useReflections(sheetId, { token });
  const addReflection = useAddReflection({ token });

  const [filterText, setFilterText] = useState('');
  const [pinnedOnly, setPinnedOnly] = useState(false);

  const [ticker, setTicker] = useState('');
  const [sector, setSector] = useState('MATERIALS');
  const [trendRegime, setTrendRegime] = useState('RISK_ON');
  const [pnlPct, setPnlPct] = useState('0');
  const [lessonText, setLessonText] = useState('');
  const [pinned, setPinned] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const reflections = useMemo(
    () => (Array.isArray(data?.reflections) ? data.reflections : []),
    [data?.reflections]
  );

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return reflections.filter((r) => {
      if (pinnedOnly && !r.pinned) return false;
      if (!q) return true;
      return (
        String(r.ticker || '').toLowerCase().includes(q) ||
        String(r.sector || '').toLowerCase().includes(q) ||
        String(r.trend_regime || '').toLowerCase().includes(q) ||
        String(r.lesson_text || '').toLowerCase().includes(q)
      );
    });
  }, [reflections, filterText, pinnedOnly]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedLesson = lessonText.trim();
    if (!trimmedLesson) return;
    setFeedback(null);
    try {
      await addReflection.mutateAsync({
        sheet_id: sheetId,
        ticker: ticker.trim().toUpperCase(),
        sector: sector.trim() || 'GENERAL',
        trend_regime: trendRegime,
        outcome_tag: 'HUMAN_LESSON',
        pnl_pct: Number(pnlPct) || 0,
        lesson_text: trimmedLesson,
        source: 'HUMAN',
        pinned,
      });
      setLessonText('');
      setTicker('');
      setFeedback({ type: 'ok', text: 'Reflection recorded and injected into Stage 2 Bull/Bear memory.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err?.message || 'Failed to record reflection.' });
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-emerald-500" />
          <div>
            <h4 className="font-bold text-sm">Bull/Bear Debate &amp; Reflective Post-Mortem Memory</h4>
            <p className={`text-[11px] ${mutedText}`}>
              Pinned lessons are retrieved in RAM (Zero-N+1) and injected into Stage 2 Risk Manager adversarial prompts.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className={`p-1.5 rounded-lg border transition ${
            isLight
              ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
          }`}
          title="Refresh reflections"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-400 flex items-center gap-2 font-mono">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Reflections unavailable: {error.message || 'Check backend connection'}</span>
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

      {/* New Human Post-Mortem Form */}
      <form onSubmit={handleSubmit} className={`p-3 rounded-xl border space-y-2.5 ${cardClass}`}>
        <div className="font-bold uppercase text-[11px] font-mono flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-emerald-500" />
          <span>Add Human Post-Mortem Lesson</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input
            type="text"
            placeholder="Ticker (optional)"
            aria-label="Reflection Ticker"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <input
            type="text"
            placeholder="Sector"
            aria-label="Reflection Sector"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
          <select
            aria-label="Reflection Regime"
            value={trendRegime}
            onChange={(e) => setTrendRegime(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          >
            {REGIMES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <input
            type="number"
            step="0.1"
            placeholder="PnL %"
            aria-label="Reflection PnL Pct"
            value={pnlPct}
            onChange={(e) => setPnlPct(e.target.value)}
            className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${inputClass}`}
          />
        </div>

        <textarea
          rows={2}
          placeholder="Write post-mortem lesson (e.g. Avoid chasing unverified volume gaps after mining assay halts)..."
          aria-label="Reflection Lesson Text"
          value={lessonText}
          onChange={(e) => setLessonText(e.target.value)}
          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none ${inputClass}`}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 font-mono text-[11px] cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              aria-label="Pin lesson to Stage 2 prompts"
              className="rounded border-slate-600 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Pin to Stage 2 Bull/Bear Prompts</span>
          </label>
          <button
            type="submit"
            disabled={addReflection.isPending || !lessonText.trim()}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono transition disabled:opacity-50"
          >
            {addReflection.isPending ? 'Saving...' : 'Save Reflection'}
          </button>
        </div>
      </form>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Filter by ticker, sector, regime, or lesson..."
          aria-label="Filter Reflections"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className={`flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none ${inputClass}`}
        />
        <button
          type="button"
          onClick={() => setPinnedOnly((v) => !v)}
          aria-pressed={pinnedOnly}
          className={`px-3 py-1.5 rounded-lg border font-mono text-[11px] flex items-center gap-1 transition ${
            pinnedOnly
              ? 'bg-amber-600 text-white border-amber-500'
              : isLight
                ? 'bg-white border-slate-300 text-slate-700'
                : 'bg-slate-900 border-slate-700 text-slate-300'
          }`}
        >
          <Pin className="w-3 h-3" />
          <span>Pinned Only</span>
        </button>
      </div>

      {/* Stored Reflections List */}
      <div className={`p-3 rounded-xl border space-y-2 ${cardClass}`}>
        <div className="flex items-center justify-between font-mono text-[11px]">
          <span className="font-bold uppercase">Stored Trade Reflections ({filtered.length})</span>
          <span className={mutedText}>Tenant: {sheetId}</span>
        </div>
        {isLoading ? (
          <div className={`py-4 text-center font-mono ${mutedText}`}>Loading reflective memory...</div>
        ) : filtered.length === 0 ? (
          <div className={`py-3 text-center font-mono ${mutedText}`}>
            No trade reflections recorded for this filter yet.
          </div>
        ) : (
          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {filtered.map((item, idx) => (
              <div
                key={item.id || idx}
                className={`p-2.5 rounded-lg border space-y-1 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {item.pinned && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 font-bold">
                        PINNED
                      </span>
                    )}
                    <span className="font-bold text-emerald-500">{item.ticker || 'GLOBAL'}</span>
                    <span className={mutedText}>{item.sector || 'GENERAL'}</span>
                    <span className={`px-1.5 py-0.5 rounded border ${isLight ? 'border-slate-200 text-slate-600' : 'border-slate-700 text-slate-300'}`}>
                      {item.trend_regime || 'UNKNOWN'}
                    </span>
                  </div>
                  <span
                    className={`font-bold ${
                      Number(item.pnl_pct || 0) > 0
                        ? 'text-emerald-500'
                        : Number(item.pnl_pct || 0) < 0
                          ? 'text-rose-400'
                          : mutedText
                    }`}
                  >
                    {Number(item.pnl_pct || 0) >= 0 ? '+' : ''}
                    {Number(item.pnl_pct || 0).toFixed(2)}%
                  </span>
                </div>
                <p className="text-xs leading-relaxed">{item.lesson_text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
