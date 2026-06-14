import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { TrendingUp, TrendingDown, Star, BarChart2, Info, Newspaper } from 'lucide-react';
import {
  fetchStockQuote, fetchStockHistory, fetchNews,
  calcRSI, calcMACD, calcBollinger, generateMockHistory, getMockQuote
} from '../services/stockApi';
import MetricBar from '../components/MetricBar';
import NewsCard from '../components/NewsCard';
import { SkeletonCard, SkeletonChart } from '../components/LoadingSkeleton';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const CHART_BASE_OPTIONS = {
  responsive: true, maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top', labels: { color: '#9CA3AF', font: { family: 'Inter', size: 12 }, boxWidth: 12 } },
    tooltip: {
      backgroundColor: 'rgba(11,15,26,0.97)', titleColor: '#fff', bodyColor: '#9CA3AF',
      borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1, padding: 12,
      titleFont: { family: 'Inter', size: 13 }, bodyFont: { family: 'JetBrains Mono', size: 13 },
    },
  },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { family: 'JetBrains Mono', size: 11 } } },
  },
};

const MetricCard = ({ label, value, sub, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
    className="glass-panel"
    style={{ padding: '16px 18px', flex: '1 1 130px' }}
  >
    <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
    <div className="financial-number" style={{ fontSize: '18px', fontWeight: '700' }}>{value}</div>
    {sub && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{sub}</div>}
  </motion.div>
);

function Analyzer() {
  const { symbol: routeSymbol } = useParams();
  const symbol = routeSymbol || 'TCS.NS';
  const [timeRange, setTimeRange] = useState('1M');
  const [activeChart, setActiveChart] = useState('price');
  const [stockInfo, setStockInfo] = useState(null);
  const [history, setHistory] = useState({ labels: [], prices: [] });
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [watchlisted, setWatchlisted] = useState(false);
  const [fundamentals, setFundamentals] = useState(null);

  const BACKEND = 'http://localhost:8000';

  // Load watchlist status from backend
  useEffect(() => {
    fetch(`${BACKEND}/api/watchlist`)
      .then(r => r.json())
      .then(list => setWatchlisted(list.some(w => w.symbol === symbol)))
      .catch(() => {});
  }, [symbol]);

  const toggleWatchlist = async () => {
    try {
      if (watchlisted) {
        await fetch(`${BACKEND}/api/watchlist/${symbol}`, { method: 'DELETE' });
      } else {
        await fetch(`${BACKEND}/api/watchlist`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol }),
        });
      }
      setWatchlisted(!watchlisted);
    } catch {
      setWatchlisted(!watchlisted); // optimistic update
    }
  };

  useEffect(() => {
    setLoading(true);
    const load = async () => {
      const [info, hist, n] = await Promise.all([
        fetchStockQuote(symbol),
        fetchStockHistory(symbol, timeRange),
        fetchNews(symbol),
      ]);
      setStockInfo(info);
      setHistory(hist.labels.length > 0 ? hist : generateMockHistory(symbol, timeRange));
      setNews(n.slice(0, 5));
      setLoading(false);

      // Fetch deep fundamentals from backend
      try {
        const fundResp = await fetch(`${BACKEND}/api/stock/${symbol}/fundamentals`);
        if (fundResp.ok) setFundamentals(await fundResp.json());
      } catch {}
    };
    load();
  }, [symbol, timeRange]);

  const prices = history.prices.filter(Boolean);
  const rsi = calcRSI(prices);
  const { macdLine, signalLine, histogram } = calcMACD(prices.length >= 26 ? prices : prices.concat(new Array(26).fill(prices[prices.length - 1] || 0)));
  const { upper, lower, middle } = calcBollinger(prices);

  const priceColor = (stockInfo && stockInfo.price >= stockInfo.previousClose) ? '#3B82F6' : '#EF4444';
  const isPositive = stockInfo ? stockInfo.price >= stockInfo.previousClose : true;
  const change = stockInfo ? (stockInfo.price - stockInfo.previousClose).toFixed(2) : 0;
  const changePct = stockInfo ? (((stockInfo.price - stockInfo.previousClose) / stockInfo.previousClose) * 100).toFixed(2) : 0;

  // Chart datasets by active tab
  const chartData = {
    price: {
      labels: history.labels,
      datasets: [
        {
          label: symbol,
          data: history.prices,
          borderColor: priceColor,
          backgroundColor: isPositive ? 'rgba(59,130,246,0.08)' : 'rgba(239,68,68,0.08)',
          fill: true, tension: 0.4, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5,
        },
        {
          label: 'BB Upper',
          data: upper,
          borderColor: 'rgba(139,92,246,0.5)',
          borderDash: [4, 4], borderWidth: 1, pointRadius: 0, fill: false, tension: 0.4,
        },
        {
          label: 'BB Lower',
          data: lower,
          borderColor: 'rgba(139,92,246,0.5)',
          borderDash: [4, 4], borderWidth: 1, pointRadius: 0, fill: false, tension: 0.4,
        },
      ],
    },
    rsi: {
      labels: history.labels,
      datasets: [{
        label: 'RSI (14)',
        data: rsi,
        borderColor: '#F59E0B',
        backgroundColor: 'rgba(245,158,11,0.08)',
        fill: true, tension: 0.4, borderWidth: 2, pointRadius: 0,
      }],
    },
    macd: {
      labels: history.labels,
      datasets: [
        { label: 'MACD', data: macdLine, borderColor: '#3B82F6', borderWidth: 1.5, pointRadius: 0, tension: 0.3, fill: false },
        { label: 'Signal', data: signalLine, borderColor: '#EF4444', borderWidth: 1.5, pointRadius: 0, tension: 0.3, fill: false },
      ],
    },
  };

  const rsiOptions = {
    ...CHART_BASE_OPTIONS,
    scales: {
      ...CHART_BASE_OPTIONS.scales,
      y: { ...CHART_BASE_OPTIONS.scales.y, min: 0, max: 100,
        ticks: { ...CHART_BASE_OPTIONS.scales.y.ticks,
          callback: (v) => v,
        },
      },
    },
    plugins: {
      ...CHART_BASE_OPTIONS.plugins,
      annotation: {},
    },
  };

  const ranges = ['1D', '1W', '1M', '3M', '1Y'];
  const chartTabs = ['price', 'rsi', 'macd'];

  const rsiValue = rsi.filter(Boolean).slice(-1)[0];
  const rsiSignal = rsiValue > 70 ? 'Overbought' : rsiValue < 30 ? 'Oversold' : 'Neutral';

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Header */}
      {loading ? <SkeletonCard lines={3} /> : stockInfo && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '28px', fontWeight: '800', margin: 0 }}>{stockInfo.symbol}</h2>
                <span className="badge badge-neutral">{stockInfo.longName}</span>
                {stockInfo.sector && stockInfo.sector !== 'Unknown' && (
                  <span className="badge badge-blue">{stockInfo.sector}</span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' }}>
                <span className="financial-number" style={{ fontSize: '42px', fontWeight: '800' }}>
                  ₹{stockInfo.price.toLocaleString('en-IN')}
                </span>
                <span style={{
                  display: 'flex', alignItems: 'center', gap: '4px', fontSize: '16px', fontWeight: '600',
                  color: isPositive ? 'var(--status-positive)' : 'var(--status-negative)',
                }}>
                  {isPositive ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                  {isPositive ? '+' : ''}{change} ({isPositive ? '+' : ''}{changePct}%)
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                className="btn-ghost"
              onClick={toggleWatchlist}
                style={{ color: watchlisted ? '#F59E0B' : undefined, borderColor: watchlisted ? 'rgba(245,158,11,0.4)' : undefined }}
              >
                <Star size={16} fill={watchlisted ? '#F59E0B' : 'none'} /> {watchlisted ? 'Watching' : 'Watchlist'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Metrics Row */}
      {loading ? (
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {[0,1,2,3,4,5].map(i => <div key={i} style={{ flex: '1 1 130px' }}><SkeletonCard lines={2} /></div>)}
        </div>
      ) : stockInfo && (
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <MetricCard label="Prev Close"  value={`₹${stockInfo.previousClose?.toLocaleString('en-IN') || '—'}`} delay={0.05} />
          <MetricCard label="Open"        value={`₹${stockInfo.open?.toLocaleString('en-IN') || '—'}`} delay={0.1} />
          <MetricCard label="Volume"      value={stockInfo.volume ? (stockInfo.volume / 1e6).toFixed(2) + 'M' : '—'} delay={0.15} />
          <MetricCard label="Market Cap"  value={stockInfo.marketCap ? '₹' + (stockInfo.marketCap / 1e12).toFixed(2) + 'T' : '—'} delay={0.2} />
          <MetricCard label="P/E Ratio"   value={stockInfo.pe ? stockInfo.pe.toFixed(1) : '—'} delay={0.25} />
          <MetricCard label="RSI (14)"    value={rsiValue ? rsiValue.toFixed(1) : '—'} sub={rsiSignal} delay={0.3} />
        </div>
      )}

      {/* 52W Range */}
      {!loading && stockInfo && stockInfo.high52 && (
        <div className="glass-panel" style={{ padding: '20px' }}>
          <MetricBar
            label="52-Week Range"
            value={stockInfo.price}
            min={stockInfo.low52}
            max={stockInfo.high52}
            color="linear-gradient(90deg, var(--accent-neon-blue), var(--accent-electric-teal))"
            valueFmt={`₹${stockInfo.price.toLocaleString('en-IN')}`}
            minLabel={`₹${stockInfo.low52?.toLocaleString('en-IN')}`}
            maxLabel={`₹${stockInfo.high52?.toLocaleString('en-IN')}`}
          />
        </div>
      )}

      {/* Chart */}
      {loading ? <SkeletonChart /> : (
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart2 className="text-gradient" size={18} />
              {activeChart === 'price' ? 'Price + Bollinger Bands' : activeChart === 'rsi' ? 'RSI (14)' : 'MACD Indicator'}
            </h3>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <div className="tab-bar">
                {chartTabs.map(t => (
                  <button key={t} className={`tab-btn ${activeChart === t ? 'active' : ''}`} onClick={() => setActiveChart(t)}>
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="tab-bar">
                {ranges.map(r => (
                  <button key={r} className={`tab-btn ${timeRange === r ? 'active' : ''}`} onClick={() => setTimeRange(r)}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {/* RSI reference lines via CSS */}
          <div style={{ position: 'relative', height: '360px' }}>
            {activeChart === 'rsi' && (
              <>
                <div style={{ position: 'absolute', top: `${(1 - 70/100) * 100}%`, left: 0, right: 0, height: 1, background: 'rgba(239,68,68,0.4)', zIndex: 1, pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', top: `${(1 - 30/100) * 100}%`, left: 0, right: 0, height: 1, background: 'rgba(34,197,94,0.4)', zIndex: 1, pointerEvents: 'none' }} />
              </>
            )}
            <Line
              data={chartData[activeChart]}
              options={activeChart === 'rsi' ? rsiOptions : CHART_BASE_OPTIONS}
            />
          </div>
        </div>
      )}

      {/* Fundamentals */}
      {!loading && (stockInfo || fundamentals) && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={18} className="text-gradient" /> Company Fundamentals
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
            {[
              { label: 'EPS (TTM)',        value: fundamentals?.eps ? `₹${Number(fundamentals.eps).toFixed(2)}` : (stockInfo?.eps ? `₹${stockInfo.eps.toFixed(2)}` : '—') },
              { label: 'P/E Ratio',        value: fundamentals?.trailingPE?.toFixed(1) ?? stockInfo?.pe?.toFixed(1) ?? '—' },
              { label: 'Forward P/E',      value: fundamentals?.forwardPE?.toFixed(1) ?? '—' },
              { label: 'Price/Book',       value: fundamentals?.priceToBook?.toFixed(2) ?? '—' },
              { label: 'Book Value',       value: fundamentals?.bookValue ? `₹${Number(fundamentals.bookValue).toFixed(2)}` : '—' },
              { label: 'Debt/Equity',      value: fundamentals?.debtToEquity?.toFixed(2) ?? '—' },
              { label: 'ROE',              value: fundamentals?.returnOnEquity ? `${(fundamentals.returnOnEquity * 100).toFixed(1)}%` : '—' },
              { label: 'Revenue Growth',   value: fundamentals?.revenueGrowth ? `${(fundamentals.revenueGrowth * 100).toFixed(1)}%` : '—' },
              { label: 'Earnings Growth',  value: fundamentals?.earningsGrowth ? `${(fundamentals.earningsGrowth * 100).toFixed(1)}%` : '—' },
              { label: 'Dividend Yield',   value: fundamentals?.dividendYield ? `${(fundamentals.dividendYield * 100).toFixed(2)}%` : (stockInfo?.dividendYield ? `${(stockInfo.dividendYield * 100).toFixed(2)}%` : '—') },
              { label: '52W High',         value: stockInfo?.high52 ? `₹${stockInfo.high52.toLocaleString('en-IN')}` : '—' },
              { label: '52W Low',          value: stockInfo?.low52 ? `₹${stockInfo.low52.toLocaleString('en-IN')}` : '—' },
              { label: 'Industry',         value: stockInfo?.industry || fundamentals?.industry || '—' },
              { label: 'Sector',           value: stockInfo?.sector || fundamentals?.sector || '—' },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', border: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{label}</span>
                <span className="financial-number" style={{ fontSize: '14px', fontWeight: '600' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* News */}
      {news.length > 0 && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Newspaper size={18} className="text-gradient" /> Latest News
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {news.map(article => (
              <NewsCard key={article.id} article={article} compact />
            ))}
          </div>
        </div>
      )}

    </motion.div>
  );
}

export default Analyzer;
