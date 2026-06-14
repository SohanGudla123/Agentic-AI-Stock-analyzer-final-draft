import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { TrendingUp, TrendingDown, Globe, BarChart2 } from 'lucide-react';
import { getSectors, getGainersLosers } from '../services/stockApi';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const GLOBAL_MARKETS = [
  { name: 'S&P 500',   value: 5248.50, change: 0.56, flag: '🇺🇸' },
  { name: 'NASDAQ',    value: 16742.39, change: 0.92, flag: '🇺🇸' },
  { name: 'FTSE 100',  value: 8236.40, change: -0.21, flag: '🇬🇧' },
  { name: 'Nikkei',    value: 38714.25, change: 1.14, flag: '🇯🇵' },
  { name: 'Hang Seng', value: 17284.54, change: -0.78, flag: '🇭🇰' },
  { name: 'DAX',       value: 18768.90, change: 0.38, flag: '🇩🇪' },
];

const FII_DII = [
  { label: 'Jan', fii: 3240, dii: 1820 },
  { label: 'Feb', fii: -1560, dii: 2340 },
  { label: 'Mar', fii: 4120, dii: 1650 },
  { label: 'Apr', fii: -890, dii: 2900 },
  { label: 'May', fii: 5680, dii: 1420 },
  { label: 'Jun', fii: 2340, dii: 1980 },
];

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: {
    legend: { position: 'top', labels: { color: '#9CA3AF', font: { family: 'Inter', size: 12 }, boxWidth: 12 } },
    tooltip: { backgroundColor: 'rgba(11,15,26,0.97)', titleColor: '#fff', bodyColor: '#9CA3AF', borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1 },
  },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11, family: 'JetBrains Mono' } } },
  },
};

function MarketTrends() {
  const sectors = getSectors();
  const { gainers, losers } = getGainersLosers();
  const [activeTab, setActiveTab] = useState('sectors');

  const sectorBarData = {
    labels: sectors.map(s => s.name.split(' ')[0]),
    datasets: [{
      label: 'Change %',
      data: sectors.map(s => s.change),
      backgroundColor: sectors.map(s => s.change >= 0 ? 'rgba(34,197,94,0.7)' : 'rgba(239,68,68,0.7)'),
      borderRadius: 6, borderSkipped: false,
    }],
  };

  const fiiData = {
    labels: FII_DII.map(d => d.label),
    datasets: [
      { label: 'FII (₹ Cr)', data: FII_DII.map(d => d.fii), backgroundColor: 'rgba(59,130,246,0.7)', borderRadius: 6 },
      { label: 'DII (₹ Cr)', data: FII_DII.map(d => d.dii), backgroundColor: 'rgba(45,212,191,0.7)', borderRadius: 6 },
    ],
  };

  const niftyVsGlobal = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      { label: 'NIFTY 50', data: [21200, 21850, 22100, 21700, 22100, 22450], borderColor: '#3B82F6', borderWidth: 2, pointRadius: 3, tension: 0.4, fill: false },
      { label: 'S&P 500', data: [4780, 4950, 5100, 4980, 5200, 5248], borderColor: '#F59E0B', borderWidth: 2, pointRadius: 3, tension: 0.4, fill: false },
      { label: 'Nikkei /100', data: [332, 378, 392, 385, 376, 387], borderColor: '#8B5CF6', borderWidth: 2, pointRadius: 3, tension: 0.4, fill: false },
    ],
  };

  const tabs = ['sectors', 'fii-dii', 'global', 'leaders'];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Header */}
      <div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', marginBottom: '4px' }}>Market Trends</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Macro view of Indian & global financial markets</p>
      </div>

      {/* Tab Nav */}
      <div className="tab-bar" style={{ alignSelf: 'flex-start' }}>
        {[
          { id: 'sectors', label: '🔥 Sector Heat' },
          { id: 'fii-dii', label: '💰 FII/DII Flow' },
          { id: 'global',  label: '🌍 Global Markets' },
          { id: 'leaders', label: '🏆 52W Leaders' },
        ].map(t => (
          <button key={t.id} className={`tab-btn ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Sector Heatmap Tab */}
      {activeTab === 'sectors' && (
        <motion.div key="sectors" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart2 size={18} className="text-gradient" /> NSE Sector Performance (Today)
            </h3>
            <div style={{ height: '300px' }}>
              <Bar data={sectorBarData} options={CHART_OPTS} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '12px' }}>
            {sectors.map((s, i) => {
              const isPos = s.change >= 0;
              const intensity = Math.min(Math.abs(s.change) / 4, 1);
              return (
                <motion.div
                  key={s.name}
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }}
                  style={{
                    padding: '16px 14px', borderRadius: '14px', textAlign: 'center', cursor: 'pointer',
                    background: isPos ? `rgba(34,197,94,${0.07 + intensity * 0.17})` : `rgba(239,68,68,${0.07 + intensity * 0.17})`,
                    border: `1px solid ${isPos ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'}`,
                    transition: 'transform 0.2s',
                  }}
                  whileHover={{ scale: 1.04 }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '500' }}>{s.name}</div>
                  <div className="financial-number" style={{ fontSize: '20px', fontWeight: '800', color: isPos ? 'var(--status-positive)' : 'var(--status-negative)' }}>
                    {isPos ? '+' : ''}{s.change.toFixed(2)}%
                  </div>
                  <div style={{ marginTop: '6px', display: 'flex', justifyContent: 'center' }}>
                    {isPos ? <TrendingUp size={14} color="var(--status-positive)" /> : <TrendingDown size={14} color="var(--status-negative)" />}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* FII/DII Flow Tab */}
      {activeTab === 'fii-dii' && (
        <motion.div key="fii" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            {[
              { label: 'FII Net (MTD)', value: '+₹5,680 Cr', sub: 'Foreign Institutional Investors', color: 'var(--status-positive)' },
              { label: 'DII Net (MTD)', value: '+₹1,980 Cr', sub: 'Domestic Institutional Investors', color: 'var(--accent-electric-teal)' },
              { label: 'FPI Holdings', value: '18.4%', sub: 'of NSE free-float market cap', color: 'var(--accent-gold)' },
            ].map(c => (
              <div key={c.label} className="glass-panel" style={{ flex: 1, minWidth: '200px', padding: '20px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{c.label}</div>
                <div className="financial-number" style={{ fontSize: '24px', fontWeight: '800', color: c.color }}>{c.value}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{c.sub}</div>
              </div>
            ))}
          </div>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '20px' }}>FII vs DII Monthly Flow (₹ Crores)</h3>
            <div style={{ height: '300px' }}>
              <Bar data={fiiData} options={{ ...CHART_OPTS, plugins: { ...CHART_OPTS.plugins, legend: { ...CHART_OPTS.plugins.legend, display: true } } }} />
            </div>
          </div>
        </motion.div>
      )}

      {/* Global Markets Tab */}
      {activeTab === 'global' && (
        <motion.div key="global" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px' }}>
            {GLOBAL_MARKETS.map((m, i) => (
              <motion.div key={m.name} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="glass-panel" style={{ padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '20px' }}>{m.flag}</span>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500' }}>{m.name}</span>
                </div>
                <div className="financial-number" style={{ fontSize: '22px', fontWeight: '700' }}>
                  {m.value.toLocaleString('en-US')}
                </div>
                <div style={{ fontSize: '13px', marginTop: '6px', color: m.change >= 0 ? 'var(--status-positive)' : 'var(--status-negative)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {m.change >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                  {m.change >= 0 ? '+' : ''}{m.change}%
                </div>
              </motion.div>
            ))}
          </div>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Globe size={18} className="text-gradient" /> NIFTY 50 vs Global Indices (2024)
            </h3>
            <div style={{ height: '300px' }}>
              <Line data={niftyVsGlobal} options={{ ...CHART_OPTS, plugins: { ...CHART_OPTS.plugins, legend: { ...CHART_OPTS.plugins.legend, display: true } } }} />
            </div>
          </div>
        </motion.div>
      )}

      {/* 52W Leaders Tab */}
      {activeTab === 'leaders' && (
        <motion.div key="leaders" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          {[{ title: '52-Week Gainers', stocks: gainers, type: 'gainers' }, { title: '52-Week Losers', stocks: losers, type: 'losers' }].map(group => (
            <div key={group.title} className="glass-panel" style={{ flex: 1, minWidth: '300px', padding: '24px' }}>
              <h3 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {group.type === 'gainers' ? <TrendingUp size={18} className="text-positive" /> : <TrendingDown size={18} className="text-negative" />}
                {group.title}
              </h3>
              {group.stocks.map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i < group.stocks.length - 1 ? '1px solid var(--glass-border)' : 'none' }}>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '15px' }}>{s.symbol.replace('.NS', '')}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>₹{s.price.toFixed(2)}</div>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: s.change >= 0 ? 'var(--status-positive)' : 'var(--status-negative)' }}>
                    {s.change >= 0 ? '+' : ''}{s.change}%
                  </div>
                </div>
              ))}
            </div>
          ))}
        </motion.div>
      )}

    </motion.div>
  );
}

export default MarketTrends;
