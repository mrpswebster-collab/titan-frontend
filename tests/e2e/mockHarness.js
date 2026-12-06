import React from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../../src/context/AuthContext';
import App from '../../src/App';

// Base64 helper compatible with JSDOM
export function createMockJwt(claims = {}) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      sub: 'user-titan-001',
      email: 'officer@titan.capital',
      role: 'SUPERADMIN',
      app_metadata: { role: 'SUPERADMIN' },
      exp: Math.floor(Date.now() / 1000) + 7200, // +2 hours in future
      iat: Math.floor(Date.now() / 1000) - 60,
      ...claims,
    })
  );
  return `${header}.${payload}.MOCK_SIGNATURE_VALID`;
}

export const MOCK_EXCHANGES_STATUS = {
  exchanges: {
    ASX: {
      name: 'Australian Securities Exchange',
      session_phase: 'REGULAR',
      is_open: true,
      local_time: '11:15:00',
      time_to_close_min: 285,
      exchange: 'ASX',
    },
    NYSE: {
      name: 'New York Stock Exchange',
      session_phase: 'CLOSED',
      is_open: false,
      local_time: '20:15:00',
      time_to_open_min: 555,
      exchange: 'NYSE',
    },
    LSE: {
      name: 'London Stock Exchange',
      session_phase: 'CLOSED',
      is_open: false,
      local_time: '01:15:00',
      time_to_open_min: 465,
      exchange: 'LSE',
    },
    TSX: {
      name: 'Toronto Stock Exchange',
      session_phase: 'CLOSED',
      is_open: false,
      local_time: '20:15:00',
      time_to_open_min: 555,
      exchange: 'TSX',
    },
  },
};

export const MOCK_RADAR_DATA = {
  counts: {
    OPPORTUNITY_B: 2,
    TIER_3: 4,
    TIER_1: 3,
    TIER_2: 2,
    POI_SNIPER: 2,
  },
  tiers: {
    OPPORTUNITY_B: [
      {
        ticker: 'BLG',
        name: 'Bellevue Gold (PING-PONG)',
        price: 0.155,
        floor_price: 0.150,
        ceiling_price: 0.165,
        spread_yield_pct: 10.0,
        change: 3.3,
        conviction: 'C:8',
        rsi: 52.1,
        macd: 'CORRIDOR',
        obv: 'OSCILLATING',
        currency: 'AUD',
        sector: 'Gold Mining / Spread Harvest',
        status: '⚡ OPP_B [ASK: $0.165]',
      },
      {
        ticker: 'PEN',
        name: 'Peninsula Energy (PING-PONG)',
        price: 0.125,
        floor_price: 0.120,
        ceiling_price: 0.135,
        spread_yield_pct: 12.5,
        change: 4.1,
        conviction: 'C:8',
        rsi: 50.4,
        macd: 'CORRIDOR',
        obv: 'OSCILLATING',
        currency: 'AUD',
        sector: 'Uranium Developer / Spread Harvest',
        status: '⚡ OPP_B [BID: $0.120]',
      },
    ],
    TIER_3: [
      {
        ticker: 'FAU',
        name: 'First Au Ltd (ACTIVE)',
        price: 0.160,
        change: 6.7,
        conviction: 'C:9',
        rsi: 49.5,
        macd: 'BULLISH_HOOK',
        obv: 'ACCUMULATING',
        currency: 'AUD',
        sector: 'Victorian Goldfields Exploration',
        vol_mult: 2.1,
        vol_verified: true,
      },
      {
        ticker: 'UM1',
        name: 'Unity Metals Ltd (ACTIVE)',
        price: 0.110,
        change: 4.8,
        conviction: 'C:8',
        rsi: 46.2,
        macd: 'BULLISH_HOOK',
        obv: 'SURGING',
        currency: 'AUD',
        sector: 'Base & Precious Metals',
        vol_mult: 2.4,
        vol_verified: true,
      },
      {
        ticker: 'SCP',
        name: 'Scalare Partners Holdings Ltd',
        price: 4.84,
        change: 0.0,
        conviction: 'C:10',
        rsi: 50.1,
        macd: 'FLAT',
        obv: 'FLAT',
        currency: 'AUD',
        sector: 'Tech Investment / Dilution Veto',
      },
      {
        ticker: 'ARN',
        name: 'Aldoro Resources Limited',
        price: 0.340,
        change: 5.2,
        conviction: 'C:7',
        rsi: 45.8,
        macd: 'BULLISH_HOOK',
        obv: 'SURGING',
        currency: 'AUD',
        sector: 'Lithium & Rubidium Exploration',
      },
    ],
    TIER_1: [
      {
        ticker: 'BHP',
        name: 'BHP Group Limited',
        price: 41.25,
        change: 0.8,
        conviction: 'C:10',
        rsi: 52.0,
        macd: 'STABLE',
        obv: 'NEUTRAL',
        currency: 'AUD',
        sector: 'Diversified Metals',
      },
    ],
    TIER_2: [
      {
        ticker: 'PLS',
        name: 'Pilbara Minerals',
        price: 2.85,
        change: 4.8,
        conviction: 'C:8',
        rsi: 43.5,
        macd: 'BULLISH_HOOK',
        obv: 'SURGING',
        currency: 'AUD',
        sector: 'Lithium Extraction',
      },
    ],
    POI_SNIPER: [
      {
        ticker: 'NST',
        name: 'Northern Star Resources',
        price: 25.65,
        change: 3.8,
        conviction: 'C:9',
        rsi: 55.4,
        macd: 'BULLISH_HOOK',
        obv: 'SURGING',
        currency: 'AUD',
        sector: 'Tier-1 Gold Producer (Hemi Acquired)',
      },
    ],
  },
};

export const MOCK_FLEET_DATA = {
  access_tier: 'SUPERADMIN_FLEET',
  workbooks: [
    {
      id: 'pennymines-workbook',
      name: 'pennymines_ ASX QUANT V125 (Coiled Springs)',
      exchange: 'ASX',
      currency: 'AUD',
      equity: 21170.0,
      cash: 15220.0,
      openPositions: 1,
      dayPl: 410.0,
      dayPlPct: 1.97,
      status: 'ACTIVE',
      min_price: 0.01,
      max_price: 1.0,
      harvest_mode: 'HARVEST_50',
      harvest_trigger_gain_pct: 100,
      wins: 4,
      losses: 2,
      totalClosedTrades: 6,
      winRatePct: 66.7,
      openWinners: 1,
      openLosers: 0,
      openWinRatePct: 100.0,
    },
    {
      id: 'ai-trader-workbook',
      name: 'AI_trader_ ASX QUANT V125 (Moonshots)',
      exchange: 'ASX',
      currency: 'AUD',
      equity: 11250.0,
      cash: 7450.0,
      openPositions: 2,
      dayPl: 225.0,
      dayPlPct: 2.04,
      status: 'ACTIVE',
      min_price: 0.05,
      max_price: 2.5,
      harvest_mode: 'HOLD_100_COMPOUND',
      wins: 5,
      losses: 3,
      totalClosedTrades: 8,
      winRatePct: 62.5,
      openWinners: 2,
      openLosers: 0,
      openWinRatePct: 100.0,
    },
    {
      id: '100-asx-workbook',
      name: '100_ASX QUANT V125 (Bluechip Watchlist)',
      exchange: 'ASX',
      currency: 'AUD',
      equity: 25000.0,
      cash: 13800.0,
      openPositions: 1,
      dayPl: 370.0,
      dayPlPct: 1.48,
      status: 'ACTIVE',
      min_price: 2.0,
      max_price: 500.0,
      harvest_mode: 'HARVEST_50',
      harvest_trigger_gain_pct: 50,
      wins: 3,
      losses: 1,
      totalClosedTrades: 4,
      winRatePct: 75.0,
      openWinners: 1,
      openLosers: 0,
      openWinRatePct: 100.0,
    },
    {
      id: 'special-workbook',
      name: 'SPECIAL_WORKBOOK (Coiled Spring Sniper)',
      exchange: 'ASX',
      currency: 'AUD',
      equity: 15000.0,
      cash: 8480.0,
      openPositions: 2,
      dayPl: 190.0,
      dayPlPct: 1.27,
      status: 'ACTIVE',
      min_price: 0.1,
      max_price: 5.0,
      harvest_mode: 'HARVEST_50',
      wins: 2,
      losses: 2,
      totalClosedTrades: 4,
      winRatePct: 50.0,
      openWinners: 1,
      openLosers: 1,
      openWinRatePct: 50.0,
    },
  ],
  holdings: [
    {
      ticker: 'FAU',
      company: 'First Au Ltd',
      workbook: 'ai-trader-workbook',
      exchange: 'ASX',
      currency: 'AUD',
      units: 50000,
      avgCost: 0.14,
      livePrice: 0.16,
      marketValue: 8000.0,
      plDollar: 1000.0,
      plPct: 14.29,
      dayChangePct: 3.2,
      stopLoss: 0.135,
      status: 'ACTIVE',
      vol_mult: 2.1,
      vol_verified: true,
      bought_at: '2024-04-10',
      daysHeld: 24,
      shieldState: 'HOLD_FAITH_IN_MATH',
    },
    {
      ticker: 'UM1',
      company: 'Unity Metals Ltd',
      workbook: 'ai-trader-workbook',
      exchange: 'ASX',
      currency: 'AUD',
      units: 65000,
      avgCost: 0.095,
      livePrice: 0.11,
      marketValue: 7150.0,
      plDollar: 975.0,
      plPct: 15.79,
      dayChangePct: 4.8,
      stopLoss: 0.088,
      status: 'ACTIVE',
      vol_mult: 2.4,
      vol_verified: true,
      bought_at: '2024-04-18',
      daysHeld: 16,
      shieldState: 'HOLD_INTRADAY_WICK_SHIELD',
    },
    {
      ticker: 'WA1',
      company: 'WA1 Resources Ltd',
      workbook: 'pennymines-workbook',
      exchange: 'ASX',
      currency: 'AUD',
      units: 2000,
      avgCost: 5.0,
      livePrice: 14.5,
      marketValue: 29000.0,
      plDollar: 19000.0,
      plPct: 190.0,
      dayChangePct: 8.2,
      stopLoss: 13.2,
      status: 'ACTIVE',
      vol_mult: 3.2,
      vol_verified: true,
      bought_at: '2023-11-01',
      daysHeld: 180,
      shieldState: 'FREE_RIDE_HARVEST',
    },
  ],
};

export const MOCK_INCEPTION_RECORDS = [
  {
    ticker: 'FAU',
    name: 'First Au Ltd',
    company: 'First Au Ltd',
    exchange: 'ASX',
    currency: 'AUD',
    first_ranked_at: '2024-04-01T00:00:00Z',
    first_price: 0.12,
    first_conviction: 'C:9',
    first_macd: 'BULLISH_HOOK',
    first_rsi: 44.5,
    vol_mult: 2.1,
    vol_verified: true,
    peak_price_since_inception: 0.22,
    low_price_since_inception: 0.11,
    mfe_pct: 83.33,
    mae_pct: -8.33,
    lifecycle_status: 'BOUGHT_ACTIVE',
    daysHeld: 24,
    bought_at: '2024-04-10',
    units: 50000,
    avgCost: 0.14,
    price: 0.16,
    livePrice: 0.16,
    plPct: 14.29,
  },
  {
    ticker: 'UM1',
    name: 'Unity Metals Ltd',
    company: 'Unity Metals Ltd',
    exchange: 'ASX',
    currency: 'AUD',
    first_ranked_at: '2024-04-12T00:00:00Z',
    first_price: 0.085,
    first_conviction: 'C:8',
    first_macd: 'BULLISH_HOOK',
    first_rsi: 46.2,
    vol_mult: 2.4,
    vol_verified: true,
    peak_price_since_inception: 0.135,
    low_price_since_inception: 0.082,
    mfe_pct: 58.82,
    mae_pct: -3.53,
    lifecycle_status: 'BOUGHT_ACTIVE',
    daysHeld: 16,
    bought_at: '2024-04-18',
    units: 65000,
    avgCost: 0.095,
    price: 0.11,
    livePrice: 0.11,
    plPct: 15.79,
  },
  {
    ticker: 'WA1',
    name: 'WA1 Resources Ltd',
    company: 'WA1 Resources Ltd',
    exchange: 'ASX',
    currency: 'AUD',
    first_ranked_at: '2023-10-15T00:00:00Z',
    first_price: 3.5,
    first_conviction: 'C:10',
    first_macd: 'BULLISH_HOOK',
    first_rsi: 48.0,
    vol_mult: 3.2,
    vol_verified: true,
    peak_price_since_inception: 18.2,
    low_price_since_inception: 3.2,
    mfe_pct: 420.0,
    mae_pct: -8.57,
    lifecycle_status: 'BOUGHT_ACTIVE',
    daysHeld: 180,
    bought_at: '2023-11-01',
    units: 2000,
    avgCost: 5.0,
    price: 14.5,
    livePrice: 14.5,
    plPct: 190.0,
  },
];

export const MOCK_LEARNING_SUMMARY = {
  status: 'success',
  generated_at: new Date().toISOString(),
  inception: {
    total_tracked: 24,
    winners_25_pct: 7,
    multi_baggers_100_pct: 2,
    failed_breakouts: 5,
    verified_vol_win_rate_pct: 68.4,
    unverified_vol_win_rate_pct: 22.2,
    cohorts: {
      TAKEN: {
        count: 14,
        winners_25_pct: 6,
        multi_baggers_100_pct: 2,
        failed_breakouts: 3,
        win_rate_25_pct: 42.9,
      },
      BLOCKED_ALL: {
        count: 10,
        winners_25_pct: 1,
        multi_baggers_100_pct: 0,
        failed_breakouts: 2,
        win_rate_25_pct: 10.0,
      },
      by_entry_status: {
        TAKEN: 14,
        BLOCKED_UNVERIFIED_VOL: 6,
        BLOCKED_STRETCH: 4,
      },
    },
    winner_centroids: {
      winners_25_pct: {
        sample_size: 7,
        vol_mult: { mean: 2.45 },
        cmf: { mean: 0.18 },
        roc_5d: { mean: 9.4 },
        slope_3bar: { mean: 0.014 },
      },
      multi_baggers_100_pct: {
        sample_size: 2,
        vol_mult: { mean: 3.1 },
        cmf: { mean: 0.24 },
        roc_5d: { mean: 14.2 },
        slope_3bar: { mean: 0.022 },
      },
    },
  },
  calibrator: {
    current_params: {
      vol_mult_min: 1.5,
      chandelier_atr_mult: 5.0,
      kelly_fraction: 0.5,
      max_ema20_stretch_pct: 8.0,
    },
    param_bounds: {
      vol_mult_min: [1.5, 3.0],
      chandelier_atr_mult: [3.5, 6.0],
      kelly_fraction: [0.25, 0.5],
      max_ema20_stretch_pct: [8.0, 15.0],
    },
    min_sample_overall: 30,
    min_sample_chandelier: 50,
    resolved_signals_count: 12,
    ready_overall: false,
    ready_chandelier: false,
  },
  fleet_closed: {
    wins: 14,
    losses: 8,
    total_closed_trades: 22,
    win_rate_pct: 63.6,
  },
  lessons: [
    {
      id: 'verified_volume_edge',
      title: 'Verified Volume (>=1.5x) Outperforms Unverified Breakouts',
      category: 'VOLUME_CONFIRMATION',
      evidence: 'Verified volume setups achieved 68.4% hit rate vs 22.2% on unverified (Vol: N/A) entries.',
      status: 'PROVEN',
    },
    {
      id: 'near_miss_discipline',
      title: 'Near-Miss Entry Gates Filtered Weak Follow-Through',
      category: 'ENTRY_GATING',
      evidence: '14 TAKEN signals produced 6 +25% winners vs 1 across 10 BLOCKED near-misses.',
      status: 'PROVEN',
    },
    {
      id: 'walk_forward_sample_gate',
      title: 'Walk-Forward Calibrator Collecting Resolved Samples',
      category: 'AUTO_CALIBRATION',
      evidence: '12/30 resolved signals toward general parameter tuning; 12/50 toward Chandelier ATR tuning.',
      status: 'COLLECTING_DATA',
    },
    {
      id: 'closed_win_loss_discipline',
      title: 'Consolidated ASX 4-Workbook Closed Win/Loss Discipline',
      category: 'EXIT_DISCIPLINE',
      evidence: '14W / 8L (63.6% win rate) across 22 closed ASX trades under 5-Gate Anti-Churn Exit Shield.',
      status: 'PROVEN',
    },
  ],
};

export const MOCK_SENTINEL_STATUS = {
  is_running: true,
  daemon_version: 'v2.4.1',
  uptime_sec: 14205,
  active_monitors: 3,
  last_heartbeat: new Date().toISOString(),
  tenants_active: 4,
};

export const MOCK_SENTINEL_EVENTS = [
  {
    id: 'evt-1',
    timestamp: '10:14:02 AEST',
    event: 'HEARTBEAT',
    details: 'Sentinel daemon pulse verified across all 4 workbooks',
  },
  {
    id: 'evt-2',
    timestamp: '10:14:15 AEST',
    event: 'SCAN_COMPLETE',
    details: 'Vectorized scanner sweep complete. 4 coiled springs identified.',
  },
];

export const MOCK_MCP_TOKEN = {
  token: 'mcp-bearer-token-titan-quant-live',
  expires_at: new Date(Date.now() + 3600 * 24 * 1000).toISOString(),
  scopes: ['read:scanner', 'stage:order', 'read:portfolio'],
  cli_command: 'fastmcp run --token mcp-bearer-token-titan-quant-live',
  sse_endpoint: 'https://asx-quant-brain.onrender.com/mcp/sse?token=mcp-bearer-token-titan-quant-live',
  mcp_config_json: {
    mcpServers: {
      'titan-trader': {
        url: 'https://asx-quant-brain.onrender.com/mcp/sse?token=mcp-bearer-token-titan-quant-live',
        transport: 'sse',
      },
    },
  },
  cli_install_command: 'agy mcp add titan-desk --url "https://asx-quant-brain.onrender.com/mcp/sse?token=mcp-bearer-token-titan-quant-live"',
};

// Set up authenticated user session in localStorage
export function setTestUserSession(overrides = {}) {
  const token = overrides.idToken || createMockJwt(overrides.jwtClaims || {});
  const session = {
    isAuthed: true,
    hasCompletedSetup: true,
    email: 'officer@titan.capital',
    name: 'Institutional Fleet Officer',
    tenantId: 'TENANT-ALPHA-01',
    idToken: token,
    startingCapital: 25000,
    currency: 'AUD',
    kellyFraction: 0.5,
    spreadsheetId: 'SHEET-FLEET-NODE-01',
    role: 'SUPERADMIN',
    ...overrides,
  };
  window.localStorage.setItem('titan_user_session', JSON.stringify(session));
  return session;
}

// Hermetic Fetch Interceptor
export function setupHermeticHarness(customOverrides = {}) {
  const capturedRequests = [];

  const originalFetch = window.fetch;

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || 'GET').toUpperCase();
    const headers = init.headers || {};
    
    // Header helper
    const getHeader = (name) => {
      if (!headers) return null;
      if (typeof headers.get === 'function') return headers.get(name);
      return headers[name] || headers[name.toLowerCase()] || null;
    };

    capturedRequests.push({
      url,
      method,
      headers: typeof headers.entries === 'function' ? Object.fromEntries(headers.entries()) : headers,
      body: init.body,
    });

    // Check custom overrides first
    if (customOverrides[url]) {
      const resp = customOverrides[url];
      if (typeof resp === 'function') {
        return resp(input, init);
      }
      return new Response(JSON.stringify(resp), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Dynamic routing
    if (url.includes('/api/v2/exchanges/status')) {
      if (customOverrides.exchangeStatusError) {
        return new Response(JSON.stringify({ error: 'Exchange service down' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(MOCK_EXCHANGES_STATUS), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.includes('/api/v2/scanner/radar')) {
      if (url.includes('exchange=NYSE') || url.includes('exchange=NASDAQ')) {
        return new Response(
          JSON.stringify({
            counts: { OPPORTUNITY_B: 1, TIER_3: 2, TIER_1: 1, TIER_2: 1, POI_SNIPER: 1 },
            tiers: {
              TIER_3: [
                { ticker: 'SOUN', name: 'SoundHound AI', price: 6.45, change: 8.4, conviction: 'C:9', rsi: 52.3, macd: 'BULLISH_HOOK', obv: 'SURGING', currency: 'USD', sector: 'Voice AI Infrastructure' },
                { ticker: 'PLTR', name: 'Palantir Technologies', price: 62.50, change: 3.2, conviction: 'C:9', rsi: 58.1, macd: 'BULLISH_HOOK', obv: 'ACCUMULATING', currency: 'USD', sector: 'AI Defense' }
              ],
              TIER_1: [
                { ticker: 'NVDA', name: 'NVIDIA Corp', price: 145.20, change: 2.1, conviction: 'C:10', rsi: 56.4, macd: 'BULLISH_HOOK', obv: 'SURGING', currency: 'USD', sector: 'Semiconductors' }
              ],
              OPPORTUNITY_B: [],
              TIER_2: [],
              POI_SNIPER: []
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('exchange=LSE')) {
        return new Response(
          JSON.stringify({
            counts: { OPPORTUNITY_B: 1, TIER_3: 2, TIER_1: 1, TIER_2: 1, POI_SNIPER: 1 },
            tiers: {
              TIER_3: [
                { ticker: 'PREM', name: 'Premier African Minerals', price: 0.052, change: 6.5, conviction: 'C:8', rsi: 48.0, macd: 'BULLISH_HOOK', obv: 'SURGING', currency: 'GBP', sector: 'Zulu Lithium Project' }
              ],
              OPPORTUNITY_B: [],
              TIER_1: [],
              TIER_2: [],
              POI_SNIPER: []
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('exchange=TSX')) {
        return new Response(
          JSON.stringify({
            counts: { OPPORTUNITY_B: 1, TIER_3: 1, TIER_1: 1, TIER_2: 1, POI_SNIPER: 1 },
            tiers: {
              TIER_3: [
                { ticker: 'PMET', name: 'Patriot Battery Metals', price: 4.80, change: 5.0, conviction: 'C:9', rsi: 50.2, macd: 'BULLISH_HOOK', obv: 'ACCUMULATING', currency: 'CAD', sector: 'Hard-Rock Lithium Discovery' }
              ],
              OPPORTUNITY_B: [],
              TIER_1: [],
              TIER_2: [],
              POI_SNIPER: []
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify(MOCK_RADAR_DATA), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.includes('/api/v2/portfolio/fleet')) {
      if (customOverrides.fleetEmpty) {
        return new Response(
          JSON.stringify({
            access_tier: 'ISOLATED_CLIENT_ENCLAVE',
            workbooks: [],
            holdings: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify(customOverrides.fleetData || MOCK_FLEET_DATA), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.includes('/api/v2/portfolio/inception')) {
      return new Response(JSON.stringify({ records: MOCK_INCEPTION_RECORDS }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.includes('/api/v2/intelligence/learning-summary')) {
      return new Response(
        JSON.stringify(customOverrides.learningSummary || MOCK_LEARNING_SUMMARY),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    if (url.includes('/api/ticker/') && url.includes('/analytics')) {
      return new Response(
        JSON.stringify({
          opportunity_b: {
            is_active: true,
            floor_price: 0.15,
            ceiling_price: 0.165,
            spread_yield_pct: 10.0,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url.includes('/api/v2/sentinel/status')) {
      if (customOverrides.sentinelDisconnected) {
        return new Response(JSON.stringify({ error: 'Disconnected' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(MOCK_SENTINEL_STATUS), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.includes('/api/v2/sentinel/events')) {
      return new Response(JSON.stringify({ events: MOCK_SENTINEL_EVENTS }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (
      url.includes('/api/v2/auth/mcp-token') ||
      url.includes('/api/v2/mcp/generate-token') ||
      url.includes('/api/v2/mcp/token') ||
      url.includes('/api/v2/mcp/rotate')
    ) {
      return new Response(JSON.stringify(MOCK_MCP_TOKEN), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.includes('/api/v2/admin/allowlist')) {
      let email = 'client@titan.capital';
      try {
        const parsed = init.body ? JSON.parse(init.body) : {};
        if (parsed.email) email = parsed.email;
      } catch (e) {}
      return new Response(
        JSON.stringify({
          status: 'allowlisted',
          email,
          allowlisted_emails: [email],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url.includes('/api/v2/onboarding/verify-handshake')) {
      let parsed = {};
      try {
        parsed = init.body ? JSON.parse(init.body) : {};
      } catch (e) {}
      return new Response(
        JSON.stringify({
          status: 'verified',
          spreadsheet_id: parsed.spreadsheet_id || 'SHEET-FLEET-NODE-01',
          portfolio_name: parsed.portfolio_name || 'Primary Trading Node',
          currency: parsed.currency || 'AUD',
          starting_capital: parsed.starting_capital || 25000,
          kelly_fraction: parsed.kelly_fraction ?? 0.5,
          chase_limit_pct: parsed.chase_limit_pct ?? 2.0,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url.includes('/api/v2/telemetry/security')) {
      let parsed = {};
      try {
        parsed = init.body ? JSON.parse(init.body) : {};
      } catch (e) {}
      return new Response(
        JSON.stringify({
          status: 'recorded',
          event_type: parsed.event_type || 'UNKNOWN',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url.includes('/api/v2/portfolio/settings')) {
      return new Response(
        JSON.stringify({ success: true, message: 'Settings saved' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Default 200 JSON fallback
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  return {
    capturedRequests,
    restore: () => {
      window.fetch = originalFetch;
    },
  };
}

// Render helper with clean QueryClient and AuthProvider
export function renderWithProviders(ui, options = {}) {
  const queryClient =
    options.queryClient ||
    new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });

  const renderResult = render(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(AuthProvider, null, ui)
    ),
    options
  );

  return {
    ...renderResult,
    queryClient,
  };
}

export function renderApp(options = {}) {
  return renderWithProviders(React.createElement(App, null), options);
}

