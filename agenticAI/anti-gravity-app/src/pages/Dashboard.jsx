import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, Clock, Activity, Search } from 'lucide-react';

const MarketCard = ({ title, value, change, delay = 0 }) => {
  const isPositive = change >= 0;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="glass-panel glow-on-hover animate-float-slow"
      style={{ padding: '20px', flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '8px' }}
    >
      <div style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: '500' }}>{title}</div>
      <div className="financial-number" style={{ fontSize: '28px', fontWeight: '700' }}>
        {value.toLocaleString('en-IN')}
      </div>
      <div style={{ 
        display: 'flex', alignItems: 'center', gap: '4px', fontSize: '14px', 
        color: isPositive ? 'var(--status-positive)' : 'var(--status-negative)',
        background: isPositive ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
        padding: '4px 8px', borderRadius: '8px', alignSelf: 'flex-start'
      }}>
        {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        {Math.abs(change)}%
      </div>
    </motion.div>
  );
};

const StockListCard = ({ title, stocks, type }) => (
  <motion.div 
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.6 }}
    className="glass-panel animate-float-delay-1" 
    style={{ padding: '24px', flex: 1 }}
  >
    <h3 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
      {type === 'gainers' ? <TrendingUp className="text-positive" /> : <TrendingDown className="text-negative" />}
      {title}
    </h3>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {stocks.map((stock, i) => (
        <div key={i} style={{ 
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '12px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '12px',
          border: '1px solid rgba(255, 255, 255, 0.05)', transition: 'background 0.2s ease', cursor: 'pointer'
        }} className="hover:bg-opacity-10">
          <div>
            <div style={{ fontWeight: '600' }}>{stock.symbol}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Vol: {stock.vol}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="financial-number" style={{ fontWeight: '500' }}>₹{stock.price.toFixed(2)}</div>
            <div style={{ fontSize: '12px' }} className={stock.change >= 0 ? 'text-positive' : 'text-negative'}>
              {stock.change >= 0 ? '+' : ''}{stock.change}%
            </div>
          </div>
        </div>
      ))}
    </div>
  </motion.div>
);

function Dashboard() {
  const gainers = [
    { symbol: 'RELIANCE.NS', price: 2950.45, change: 1.25, vol: '4.5M' },
    { symbol: 'INFY.NS', price: 1680.15, change: 2.10, vol: '6.2M' },
    { symbol: 'TATASTEEL.NS', price: 142.30, change: 3.45, vol: '12.1M' },
  ];

  const losers = [
    { symbol: 'TCS.NS', price: 4120.80, change: -0.45, vol: '2.1M' },
    { symbol: 'HDFCBANK.NS', price: 1450.25, change: -1.15, vol: '9.8M' },
    { symbol: 'ITC.NS', price: 435.60, change: -0.80, vol: '7.4M' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="dashboard-container" 
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h2 style={{ fontSize: '28px', fontWeight: '700' }}>Market Overview</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '14px' }}>
          <Clock size={16} /> Last updated: Just now
        </div>
      </div>

      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
        <MarketCard title="NIFTY 50" value={22450.60} change={0.85} delay={0.1} />
        <MarketCard title="SENSEX" value={73850.25} change={0.72} delay={0.2} />
        <MarketCard title="BANK NIFTY" value={47950.10} change={-0.35} delay={0.3} />
        <MarketCard title="INDIA VIX" value={14.25} change={-2.10} delay={0.4} />
      </div>

      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
        <StockListCard title="Top Gainers" stocks={gainers} type="gainers" />
        <StockListCard title="Top Losers" stocks={losers} type="losers" />
        
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="glass-panel animate-float-delay-2" 
          style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}
        >
          <h3 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity className="text-gradient" /> Market Activity
          </h3>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px', color: 'var(--text-muted)' }}>
            <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--glass-border)' }}>
               <Search size={32} />
            </div>
            <p>Select a stock from the navbar to view detailed analysis.</p>
          </div>
        </motion.div>
      </div>
      
    </motion.div>
  );
}

export default Dashboard;
