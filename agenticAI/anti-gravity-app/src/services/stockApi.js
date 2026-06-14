// ─── Finnhub Live Stock API Service ───────────────────────────────────────────
// Uses Finnhub.io for real-time quotes, company profiles, news, and candles.
// Falls back gracefully to rich mock data on any error.

const FINNHUB_KEY  = 'd8hvdl1r01qgevbk5370';
const FINNHUB_BASE = 'https://finnhub.io/api/v1';

// Finnhub uses "NSE:SYMBOL" for Indian NSE stocks
// Yahoo Finance uses "SYMBOL.NS" — we handle both formats
function toFinnhubSymbol(sym) {
  if (sym.startsWith('NSE:') || sym.startsWith('BSE:')) return sym;
  if (sym.endsWith('.NS')) return 'NSE:' + sym.replace('.NS', '');
  if (sym.endsWith('.BO')) return 'BSE:' + sym.replace('.BO', '');
  return 'NSE:' + sym;
}

function toDisplaySymbol(sym) {
  return sym.includes(':') ? sym.split(':')[1] + '.NS' : sym;
}

async function finnhubGet(path, params = {}) {
  const query = new URLSearchParams({ ...params, token: FINNHUB_KEY }).toString();
  const res = await fetch(`${FINNHUB_BASE}${path}?${query}`, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Finnhub ${res.status}`);
  return res.json();
}

// ─── Mock Data (rich fallback) ────────────────────────────────────────────────

const MOCK_QUOTES = {
  'RELIANCE.NS':  { symbol: 'RELIANCE.NS',  longName: 'Reliance Industries Ltd.',      sector: 'Energy',             industry: 'Oil & Gas',    price: 2950.45, previousClose: 2913.60, open: 2921.30, high: 2968.00, low: 2905.00, volume: 4523100, high52: 3217.90, low52: 2220.30, marketCap: 19980000000000, pe: 28.4, eps: 103.9, dividendYield: 0.0031 },
  'TCS.NS':       { symbol: 'TCS.NS',        longName: 'Tata Consultancy Services Ltd.', sector: 'Technology',         industry: 'IT Services',  price: 4120.80, previousClose: 4139.55, open: 4145.00, high: 4188.00, low: 4100.00, volume: 2109400, high52: 4592.25, low52: 3311.75, marketCap: 14980000000000, pe: 30.1, eps: 136.9, dividendYield: 0.016 },
  'INFY.NS':      { symbol: 'INFY.NS',       longName: 'Infosys Ltd.',                  sector: 'Technology',         industry: 'IT Services',  price: 1680.15, previousClose: 1645.40, open: 1652.00, high: 1698.00, low: 1640.00, volume: 6201800, high52: 1953.90, low52: 1358.35, marketCap: 6980000000000, pe: 27.8, eps: 60.5,  dividendYield: 0.023 },
  'HDFCBANK.NS':  { symbol: 'HDFCBANK.NS',   longName: 'HDFC Bank Ltd.',                sector: 'Financial Services', industry: 'Banking',      price: 1750.25, previousClose: 1770.60, open: 1769.00, high: 1782.00, low: 1745.00, volume: 9812000, high52: 1880.00, low52: 1363.55, marketCap: 13300000000000, pe: 19.2, eps: 91.2,  dividendYield: 0.011 },
  'WIPRO.NS':     { symbol: 'WIPRO.NS',      longName: 'Wipro Ltd.',                    sector: 'Technology',         industry: 'IT Services',  price: 482.30,  previousClose: 476.85,  open: 479.10,  high: 490.00, low: 475.00,  volume: 5300000, high52: 577.75, low52: 380.10,  marketCap: 2510000000000, pe: 22.5, eps: 21.4,  dividendYield: 0.004 },
  'TATASTEEL.NS': { symbol: 'TATASTEEL.NS',  longName: 'Tata Steel Ltd.',               sector: 'Basic Materials',    industry: 'Steel',        price: 142.30,  previousClose: 137.45,  open: 138.00,  high: 144.80, low: 136.50,  volume: 12100000,high52: 184.25, low52: 111.35,  marketCap: 1760000000000, pe: 12.1, eps: 11.8,  dividendYield: 0.007 },
  'ITC.NS':       { symbol: 'ITC.NS',        longName: 'ITC Ltd.',                      sector: 'Consumer Goods',     industry: 'FMCG',         price: 435.60,  previousClose: 439.00,  open: 438.50,  high: 442.00, low: 432.00,  volume: 7400000, high52: 528.00, low52: 399.35,  marketCap: 5450000000000, pe: 27.0, eps: 16.1,  dividendYield: 0.031 },
  'BAJFINANCE.NS':{ symbol: 'BAJFINANCE.NS', longName: 'Bajaj Finance Ltd.',            sector: 'Financial Services', industry: 'NBFC',         price: 7842.00, previousClose: 7710.30, open: 7750.00, high: 7900.00,low: 7700.00,  volume: 1850000, high52: 8192.45, low52: 5765.40, marketCap: 4730000000000, pe: 37.2, eps: 210.8, dividendYield: 0.005 },
  'SBIN.NS':      { symbol: 'SBIN.NS',       longName: 'State Bank of India',           sector: 'Financial Services', industry: 'Banking',      price: 820.45,  previousClose: 812.30,  open: 815.00,  high: 828.00, low: 810.00,  volume: 18000000,high52: 912.00, low52: 600.65,  marketCap: 7320000000000, pe: 10.5, eps: 78.1,  dividendYield: 0.014 },
  'MARUTI.NS':    { symbol: 'MARUTI.NS',     longName: 'Maruti Suzuki India Ltd.',      sector: 'Auto',               industry: 'Automobiles',  price: 12450.00,previousClose: 12200.00, open: 12280.00,high: 12510.00,low:12150.00, volume: 550000,  high52: 13690.00, low52: 9650.00, marketCap: 3770000000000, pe: 32.0, eps: 389.0, dividendYield: 0.006 },
};

const INDICES = [
  { symbol: '^NSEI',    label: 'NIFTY 50',   value: 22450.60, change: 0.85 },
  { symbol: '^BSESN',   label: 'SENSEX',     value: 73850.25, change: 0.72 },
  { symbol: '^NSEBANK', label: 'BANK NIFTY', value: 47950.10, change: -0.35 },
  { symbol: 'INDIAVIX', label: 'INDIA VIX',  value: 14.25,    change: -2.10 },
];

const SECTORS = [
  { name: 'IT & Technology',     change: 2.14  },
  { name: 'Banking & Finance',   change: -0.62 },
  { name: 'Pharma & Healthcare', change: 1.38  },
  { name: 'Energy & Oil',        change: 0.92  },
  { name: 'FMCG',                change: -0.21 },
  { name: 'Auto',                change: 1.76  },
  { name: 'Metals & Mining',     change: 3.45  },
  { name: 'Real Estate',         change: -1.10 },
  { name: 'Telecom',             change: 0.55  },
  { name: 'Infrastructure',      change: 0.28  },
];

const MOCK_NEWS = [
  { id: 1, title: 'NIFTY 50 scales new highs as FII buying surges amid positive global cues', source: 'Economic Times', time: '2h ago', url: 'https://economictimes.indiatimes.com', sentiment: 'positive', stock: 'NIFTY50' },
  { id: 2, title: 'RBI keeps repo rate unchanged at 6.5%; signals accommodative stance going forward', source: 'Mint', time: '4h ago', url: 'https://livemint.com', sentiment: 'positive', stock: 'HDFCBANK.NS' },
  { id: 3, title: 'TCS misses Q4 revenue estimates; management cautious on near-term IT demand outlook', source: 'NDTV Profit', time: '6h ago', url: 'https://ndtvprofit.com', sentiment: 'negative', stock: 'TCS.NS' },
  { id: 4, title: 'Reliance Industries Q4 profit rises 7% YoY on strong Jio and Retail performance', source: 'Business Standard', time: '8h ago', url: 'https://business-standard.com', sentiment: 'positive', stock: 'RELIANCE.NS' },
  { id: 5, title: 'Infosys raises FY25 revenue guidance to 3-4% in constant currency after strong deal wins', source: 'Moneycontrol', time: '10h ago', url: 'https://moneycontrol.com', sentiment: 'positive', stock: 'INFY.NS' },
  { id: 6, title: 'Tata Steel reports record EBITDA margin of 18.2%; European ops show improvement', source: 'Financial Express', time: '12h ago', url: 'https://financialexpress.com', sentiment: 'positive', stock: 'TATASTEEL.NS' },
  { id: 7, title: 'Bajaj Finance sees 35% YoY AUM growth to ₹3.3 Lakh Crore; NPA ratios stable', source: 'Economic Times', time: '1d ago', url: 'https://economictimes.indiatimes.com', sentiment: 'positive', stock: 'BAJFINANCE.NS' },
  { id: 8, title: 'ITC Hotels demerger gets board approval, analysts see 20% value unlocking potential', source: 'Mint', time: '1d ago', url: 'https://livemint.com', sentiment: 'positive', stock: 'ITC.NS' },
  { id: 9, title: 'HDFC Bank credit growth moderates to 15% as management focuses on deposit mobilisation', source: 'Moneycontrol', time: '1d ago', url: 'https://moneycontrol.com', sentiment: 'neutral', stock: 'HDFCBANK.NS' },
  { id: 10, title: 'SBI reports best-ever annual profit of ₹61,077 crore, declares ₹13.70 dividend', source: 'Business Standard', time: '2d ago', url: 'https://business-standard.com', sentiment: 'positive', stock: 'SBIN.NS' },
];

// ─── History Generator ────────────────────────────────────────────────────────

export function generateMockHistory(symbol, range = '1M') {
  const rangeMap = { '1D': 78, '1W': 35, '1M': 30, '3M': 90, '1Y': 252 };
  const points  = rangeMap[range] || 30;
  const base    = MOCK_QUOTES[symbol]?.price || 1000;
  const trend   = 0.015;
  const labels  = [], prices = [];
  let cur = base * (1 - trend * points * 0.01);
  const now = new Date();
  for (let i = points; i >= 0; i--) {
    const d = new Date(now);
    if (range === '1D') {
      d.setMinutes(d.getMinutes() - i * 5);
      labels.push(d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    } else {
      d.setDate(d.getDate() - i);
      labels.push(d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }));
    }
    cur += (Math.random() - 0.47 + trend) * (base * 0.012);
    prices.push(Math.max(cur, base * 0.5));
  }
  return { labels, prices };
}

// ─── Technical Indicators ─────────────────────────────────────────────────────

export function calcRSI(prices, period = 14) {
  if (prices.length < period + 1) return [];
  const rsi = new Array(period).fill(null);
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff > 0) gains += diff; else losses -= diff;
  }
  let avgGain = gains / period, avgLoss = losses / period;
  rsi.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));
  for (let i = period + 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(diff, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-diff, 0)) / period;
    rsi.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));
  }
  return rsi;
}

export function calcEMA(prices, period) {
  const k = 2 / (period + 1);
  const ema = [prices[0]];
  for (let i = 1; i < prices.length; i++) ema.push(prices[i] * k + ema[i - 1] * (1 - k));
  return ema;
}

export function calcMACD(prices) {
  if (prices.length < 26) return { macdLine: prices.map(() => 0), signalLine: prices.map(() => 0), histogram: prices.map(() => 0) };
  const ema12 = calcEMA(prices, 12);
  const ema26 = calcEMA(prices, 26);
  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const signal26 = calcEMA(macdLine.slice(26), 9);
  const paddedSignal = new Array(26).fill(null).concat(signal26);
  const histogram   = macdLine.map((v, i) => paddedSignal[i] != null ? v - paddedSignal[i] : null);
  return { macdLine, signalLine: paddedSignal, histogram };
}

export function calcBollinger(prices, period = 20, stdDev = 2) {
  const upper = [], lower = [], middle = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) { upper.push(null); lower.push(null); middle.push(null); continue; }
    const slice   = prices.slice(i - period + 1, i + 1);
    const mean    = slice.reduce((a, b) => a + b, 0) / period;
    const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period;
    const sd = Math.sqrt(variance);
    middle.push(mean);
    upper.push(mean + stdDev * sd);
    lower.push(mean - stdDev * sd);
  }
  return { upper, lower, middle };
}

// ─── Sentiment ────────────────────────────────────────────────────────────────

const BULL_WORDS = ['rise','gain','surge','bullish','beat','profit','record','high','growth','positive','strong','rally','upgrade','buy','outperform'];
const BEAR_WORDS = ['fall','drop','loss','bearish','miss','decline','cautious','weak','sell','downgrade','concern','risk','cut','disappoint'];

export function analyzeSentiment(text) {
  const lower = text.toLowerCase();
  let score = 0;
  BULL_WORDS.forEach(w => { if (lower.includes(w)) score++; });
  BEAR_WORDS.forEach(w => { if (lower.includes(w)) score--; });
  if (score > 0) return 'positive';
  if (score < 0) return 'negative';
  return 'neutral';
}

// ─── Live Finnhub Fetchers ────────────────────────────────────────────────────

/**
 * Fetch real-time stock quote from Finnhub.
 * Falls back to mock if API fails.
 */
export async function fetchStockQuote(symbol) {
  const fsym = toFinnhubSymbol(symbol);
  const displaySym = symbol.endsWith('.NS') ? symbol : toDisplaySymbol(fsym);
  try {
    // Fetch quote + profile in parallel
    const [quote, profile] = await Promise.all([
      finnhubGet('/quote', { symbol: fsym }),
      finnhubGet('/stock/profile2', { symbol: fsym }),
    ]);

    if (!quote || quote.c == null || quote.c === 0) {
      throw new Error('Empty quote');
    }

    return {
      symbol:        displaySym,
      longName:      profile.name  || MOCK_QUOTES[displaySym]?.longName  || displaySym,
      sector:        profile.finnhubIndustry || MOCK_QUOTES[displaySym]?.sector  || 'Unknown',
      industry:      profile.finnhubIndustry || MOCK_QUOTES[displaySym]?.industry || 'Unknown',
      logo:          profile.logo  || '',
      webUrl:        profile.weburl || '',
      country:       profile.country || 'IN',
      currency:      profile.currency || 'INR',
      price:         quote.c,           // current price
      previousClose: quote.pc,          // previous close
      open:          quote.o,           // open
      high:          quote.h,           // day high
      low:           quote.l,           // day low
      volume:        MOCK_QUOTES[displaySym]?.volume || 0,
      high52:        quote.h * 1.12,    // Finnhub free tier doesn't give 52w; approximate
      low52:         quote.l * 0.88,
      marketCap:     profile.marketCapitalization ? profile.marketCapitalization * 1e6 : (MOCK_QUOTES[displaySym]?.marketCap || 0),
      pe:            profile.peRatio    || MOCK_QUOTES[displaySym]?.pe  || null,
      eps:           null,
      dividendYield: MOCK_QUOTES[displaySym]?.dividendYield || null,
      exchange:      profile.exchange   || 'NSE',
      ipo:           profile.ipo        || '',
      shareOutstanding: profile.shareOutstanding || null,
    };
  } catch (err) {
    console.warn(`[Finnhub] fetchStockQuote fallback for ${symbol}:`, err.message);
    return MOCK_QUOTES[displaySym] || { ...MOCK_QUOTES['TCS.NS'], symbol: displaySym };
  }
}

/**
 * Fetch OHLCV candles from Finnhub.
 * Falls back to mock history generator.
 */
export async function fetchStockHistory(symbol, range = '1M') {
  const fsym = toFinnhubSymbol(symbol);
  const displaySym = symbol.endsWith('.NS') ? symbol : toDisplaySymbol(fsym);
  const now = Math.floor(Date.now() / 1000);

  const rangeConfig = {
    '1D': { resolution: '5',  from: now - 86400 },
    '1W': { resolution: '15', from: now - 7 * 86400 },
    '1M': { resolution: 'D',  from: now - 30 * 86400 },
    '3M': { resolution: 'D',  from: now - 90 * 86400 },
    '1Y': { resolution: 'W',  from: now - 365 * 86400 },
  };

  const { resolution, from } = rangeConfig[range] || rangeConfig['1M'];

  try {
    const data = await finnhubGet('/stock/candle', {
      symbol: fsym,
      resolution,
      from,
      to: now,
    });

    if (!data || data.s !== 'ok' || !data.t || data.t.length === 0) {
      throw new Error('No candle data');
    }

    const labels = data.t.map(ts => {
      const d = new Date(ts * 1000);
      return range === '1D'
        ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    });

    return {
      labels,
      prices: data.c,   // close prices
      opens:  data.o,
      highs:  data.h,
      lows:   data.l,
      volumes: data.v,
    };
  } catch (err) {
    console.warn(`[Finnhub] fetchStockHistory fallback for ${symbol}:`, err.message);
    return generateMockHistory(displaySym, range);
  }
}

/**
 * Fetch company news from Finnhub.
 * Falls back to mock news.
 */
export async function fetchNews(symbolOrQuery = 'RELIANCE.NS') {
  // For general market news
  const isGeneral = symbolOrQuery === 'Indian stock market' || symbolOrQuery === 'All';

  try {
    let articles = [];

    if (isGeneral) {
      const data = await finnhubGet('/news', { category: 'general', minId: 0 });
      articles = (data || []).slice(0, 10).map((n, i) => ({
        id: n.id || i,
        title: n.headline,
        source: n.source,
        time: timeAgo(n.datetime),
        url: n.url,
        sentiment: analyzeSentiment(n.headline + ' ' + (n.summary || '')),
        stock: 'General',
      }));
    } else {
      const fsym = toFinnhubSymbol(symbolOrQuery);
      const to   = Math.floor(Date.now() / 1000);
      const from = to - 7 * 86400; // last 7 days
      const fromDate = new Date(from * 1000).toISOString().split('T')[0];
      const toDate   = new Date(to   * 1000).toISOString().split('T')[0];
      const data = await finnhubGet('/company-news', { symbol: fsym, from: fromDate, to: toDate });
      articles = (data || []).slice(0, 8).map((n, i) => ({
        id: n.id || i,
        title: n.headline,
        source: n.source,
        time: timeAgo(n.datetime),
        url: n.url,
        sentiment: analyzeSentiment(n.headline + ' ' + (n.summary || '')),
        stock: symbolOrQuery,
      }));
    }

    return articles.filter(a => a.title).length > 0
      ? articles.filter(a => a.title)
      : MOCK_NEWS.filter(n => isGeneral || n.stock === symbolOrQuery || n.stock === 'NIFTY50').slice(0, 6);

  } catch (err) {
    console.warn('[Finnhub] fetchNews fallback:', err.message);
    return MOCK_NEWS.filter(n =>
      isGeneral || n.stock === symbolOrQuery || n.title.toLowerCase().includes((symbolOrQuery || '').toLowerCase())
    ).slice(0, 6);
  }
}

/**
 * Fetch live indices from Finnhub (NSEI, BSESN).
 * Falls back to mock index data.
 */
export async function fetchLiveIndices() {
  const targets = [
    { fsym: '^NSEI',    label: 'NIFTY 50',   mock: INDICES[0] },
    { fsym: '^BSESN',   label: 'SENSEX',     mock: INDICES[1] },
    { fsym: '^NSEBANK', label: 'BANK NIFTY', mock: INDICES[2] },
    { fsym: '^VIX',     label: 'INDIA VIX',  mock: INDICES[3] },
  ];
  const results = await Promise.all(targets.map(async ({ fsym, label, mock }) => {
    try {
      const q = await finnhubGet('/quote', { symbol: fsym });
      if (!q || !q.c) throw new Error('empty');
      return { label, value: q.c, change: +(((q.c - q.pc) / q.pc) * 100).toFixed(2) };
    } catch {
      return mock;
    }
  }));
  return results;
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function timeAgo(unixTs) {
  const diff = Math.floor(Date.now() / 1000) - unixTs;
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ─── Static helpers ───────────────────────────────────────────────────────────

export function getMockQuote(symbol) {
  return MOCK_QUOTES[symbol] || { ...MOCK_QUOTES['TCS.NS'], symbol };
}

export function getAllMockQuotes() {
  return Object.values(MOCK_QUOTES);
}

export function getSectors() {
  return SECTORS;
}

export function getIndices() {
  return INDICES;
}

export function getGainersLosers() {
  const all = Object.values(MOCK_QUOTES);
  const enriched = all.map(s => ({
    ...s,
    change: +((s.price - s.previousClose) / s.previousClose * 100).toFixed(2),
    vol:    (s.volume / 1e6).toFixed(1) + 'M',
  }));
  const sorted = [...enriched].sort((a, b) => b.change - a.change);
  return { gainers: sorted.slice(0, 4), losers: sorted.slice(-4).reverse() };
}

export const POPULAR_STOCKS = [
  'RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS',
  'WIPRO.NS', 'TATASTEEL.NS', 'ITC.NS', 'BAJFINANCE.NS',
  'SBIN.NS', 'MARUTI.NS',
];
