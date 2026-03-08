import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { TrendingUp, TrendingDown, Clock, Maximize2, Activity } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const generateMockData = (points, startPrice, trend) => {
  let data = [];
  let currentPrice = startPrice;
  for (let i = 0; i < points; i++) {
    currentPrice += (Math.random() - 0.5 + trend) * 20;
    data.push(currentPrice);
  }
  return data;
};

const MetricCard = ({ label, value, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
    className="glass-panel"
    style={{ padding: '16px 20px', flex: 1, minWidth: '150px' }}
  >
    <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '8px' }}>{label}</div>
    <div className="financial-number" style={{ fontSize: '20px', fontWeight: '600' }}>{value}</div>
  </motion.div>
);

function Analyzer() {
  const [timeRange, setTimeRange] = useState('1M');

  const chartData = {
    labels: Array.from({ length: 30 }, (_, i) => `Day ${i + 1}`),
    datasets: [
      {
        label: 'TCS.NS',
        data: generateMockData(30, 4000, 0.1),
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 6,
      },
      {
        label: '20-Day MA',
        data: generateMockData(30, 3950, 0.08),
        borderColor: '#2DD4BF',
        backgroundColor: 'transparent',
        borderDash: [5, 5],
        borderWidth: 2,
        pointRadius: 0,
        hidden: false,
      }
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'top', labels: { color: '#9CA3AF', font: { family: 'Inter' } } },
      tooltip: {
        backgroundColor: 'rgba(17, 24, 39, 0.9)',
        titleColor: '#fff', bodyColor: '#fff',
        borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 12,
        titleFont: { family: 'Inter', size: 13 }, bodyFont: { family: 'JetBrains Mono', size: 14 }
      }
    },
    scales: {
      x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#6B7280' } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#6B7280', fontFamily: 'JetBrains Mono' } }
    }
  };

  const ranges = ['1D', '1W', '1M', '3M', '1Y'];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <h2 style={{ fontSize: '32px', fontWeight: '700', margin: 0 }}>TCS.NS</h2>
            <span style={{ background: 'rgba(255, 255, 255, 0.1)', padding: '4px 12px', borderRadius: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>Tata Consultancy Services Ltd.</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
            <span className="financial-number" style={{ fontSize: '40px', fontWeight: '800' }}>₹4,120.80</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--status-negative)', fontSize: '16px', fontWeight: '500' }}>
              <TrendingDown size={18} /> -14.50 (-0.35%)
            </span>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="glass-panel" style={{ padding: '10px 20px', color: '#fff', cursor: 'pointer', border: '1px solid var(--accent-neon-blue)' }}>Add to Watchlist</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <MetricCard label="Prev Close" value="₹4,135.30" delay={0.1} />
        <MetricCard label="Open" value="₹4,140.00" delay={0.2} />
        <MetricCard label="Volume" value="2.1M" delay={0.3} />
        <MetricCard label="52W High" value="₹4,254.45" delay={0.4} />
        <MetricCard label="52W Low" value="₹3,156.00" delay={0.5} />
      </div>

      <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity className="text-gradient" size={20} /> Advanced Chart
          </h3>
          
          <div style={{ display: 'flex', gap: '8px', background: 'rgba(0,0,0,0.2)', padding: '4px', borderRadius: '12px' }}>
            {ranges.map(range => (
              <button 
                key={range}
                onClick={() => setTimeRange(range)}
                style={{
                  background: timeRange === range ? 'var(--glass-border)' : 'transparent',
                  color: timeRange === range ? '#fff' : 'var(--text-muted)',
                  border: 'none',
                  padding: '6px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        <div style={{ height: '400px', width: '100%', position: 'relative' }}>
          <Line data={chartData} options={chartOptions} />
        </div>
      </div>

    </motion.div>
  );
}

export default Analyzer;
