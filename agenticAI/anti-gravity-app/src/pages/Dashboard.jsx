import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Clock, Activity, RefreshCw, BarChart2 } from 'lucide-react';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { getGainersLosers, getIndices, getSectors, generateMockHistory, fetchLiveIndices } from '../services/stockApi';
import { SkeletonCard } from '../components/LoadingSkeleton';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const chartDefaults = {
  responsive: true, maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: 'rgba(17,24,39,0.95)', titleColor: '#fff', bodyColor: '#9CA3AF', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1 },
  },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11, family: 'JetBrains Mono' } } },
  },
};

// ─── Sparkline inside market card ────────────────────────────────────────────
function Sparkline({ prices, positive }) {
  const data = {
    labels: prices.map((_, i) => i),
    datasets: [{
      data: prices,
      borderColor: positive ? '#22C55E' : '#EF4444',
      backgroundColor: positive ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
      fill: true, tension: 0.4, borderWidth: 1.5, pointRadius: 0,
    }],
  };
  const opts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    scales: { x: { display: false }, y: { display: false } },
    animation: false,
  };
  return <Line data={data} options={opts} />;
}

// ─── Market Index Card ────────────────────────────────────────────────────────
const MarketCard = ({ title, value, change, delay }) => {
  const isPositive = change >= 0;
  const sparkPrices = generateMockHistory(title, '1W').prices.slice(-20);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="glass-panel"
      style={{ padding: '20px', flex: 1, minWidth: '190px', display: 'flex', flexDirection: 'column', gap: '8px' }}
    >
      <div style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>{title}</div>
      <div className="financial-number" style={{ fontSize: '26px', fontWeight: '700' }}>
        {value.toLocaleString('en-IN')}
      </div>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '13px',
        color: isPositive ? 'var(--status-positive)' : 'var(--status-negative)',
        background: isPositive ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
        padding: '3px 8px', borderRadius: '8px', alignSelf: 'flex-start',
      }}>
        {isPositive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
        {Math.abs(change)}%
      </div>
      <div style={{ height: '48px', marginTop: '4px' }}>
        <Sparkline prices={sparkPrices} positive={isPositive} />
      </div>
    </motion.div>
  );
};

// ─── Stock List Card ──────────────────────────────────────────────────────────
const StockListCard = ({ title, stocks, type }) => (
  <motion.div
    initial={{ opacity: 0, x: type === 'gainers' ? -20 : 20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.6 }}
    className="glass-panel"
    style={{ padding: '24px', flex: 1 }}
  >
    <h3 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
      {type === 'gainers'
        ? <TrendingUp size={18} className="text-positive" />
        : <TrendingDown size={18} className="text-negative" />}
      {title}
    </h3>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {stocks.map((stock, i) => (
        <div key={i} style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px',
          border: '1px solid rgba(255,255,255,0.05)', transition: 'all 0.2s', cursor: 'pointer',
        }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(59,130,246,0.06)'; e.currentTarget.style.borderColor = 'rgba(59,130,246,0.2)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; }}
        >
          <div>
            <div style={{ fontWeight: '600', fontSize: '14px' }}>{stock.symbol.replace('.NS', '')}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Vol: {stock.vol}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="financial-number" style={{ fontWeight: '600', fontSize: '14px' }}>₹{stock.price.toFixed(2)}</div>
            <div style={{ fontSize: '12px', color: stock.change >= 0 ? 'var(--status-positive)' : 'var(--status-negative)' }}>
              {stock.change >= 0 ? '+' : ''}{stock.change}%
            </div>
          </div>
        </div>
      ))}
    </div>
  </motion.div>
);

// ─── Sector Heatmap ───────────────────────────────────────────────────────────
const SectorHeatmap = ({ sectors }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }}
    className="glass-panel"
    style={{ padding: '24px' }}
  >
    <h3 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
      <BarChart2 size={18} className="text-gradient" /> Sector Performance
    </h3>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '10px' }}>
      {sectors.map((s) => {
        const isPos = s.change >= 0;
        const intensity = Math.min(Math.abs(s.change) / 4, 1);
        return (
          <div
            key={s.name}
            style={{
              padding: '14px 12px', borderRadius: '12px', textAlign: 'center', cursor: 'pointer',
              background: isPos
                ? `rgba(34,197,94,${0.08 + intensity * 0.18})`
                : `rgba(239,68,68,${0.08 + intensity * 0.18})`,
              border: `1px solid ${isPos ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
              transition: 'transform 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '500' }}>{s.name}</div>
            <div className="financial-number" style={{ fontSize: '18px', fontWeight: '700', color: isPos ? 'var(--status-positive)' : 'var(--status-negative)' }}>
              {isPos ? '+' : ''}{s.change.toFixed(2)}%
            </div>
          </div>
        );
      })}
    </div>
  </motion.div>
);

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [indices, setIndices] = useState(getIndices());
  const { gainers, losers } = getGainersLosers();
  const sectors = getSectors();

  useEffect(() => {
    // Initial fetch via REST
    const load = async () => {
      try {
        const live = await fetchLiveIndices();
        setIndices(live);
      } catch {}
      setLoading(false);
    };
    load();

    // WebSocket connection to Track B Backend
    let ws;
    try {
      ws = new WebSocket('ws://localhost:8000/ws/live');
      ws.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        if (payload.type === 'trade' && payload.data) {
          const trade = payload.data[0];
          setIndices(prev => prev.map(idx => 
            idx.symbol === trade.s ? { ...idx, value: trade.p } : idx
          ));
        }
      };
    } catch (err) {
      console.warn("WebSocket connection failed, relying on REST");
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const live = await fetchLiveIndices();
      setIndices(live);
    } catch {}
    setLoading(false);
    setLastUpdated(new Date());
  };

  // Volume bar chart
  const volData = {
    labels: gainers.map(s => s.symbol.replace('.NS', '')),
    datasets: [{
      label: 'Volume (M)',
      data: gainers.map(s => parseFloat(s.vol)),
      backgroundColor: ['rgba(59,130,246,0.7)', 'rgba(45,212,191,0.7)', 'rgba(139,92,246,0.7)', 'rgba(245,158,11,0.7)'],
      borderRadius: 8, borderSkipped: false,
    }],
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '26px', fontWeight: '700', marginBottom: '4px' }}>Market Overview</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Indian equity markets at a glance</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '13px' }}>
            <Clock size={14} />
            {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
          <button className="btn-ghost" onClick={handleRefresh} style={{ padding: '7px 14px', fontSize: '13px' }}>
            <RefreshCw size={14} style={{ animation: loading ? 'spin 0.8s linear infinite' : 'none' }} />
            Refresh
          </button>
        </div>
      </div>

      {/* Index Cards */}
      {loading ? (
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          {[0,1,2,3].map(i => <div key={i} style={{ flex: 1, minWidth: '190px' }}><SkeletonCard /></div>)}
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          {indices.map((idx, i) => (
            <MarketCard key={idx.label} title={idx.label} value={idx.value} change={idx.change} delay={i * 0.1} />
          ))}
        </div>
      )}

      {/* Gainers / Losers / Volume */}
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <StockListCard title="Top Gainers" stocks={gainers} type="gainers" />
        <StockListCard title="Top Losers" stocks={losers} type="losers" />

        {/* Volume Chart */}
        <motion.div
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}
          className="glass-panel"
          style={{ padding: '24px', flex: 1, minWidth: '220px', display: 'flex', flexDirection: 'column' }}
        >
          <h3 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity className="text-gradient" size={18} /> Volume Leaders
          </h3>
          <div style={{ flex: 1, minHeight: '180px' }}>
            <Bar data={volData} options={{ ...chartDefaults, indexAxis: 'y' }} />
          </div>
        </motion.div>
      </div>

      {/* Sector Heatmap */}
      <SectorHeatmap sectors={sectors} />
    </motion.div>
  );
}

export default Dashboard;
