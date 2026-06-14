import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend, Filler
} from 'chart.js';
import { TrendingUp, TrendingDown, ArrowLeftRight, BarChart2, Info } from 'lucide-react';
import {
  fetchStockQuote, fetchStockHistory, generateMockHistory, getMockQuote, POPULAR_STOCKS
} from '../services/stockApi';
import { SkeletonCard, SkeletonChart } from '../components/LoadingSkeleton';
import MetricBar from '../components/MetricBar';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top', labels: { color: '#9CA3AF', font: { family: 'Inter', size: 12 }, boxWidth: 12 } },
    tooltip: {
      backgroundColor: 'rgba(11,15,26,0.97)', titleColor: '#fff', bodyColor: '#9CA3AF',
      borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1, padding: 12,
    },
  },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { family: 'JetBrains Mono', size: 11 } } },
  },
};

const fmt = (v, digits = 2) =>
  v != null ? `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: digits })}` : '—';
const fmtPct = v => (v != null ? `${(v * 100).toFixed(2)}%` : '—');
const fmtCr = v => (v != null ? `₹${(v / 1e7).toFixed(0)} Cr` : '—');

function StatCell({ label, v1, v2, better }) {
  // better: 'lower' | 'higher' | null
  const n1 = parseFloat(v1);
  const n2 = parseFloat(v2);
  let hl1 = null, hl2 = null;
  if (!isNaN(n1) && !isNaN(n2) && better) {
    const winner = better === 'higher' ? (n1 > n2 ? 1 : 2) : (n1 < n2 ? 1 : 2);
    if (winner === 1) hl1 = 'var(--status-positive)';
    if (winner === 2) hl2 = 'var(--status-positive)';
  }
  return (
    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <td style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500' }}>{label}</td>
      <td style={{ padding: '12px 16px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: '600', color: hl1 || 'var(--text-primary)' }}>{v1}</td>
      <td style={{ padding: '12px 16px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: '600', color: hl2 || 'var(--text-primary)' }}>{v2}</td>
    </tr>
  );
}

function StockSelector({ label, value, onChange, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        id={`compare-select-${label.replace(/\s/g, '-').toLowerCase()}`}
        style={{
          background: 'rgba(0,0,0,0.3)', border: `1px solid ${color}40`,
          borderRadius: '10px', padding: '10px 16px', color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)', fontSize: '15px', outline: 'none',
          cursor: 'pointer', minWidth: '200px',
        }}
      >
        {POPULAR_STOCKS.map(s => (
          <option key={s} value={s}>{s.replace('.NS', '')}</option>
        ))}
      </select>
    </div>
  );
}

function Compare() {
  const [sym1, setSym1] = useState('RELIANCE.NS');
  const [sym2, setSym2] = useState('TCS.NS');
  const [range, setRange] = useState('1M');
  const [loading, setLoading] = useState(true);
  const [data1, setData1] = useState(null);
  const [data2, setData2] = useState(null);
  const [hist1, setHist1] = useState({ labels: [], prices: [] });
  const [hist2, setHist2] = useState({ labels: [], prices: [] });
  const [fund1, setFund1] = useState(null);
  const [fund2, setFund2] = useState(null);

  const BACKEND = 'http://localhost:8000';

  useEffect(() => {
    setLoading(true);
    const load = async () => {
      try {
        const [q1, q2, h1, h2] = await Promise.all([
          fetchStockQuote(sym1),
          fetchStockQuote(sym2),
          fetchStockHistory(sym1, range),
          fetchStockHistory(sym2, range),
        ]);
        setData1(q1); setData2(q2);
        setHist1(h1.prices?.length ? h1 : generateMockHistory(sym1, range));
        setHist2(h2.prices?.length ? h2 : generateMockHistory(sym2, range));

        // Fetch fundamentals from backend
        try {
          const [f1, f2] = await Promise.all([
            fetch(`${BACKEND}/api/stock/${sym1}/fundamentals`).then(r => r.json()),
            fetch(`${BACKEND}/api/stock/${sym2}/fundamentals`).then(r => r.json()),
          ]);
          setFund1(f1); setFund2(f2);
        } catch {
          setFund1(null); setFund2(null);
        }
      } catch {
        setData1(getMockQuote(sym1)); setData2(getMockQuote(sym2));
        setHist1(generateMockHistory(sym1, range));
        setHist2(generateMockHistory(sym2, range));
      }
      setLoading(false);
    };
    load();
  }, [sym1, sym2, range]);

  // Normalize both price series to % change from first point for overlay
  const normalise = (prices) => {
    if (!prices || prices.length === 0) return [];
    const base = prices[0] || 1;
    return prices.map(p => +((p / base - 1) * 100).toFixed(2));
  };

  const labels = hist1.labels.length >= hist2.labels.length ? hist1.labels : hist2.labels;
  const chartData = {
    labels,
    datasets: [
      {
        label: sym1.replace('.NS', ''),
        data: normalise(hist1.prices),
        borderColor: '#3B82F6', backgroundColor: 'rgba(59,130,246,0.08)',
        fill: true, tension: 0.4, borderWidth: 2, pointRadius: 0,
      },
      {
        label: sym2.replace('.NS', ''),
        data: normalise(hist2.prices),
        borderColor: '#2DD4BF', backgroundColor: 'rgba(45,212,191,0.08)',
        fill: true, tension: 0.4, borderWidth: 2, pointRadius: 0,
      },
    ],
  };

  const d1 = data1;
  const d2 = data2;
  const f1 = fund1;
  const f2 = fund2;

  const chg1 = d1 ? d1.price - d1.previousClose : 0;
  const chg2 = d2 ? d2.price - d2.previousClose : 0;
  const pct1 = d1 ? ((chg1 / d1.previousClose) * 100).toFixed(2) : 0;
  const pct2 = d2 ? ((chg2 / d2.previousClose) * 100).toFixed(2) : 0;
  const pos1 = chg1 >= 0;
  const pos2 = chg2 >= 0;

  const ranges = ['1D', '1W', '1M', '3M', '1Y'];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Header */}
      <div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ArrowLeftRight size={24} className="text-gradient" /> Stock Comparison
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Compare two Indian stocks side-by-side</p>
      </div>

      {/* Selectors */}
      <div className="glass-panel" style={{ padding: '20px', display: 'flex', gap: '20px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <StockSelector label="Stock A" value={sym1} onChange={setSym1} color="#3B82F6" />
        <div style={{ display: 'flex', alignItems: 'center', paddingBottom: '8px' }}>
          <ArrowLeftRight size={20} style={{ color: 'var(--text-muted)' }} />
        </div>
        <StockSelector label="Stock B" value={sym2} onChange={setSym2} color="#2DD4BF" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Time Range</label>
          <div className="tab-bar">
            {ranges.map(r => (
              <button key={r} id={`range-btn-${r}`} className={`tab-btn ${range === r ? 'active' : ''}`} onClick={() => setRange(r)}>{r}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Price Headers */}
      {loading ? (
        <div style={{ display: 'flex', gap: '20px' }}>
          <div style={{ flex: 1 }}><SkeletonCard lines={3} /></div>
          <div style={{ flex: 1 }}><SkeletonCard lines={3} /></div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          {[
            { d: d1, pct: pct1, chg: chg1, pos: pos1, color: '#3B82F6', sym: sym1 },
            { d: d2, pct: pct2, chg: chg2, pos: pos2, color: '#2DD4BF', sym: sym2 },
          ].map(({ d, pct, chg, pos, color, sym }) => d && (
            <motion.div key={sym} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              className="glass-panel" style={{ flex: 1, minWidth: '260px', padding: '24px', borderTop: `3px solid ${color}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: color }} />
                <span style={{ fontSize: '20px', fontWeight: '800' }}>{sym.replace('.NS', '')}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{d.longName}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                <span className="financial-number" style={{ fontSize: '34px', fontWeight: '800' }}>
                  {fmt(d.price, 2)}
                </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: pos ? 'var(--status-positive)' : 'var(--status-negative)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {pos ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {pos ? '+' : ''}{Number(chg).toFixed(2)} ({pos ? '+' : ''}{pct}%)
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                {d.sector} · NSE
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Overlaid Price Chart */}
      {loading ? <SkeletonChart /> : (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart2 size={18} className="text-gradient" /> Relative Performance (% change from period start)
          </h3>
          <div style={{ height: '320px' }}>
            <Line data={chartData} options={{
              ...CHART_OPTS,
              plugins: { ...CHART_OPTS.plugins, legend: { ...CHART_OPTS.plugins.legend, display: true } },
              scales: {
                ...CHART_OPTS.scales,
                y: {
                  ...CHART_OPTS.scales.y,
                  ticks: { ...CHART_OPTS.scales.y.ticks, callback: v => `${v > 0 ? '+' : ''}${v}%` },
                },
              },
            }} />
          </div>
        </div>
      )}

      {/* 52W Range */}
      {!loading && d1 && d2 && (
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          {[
            { d: d1, color: 'linear-gradient(90deg, #3B82F6, #60A5FA)', sym: sym1 },
            { d: d2, color: 'linear-gradient(90deg, #2DD4BF, #06B6D4)', sym: sym2 },
          ].map(({ d, color, sym }) => d.high52 && (
            <div key={sym} className="glass-panel" style={{ flex: 1, minWidth: '260px', padding: '20px' }}>
              <MetricBar
                label={`${sym.replace('.NS', '')} — 52-Week Range`}
                value={d.price} min={d.low52} max={d.high52}
                color={color}
                valueFmt={fmt(d.price)}
                minLabel={fmt(d.low52)} maxLabel={fmt(d.high52)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Comparison Table */}
      {!loading && d1 && d2 && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={18} className="text-gradient" /> Key Metrics Comparison
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Metric</th>
                  <th style={{ padding: '10px 16px', textAlign: 'center', fontSize: '14px', fontWeight: '700', color: '#60A5FA' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#3B82F6' }} />
                      {sym1.replace('.NS', '')}
                    </div>
                  </th>
                  <th style={{ padding: '10px 16px', textAlign: 'center', fontSize: '14px', fontWeight: '700', color: '#2DD4BF' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#2DD4BF' }} />
                      {sym2.replace('.NS', '')}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                <StatCell label="Current Price" v1={fmt(d1.price)} v2={fmt(d2.price)} better={null} />
                <StatCell label="Day Change" v1={`${pos1 ? '+' : ''}${pct1}%`} v2={`${pos2 ? '+' : ''}${pct2}%`} better="higher" />
                <StatCell label="Market Cap" v1={fmtCr(d1.marketCap)} v2={fmtCr(d2.marketCap)} better="higher" />
                <StatCell label="P/E Ratio" v1={d1.pe?.toFixed(1) ?? (f1?.trailingPE?.toFixed(1) ?? '—')} v2={d2.pe?.toFixed(1) ?? (f2?.trailingPE?.toFixed(1) ?? '—')} better="lower" />
                <StatCell label="EPS (TTM)" v1={f1?.eps ? fmt(f1.eps, 2) : '—'} v2={f2?.eps ? fmt(f2.eps, 2) : '—'} better="higher" />
                <StatCell label="P/B Ratio" v1={f1?.priceToBook?.toFixed(2) ?? '—'} v2={f2?.priceToBook?.toFixed(2) ?? '—'} better="lower" />
                <StatCell label="Debt/Equity" v1={f1?.debtToEquity?.toFixed(2) ?? '—'} v2={f2?.debtToEquity?.toFixed(2) ?? '—'} better="lower" />
                <StatCell label="ROE" v1={f1?.returnOnEquity ? fmtPct(f1.returnOnEquity) : '—'} v2={f2?.returnOnEquity ? fmtPct(f2.returnOnEquity) : '—'} better="higher" />
                <StatCell label="Revenue Growth" v1={f1?.revenueGrowth ? fmtPct(f1.revenueGrowth) : '—'} v2={f2?.revenueGrowth ? fmtPct(f2.revenueGrowth) : '—'} better="higher" />
                <StatCell label="Dividend Yield" v1={d1.dividendYield ? fmtPct(d1.dividendYield) : (f1?.dividendYield ? fmtPct(f1.dividendYield) : '—')} v2={d2.dividendYield ? fmtPct(d2.dividendYield) : (f2?.dividendYield ? fmtPct(f2.dividendYield) : '—')} better="higher" />
                <StatCell label="52W High" v1={fmt(d1.high52)} v2={fmt(d2.high52)} better={null} />
                <StatCell label="52W Low" v1={fmt(d1.low52)} v2={fmt(d2.low52)} better={null} />
                <StatCell label="Volume" v1={d1.volume ? `${(d1.volume / 1e6).toFixed(1)}M` : '—'} v2={d2.volume ? `${(d2.volume / 1e6).toFixed(1)}M` : '—'} better="higher" />
                <StatCell label="Sector" v1={d1.sector || '—'} v2={d2.sector || '—'} better={null} />
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '12px' }}>
            🟢 Green highlight = better value for that metric. Data from Finnhub + Yahoo Finance.
          </p>
        </div>
      )}

    </motion.div>
  );
}

export default Compare;
